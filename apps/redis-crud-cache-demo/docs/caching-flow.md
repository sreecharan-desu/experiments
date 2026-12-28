# how the cache works

postgres is the source of truth. redis holds versioned copies. writes bump the version, so old keys are abandoned instead of deleted. an outbox makes the invalidation reliable.

## request flow

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#fafafa", "primaryColor": "#ffffff", "primaryTextColor": "#171717", "primaryBorderColor": "#171717", "lineColor": "#525252", "secondaryColor": "#f4f4f5", "tertiaryColor": "#ffffff", "noteBkgColor": "#f4f4f5", "noteTextColor": "#171717", "noteBorderColor": "#d4d4d4", "actorBkg": "#ffffff", "actorBorder": "#171717", "actorTextColor": "#171717", "signalColor": "#525252", "signalTextColor": "#171717", "activationBkgColor": "#e5e5e5", "activationBorderColor": "#171717"}}}%%
sequenceDiagram
    autonumber
    actor B as browser
    participant C as customer api
    participant V as vendor api
    participant R as redis
    participant P as postgres

    Note over B,P: read · cache-aside
    B->>C: GET /api/v1/products/42
    C->>R: MGET version:products version:categories
    R-->>C: [7, 3]
    C->>R: GET product:v7:42
    alt cache hit
        R-->>C: cached row
    else cache miss
        C->>P: SELECT product 42
        P-->>C: row
        C->>R: SET product:v7:42 EX 300
    end
    C->>R: GET categories:v3
    alt category hit
        R-->>C: category tree
    else category miss
        C->>P: SELECT categories
        P-->>C: category rows
        C->>R: SET categories:v3 EX 1800
    end
    C-->>B: product + category

    Note over B,P: write · database first
    B->>V: PATCH /api/v1/products/42
    rect rgb(244, 244, 245)
        V->>P: BEGIN
        V->>P: UPDATE products
        V->>P: INSERT cache_outbox(scope='products')
        V->>P: COMMIT
    end
    V->>R: INCR version:products → 8
    V->>R: PUBLISH cache-invalidation
    R-->>C: clear L1 (2s map)
    V->>P: outbox.published_at = now()
    V-->>B: 200
    Note over C,P: next read builds product:v8:42, misses, and reloads
```

## why old keys are harmless

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#fafafa", "primaryColor": "#ffffff", "primaryTextColor": "#171717", "primaryBorderColor": "#171717", "lineColor": "#525252", "secondaryColor": "#f4f4f5", "tertiaryColor": "#ffffff"}}}%%
flowchart LR
    W[write commits] --> B[bump products version<br/>7 → 8]
    B --> N[new reads build v8 keys]
    B -. old readers keep v7 .-> O[old keys abandoned]
    N --> M[miss → postgres → set v8]
    L[late reader writes v7] -. unreachable .-> O
    O --> T[expire by ttl]
```

## when redis is unavailable

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#fafafa", "primaryColor": "#ffffff", "primaryTextColor": "#171717", "primaryBorderColor": "#171717", "lineColor": "#525252", "secondaryColor": "#f4f4f5", "tertiaryColor": "#ffffff"}}}%%
flowchart TD
    A[write request] --> B[(postgres transaction)]
    B --> C[insert outbox row]
    C --> D{commit}
    D --> E[INCR version]
    E --> F[PUBLISH clear L1]
    F --> G[mark outbox published]
    D -. redis down or process crash .-> H[outbox row stays pending]
    H --> I[poller retries every 500ms]
    I --> E
```

the takeaway: writes never delete cache keys. they move readers to a new version. the outbox guarantees the move eventually happens.
