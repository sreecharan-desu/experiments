# switch-incident-desk

Linked-room incident triage, release correlation, and human-gated rollback for [Agent Switch](https://github.com/sandbox-quantum/switch).

## Architecture

```
+-------------------------------------------------------------------+
| Group: payments operations                                        |
|                                                                   |
|  +---------------------------+      incidents     +-------------+ |
|  | Room: payments-releases   | -----------------> |   Room:     | |
|  |                           | <----------------- |  payments-  | |
|  | - Doc: release-ledger.md  |       parent       |  incidents  | |
|  | - Role: release-manager   |                    |             | |
|  |   (exclusive)             |                    | - Doc:      | |
|  +---------------------------+                    |   incident- | |
|                ^                                  |   <id>.md   | |
|                |                                  +-------------+ |
+----------------|-----------------------------------------^--------+
                 |                                         |
        +--------+--------+                       +--------+--------+
        | release-auditor |                       | incident-triager|
        +-----------------+                       +-----------------+
```

### Alert flow (short)

1. Alertmanager webhook lands in `payments-incidents`.
2. `incident-triager` follows the linked `payments-releases` room, matches the failing endpoint to a recent deploy, and writes an incident timeline doc.
3. `release-auditor` verifies the diff and posts a rollback command, but does not run it until an operator confirms in-room.
4. On confirm, the release ledger is updated and the incident is marked resolved.

Full walkthrough with sample payloads: [docs/ALERT_FLOW.md](docs/ALERT_FLOW.md).

## Setup

Requires Node.js 22+. No environment variables or external services are needed: the agents talk to an in-memory Switch bridge (`src/mock-bridge`) in tests and in the demo.

```bash
npm ci
npm run demo    # runs the two-room incident scenario end to end
```

Import a Switch Console template from `templates/` (**Templates → Create from YAML**) to provision the rooms and roles in a real Switch deployment.

## Layout

| Path | Purpose |
|------|---------|
| `src/protocol/` | Switch client (SSE frame handling, heartbeats, ops) and protocol types |
| `src/agents/` | `IncidentTriagerAgent` and `ReleaseAuditorAgent` |
| `src/webhook/` | Alertmanager payload normalizer |
| `src/mock-bridge/` | Deterministic in-memory Switch server used by tests and the demo |
| `templates/` | Switch Console YAML templates (v1, v2) |

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run lint` | Strict TypeScript check, including unused locals and parameters |
| `npm run typecheck` | Same compiler pass without extra options |
| `npm run build` | Compile to `dist/` |
| `npm test` | Vitest suite, fully offline |
| `npm run demo` | Scripted incident scenario |

## Tests

```bash
npm test
```

All tests run offline against the in-memory bridge or an injected `fetch`. They cover release-ledger parsing, endpoint-to-deploy correlation, the two-room triage and human-gated rollback flow, exclusive role leases, SSE gap and filter handling, Alertmanager normalization (including malformed payloads), and client error paths.

## Deployment notes

This repo is a reference workflow, not a hosted service. To use it against a real Switch instance, construct `SwitchAgentClient` with your `baseUrl`, agent id and API key (read from your own secret store, not committed), and feed Alertmanager webhooks through `normalizeAlertmanagerPayload`. CI runs lint, build, tests and the demo on every PR.

## License

MIT
