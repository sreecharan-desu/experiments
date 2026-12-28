# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's "Report a vulnerability" option on the Security tab of this repository. Do not open a public issue for security problems.

Include the affected component (backend or frontend), steps to reproduce, and the impact you observed. You can expect an acknowledgement within a few days.

## Secrets

Never commit real secrets. `backend/.env.example` and `frontend/.env.example` contain placeholders only; real values belong in untracked `.env` files or the hosting provider's environment settings.
