import pc from 'picocolors';

/**
 * APPSHIP_JSON=1 switches every message to one JSON object per line (NDJSON) on stdout, for GUIs,
 * CI and AI agents: {"type":"step|ok|warn|fail|hint|info|dim","msg":"..."}. Fatal errors are printed
 * as {"type":"error","message":"...","exitCode":n}. Output of child tools (fastlane, build_command)
 * is passed through unchanged, so readers should treat lines that are not JSON as raw output.
 */
export const jsonMode = () => process.env.APPSHIP_JSON === '1';

const emit = (type, pretty) => (msg) => {
  if (jsonMode()) process.stdout.write(`${JSON.stringify({ type, msg: String(msg) })}\n`);
  else console.log(pretty(msg));
};

export const log = {
  info: emit('info', (msg) => msg),
  step: emit('step', (msg) => `\n${pc.bold(pc.cyan('▸'))} ${pc.bold(msg)}`),
  ok: emit('ok', (msg) => `  ${pc.green('✓')} ${msg}`),
  warn: emit('warn', (msg) => `  ${pc.yellow('!')} ${msg}`),
  fail: emit('fail', (msg) => `  ${pc.red('✗')} ${msg}`),
  hint: emit('hint', (msg) => `    ${pc.dim(msg)}`),
  dim: emit('dim', (msg) => pc.dim(msg)),
  /** Structured data for GUIs and agents (JSON mode only): {"type":"result","command":"…","data":{…}}. */
  result: (command, data) => jsonMode() && process.stdout.write(`${JSON.stringify({ type: 'result', command, data })}\n`),
};

export class AppshipError extends Error {
  constructor(message, { exitCode = 1 } = {}) {
    super(message);
    this.exitCode = exitCode;
  }
}
