# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's "Report a vulnerability" option under the repository's Security tab, rather than opening a public issue. Expect an initial response within a few days.

## Secrets

The only secret is `BRIGHTDATA_API_KEY`. Keep it in a local `.env` file (git-ignored) or in repository secrets. Never commit it. If a key is exposed, rotate it in the Bright Data control panel.
