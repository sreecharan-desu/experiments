# Contributing

Thanks for helping improve mango. See the README for setup. Before opening a pull request, run the same checks CI runs:

```bash
cd backend && source .venv/bin/activate
ruff check .
pytest

cd ../frontend
npm ci
npm run lint
npm run build
```

Guidelines:

- Keep changes focused; one concern per pull request.
- Add or update tests for behavior changes (backend tests run offline against fakes and demo fixtures).
- Never commit `.env` files or real secrets.
