const { spawnSync } = require('node:child_process');

// Lambda Node.js 22 disables experimental require(ESM). A newer local Node can
// hide ESM-only dependencies in a CommonJS build, so exercise that boundary.
const result = spawnSync(
  process.execPath,
  [
    '--no-experimental-require-module',
    '-e',
    "const { handler } = require('./dist/lambda'); if (typeof handler !== 'function') throw new Error('Lambda handler is missing'); console.log('Lambda CommonJS import: PASS');",
  ],
  { cwd: process.cwd(), stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
