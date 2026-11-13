#!/usr/bin/env node
import { run } from '../src/cli.js';
import { jsonMode } from '../src/log.js';

run(process.argv).catch((err) => {
  const exitCode = err.exitCode ?? 1;
  if (jsonMode()) process.stdout.write(`${JSON.stringify({ type: 'error', message: err.message, exitCode })}\n`);
  else console.error(`\n✗ ${err.message}`);
  if (process.env.APPSHIP_DEBUG) console.error(err.stack);
  process.exit(exitCode);
});
