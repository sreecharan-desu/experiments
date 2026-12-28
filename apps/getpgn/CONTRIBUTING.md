# Contributing

1. Follow the setup steps in [README.md](README.md).
2. Create a branch and keep changes focused.
3. Before opening a pull request, run:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
4. Never commit secrets. Use `.env.example` for placeholders only; `.env` is git-ignored.
