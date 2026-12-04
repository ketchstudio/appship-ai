import fs from 'node:fs';
import path from 'node:path';
import { log } from '../log.js';
import { findProjectRoot, loadProject } from '../config.js';
import { detectAppName, detectFramework } from '../detect.js';
import { inAppHints, scanLicenses, writeNotice } from '../licenses.js';

export const NOTICE_DIR = path.join('release', 'licenses');

const RISK_TEXT = {
  strong: 'Strong copyleft: may require publishing your app’s source code under the same license, and often conflicts with App Store terms',
  weak: 'Conditions apply (e.g. keep the library replaceable, share changes to its own files)',
  unknown: 'License not found: check these by hand',
};

function appNameOf(root) {
  try {
    return loadProject(root, { validate: false }).config.app?.name || detectAppName(root);
  } catch {
    return detectAppName(root);
  }
}

/** appship licenses: list the open source packages the app ships and their licenses; --write makes the notice page. */
export function licensesCommand(opts) {
  const root = path.resolve(opts.dir ?? findProjectRoot() ?? process.cwd());
  const report = scanLicenses(root);
  const appName = appNameOf(root);
  const framework = detectFramework(root);

  log.step(`Open source licenses · ${root}`);
  if (!report.ecosystems.length) {
    log.warn('No package lists found (pubspec.lock, package.json, Podfile.lock, Package.resolved, build.gradle).');
    log.result('licenses', { ...strip(report), appName, framework, hints: [], notice: null });
    return;
  }
  for (const e of report.ecosystems) {
    log.ok(`${e.label}: ${e.count} package${e.count === 1 ? '' : 's'}`);
    if (e.note) log.hint(e.note);
  }

  for (const risk of ['strong', 'weak', 'unknown']) {
    const pkgs = report.packages.filter((p) => p.risk === risk);
    if (!pkgs.length) continue;
    log.step(`${risk === 'strong' ? 'Copyleft' : risk === 'weak' ? 'Conditions' : 'Unknown'} (${pkgs.length})`);
    log.hint(RISK_TEXT[risk]);
    for (const p of pkgs) (risk === 'strong' ? log.fail : log.warn)(`${p.name}${p.version ? ` ${p.version}` : ''}: ${p.license}  [${p.ecosystem}]`);
  }
  log.step('Summary');
  log.ok(`${report.counts.permissive} permissive (keep the notice) · ${report.counts.weak} with conditions · ${report.counts.strong} copyleft · ${report.counts.unknown} unknown`);

  let notice = null;
  const dir = path.resolve(root, opts.out ?? NOTICE_DIR);
  if (opts.write) {
    notice = writeNotice(report, dir, { appName });
    log.ok(`Wrote ${path.relative(root, notice.html)} and ${path.relative(root, notice.md)}`);
  } else if (fs.existsSync(path.join(dir, 'open-source-licenses.html'))) {
    notice = { html: path.join(dir, 'open-source-licenses.html'), md: path.join(dir, 'open-source-licenses.md') };
    log.info(`  Notice page: ${path.relative(root, notice.html)} (run with --write to update it)`);
  } else {
    log.info('  Make the notice page: appship licenses --write');
  }

  const hints = inAppHints(framework, report.ecosystems);
  log.step('Show the licenses to your users');
  for (const h of hints) log.hint(h);
  log.dim('\n  This is a first look, not legal advice. Check the licenses that matter with the package authors or a lawyer.');
  log.result('licenses', { ...strip(report), appName, framework, hints, notice: notice && { html: rel(root, notice.html), md: rel(root, notice.md) } });
}

/** Relative path with forward slashes on every OS (GUIs show it and join it with the project folder). */
const rel = (root, p) => path.relative(root, p).split(path.sep).join('/');

/** The report without the license texts (they go into the notice page, not into events). */
const strip = (report) => ({ ...report, packages: report.packages.map(({ text, ...p }) => ({ ...p, hasText: !!text })) });
