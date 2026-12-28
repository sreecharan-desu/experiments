const { spawn } = require('node:child_process');

const { execSync } = require('node:child_process');

function freePort(port) {
  try {
    const output = execSync(`lsof -ti:${port}`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (!output) return;
    for (const pid of output.split(/\s+/)) {
      const number = Number(pid);
      if (Number.isInteger(number) && number > 0 && number !== process.pid) {
        try {
          process.kill(number, 'SIGKILL');
        } catch {}
      }
    }
  } catch {}
}

for (const port of [
  Number(process.env.WEB_PORT || 3000),
  Number(process.env.VENDOR_PORT || 3001),
  Number(process.env.CUSTOMER_PORT || 3002),
]) {
  freePort(port);
}
try {
  execSync('sleep 1', { stdio: 'ignore' });
} catch {}


const services = [
  { name: 'vendor', args: ['dist/vendor/main.js'] },
  { name: 'customer', args: ['dist/customer/main.js'] },
  { name: 'web', args: ['scripts/web.js'] },
];

function prefixStream(stream, target, prefix) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) target.write(`${prefix} ${buffer}\n`);
  });
}

const children = services.map(({ name, args }) => {
  const child = spawn(process.execPath, args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    env: process.env,
  });

  prefixStream(child.stdout, process.stdout, `[${name}]`);
  prefixStream(child.stderr, process.stderr, `[${name}]`);

  child.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`);
    if (code !== 0 && code !== null) shutdown(code);
  });

  return child;
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 1000).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
