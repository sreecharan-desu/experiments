# aws-ec2-instance

Minimal Express 5 app used to practice deploying a Node.js server on AWS EC2.

## Stack

Node.js (22+ recommended) · Express 5

## Run locally

```bash
npm ci
npm start
curl http://localhost:8080/   # Hello World from EC2!
```

The server listens on port `8080` by default. Set `PORT` to override it.

## Test

```bash
npm test
```

Uses the built-in `node --test` runner; no extra dependencies.

## Deploying to EC2 (generic notes)

1. Launch an instance with Node.js installed and clone this repository onto it.
2. Run `npm ci --omit=dev`.
3. In the instance's security group, allow inbound TCP on the port the app uses (8080 by default) from the sources you want to permit.
4. Start the app with `npm start`, ideally under a process manager such as systemd or pm2 so it restarts on failure.
5. Visit `http://<instance-public-address>:8080/`.

## Environment

| Variable | Default | Purpose        |
| -------- | ------- | -------------- |
| `PORT`   | `8080`  | Listening port |

No secrets are required.
