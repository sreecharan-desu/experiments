# Meeting playbook — create tournament, then "go ahead"

## When do things appear?

| What | When |
|------|------|
| **Overview → Events matrix** (OPEN / U11 × MS / MD …) | As soon as events are **added** to the tournament (create or Add event). Pure catalog — not groups. |
| **Groups + group matches** | Automatically when **check-in closes at event start** (same path as ladders). Not at tournament create. |
| **Main / consolation brackets** | After group matches are scored (admin generate-brackets / auto after groups complete). |

## Live meeting flow (~2 min after you say go)

1. **You (admin):** Schedule tournament → add the events you want to show (e.g. OPEN MS + OPEN MD).
2. Confirm Overview matrix already shows those categories/codes.
3. Say **"go ahead"**.
4. Assistant runs:

```bash
cd backend && npm run demo:go-ahead
# optional: TOURNAMENT_ID=... npm run demo:go-ahead
# optional: npm run demo:go-ahead -- --name "Vinirji"
```

5. Hard-refresh the hub → Players populated; open an event → groups/schedule live.

### Prerequisites (once)
- API up on `:5001`
- `npm run seed:ubr` already run sometime (BDP01–32 + admin accounts)

### Accounts
- Admin: `vinirjisportsadmin@gmail.com` / `VinirjiAdmin@123`
- Players: `bdp01@gmail.com` … / `bdp01@123`

## Overview matrix guard (in the script)

`demo:go-ahead` now:
1. Normalizes event titles (`Open MS` → `OPEN MS`) so the Categories & events grid always parses.
2. **Fails** if any event title has no MS/WS/MD… code (would render an empty/broken Overview matrix).
3. Prints an Overview matrix check before and after enroll/finalize.

Name events like `OPEN MS`, `OPEN MD`, `U15 BS` when creating them in the UI.
