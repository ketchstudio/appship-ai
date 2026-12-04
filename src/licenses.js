// Open source licenses: find the third-party packages an app ships, their licenses, and write a notice page.
// Everything is read from the project and the package caches already on this computer: no network, no upload.
//   Flutter         pubspec.lock + the pub cache (~/.pub-cache), walked from pubspec.yaml's dependencies
//   npm/yarn/pnpm   node_modules, walked from package.json's dependencies (dev dependencies are not shipped);
//                   package-lock.json alone when node_modules is missing (license names, no texts)
//   CocoaPods       Podfile.lock + Pods/<name>/LICENSE
//   Swift packages  Package.resolved + Xcode's checkouts in DerivedData
//   Gradle          dependencies written in build.gradle(.kts) and gradle/libs.versions.toml (direct ones only),
//                   license names from the POM files in the Gradle cache (~/.gradle/caches/modules-2)
// Not legal advice: the risk levels are a first look, for a person to check.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';

export const RISKS = ['strong', 'weak', 'unknown', 'permissive'];

const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};
const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};
const list = (dir) => {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
};
const json = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};
const yaml = (file) => {
  try {
    return YAML.parse(read(file)) ?? null;
  } catch {
    return null;
  }
};

const LICENSE_FILE = /^(licen[cs]e|copying|unlicense)(\.(md|txt|markdown|rst))?$|^licen[cs]e[-_.]/i;
/** The license text in a package folder (LICENSE, LICENSE.md, COPYING…), or ''. */
export function licenseText(dir) {
  const files = list(dir).filter((f) => LICENSE_FILE.test(f)).sort((a, b) => a.length - b.length);
  for (const f of files) {
    const text = read(path.join(dir, f)).trim();
    if (text) return text.length > 60000 ? text.slice(0, 60000) + '\n…' : text;
  }
  return '';
}

// ---------------------------------------------------------------------------------------------------------------
// License names → SPDX ids → risk

const PERMISSIVE = /^(MIT|MIT-0|ISC|0BSD|BSD-[234]-Clause.*|BSD|Apache-[12]\.\d|Zlib|Unlicense|CC0-1\.0|BSL-1\.0|Python-2\.0|PSF-2\.0|CC-BY-[34]\.0|BlueOak-1\.0\.0|WTFPL|X11|NCSA|PostgreSQL|OFL-1\.1|Unicode-.*|curl|libpng.*|JSON|AFL-.*|Artistic-2\.0|Android-SDK|Public-Domain)$/i;
const WEAK = /^(LGPL-.*|MPL-.*|EPL-.*|CDDL-.*|CPL-1\.0|CC-BY-SA-.*|GPL-2\.0-with-classpath-exception|.*-with-.*-exception|MS-RL|APSL-.*)$/i;
const STRONG = /^(GPL-.*|AGPL-.*|SSPL-.*|EUPL-.*|OSL-.*|RPL-.*|CC-BY-NC.*|BUSL-.*|Commons-Clause)$/i;

/** Common license names (as written in POM files and package.json) → SPDX id. */
export function spdxFromName(name) {
  const s = String(name ?? '').trim();
  if (!s) return null;
  if (/^[\w.+-]+$/.test(s) && (PERMISSIVE.test(s) || WEAK.test(s) || STRONG.test(s))) return s.replace(/\+$/, '-or-later');
  const n = s.toLowerCase();
  const gplv = (m) => (m ? (m.includes('.') ? m : `${m}.0`) : '');
  if (/android software development kit license|android sdk license/.test(n)) return 'Android-SDK';
  if (/apache/.test(n)) return /\b1\.\d/.test(n) ? 'Apache-1.1' : 'Apache-2.0';
  if (/\bmit\b|expat/.test(n)) return 'MIT';
  if (/\bisc\b/.test(n)) return 'ISC';
  if (/affero|\bagpl/.test(n)) return 'AGPL-3.0';
  if (/lesser|library general|\blgpl/.test(n)) return `LGPL-${gplv(n.match(/(\d(?:\.\d)?)/)?.[1]) || '2.1'}`;
  if (/classpath/.test(n)) return 'GPL-2.0-with-classpath-exception';
  if (/general public|\bgpl/.test(n)) return `GPL-${gplv(n.match(/(\d(?:\.\d)?)/)?.[1]) || '3.0'}`;
  if (/mozilla|\bmpl/.test(n)) return 'MPL-2.0';
  if (/eclipse public|\bepl/.test(n)) return /2/.test(n) ? 'EPL-2.0' : 'EPL-1.0';
  if (/eclipse distribution|\bedl\b/.test(n)) return 'BSD-3-Clause';
  if (/cddl|common development and distribution/.test(n)) return 'CDDL-1.0';
  if (/bsd/.test(n)) return /2|simplified|freebsd/.test(n) ? 'BSD-2-Clause' : /4|original/.test(n) ? 'BSD-4-Clause' : 'BSD-3-Clause';
  if (/unlicense/.test(n)) return 'Unlicense';
  if (/cc0|public domain/.test(n)) return n.includes('cc0') ? 'CC0-1.0' : 'Public-Domain';
  if (/zlib/.test(n)) return 'Zlib';
  if (/boost/.test(n)) return 'BSL-1.0';
  if (/creative commons.*non.?commercial|cc[- ]by[- ]nc/.test(n)) return 'CC-BY-NC-4.0';
  if (/creative commons.*share.?alike|cc[- ]by[- ]sa/.test(n)) return 'CC-BY-SA-4.0';
  if (/creative commons attribution|cc[- ]by\b/.test(n)) return 'CC-BY-4.0';
  if (/server side public/.test(n)) return 'SSPL-1.0';
  if (/business source/.test(n)) return 'BUSL-1.1';
  return null;
}

/** Guess the license from its text (first ~3000 characters). */
export function spdxFromText(text) {
  const t = String(text ?? '').slice(0, 3000).replace(/\s+/g, ' ');
  if (!t) return null;
  // The title first: MPL and others mention the GPL family in their own text.
  const head = t.slice(0, 300);
  if (/Mozilla Public License/i.test(head)) return /Version 1\.1/i.test(head) ? 'MPL-1.1' : 'MPL-2.0';
  if (/^\W*Apache License/i.test(head)) return 'Apache-2.0';
  if (/Eclipse Public License/i.test(head)) return /2\.0/.test(head) ? 'EPL-2.0' : 'EPL-1.0';
  if (/GNU AFFERO GENERAL PUBLIC LICENSE/i.test(t)) return 'AGPL-3.0';
  if (/GNU LESSER GENERAL PUBLIC LICENSE|GNU LIBRARY GENERAL PUBLIC LICENSE/i.test(t)) return /Version 3/i.test(t) ? 'LGPL-3.0' : 'LGPL-2.1';
  if (/GNU GENERAL PUBLIC LICENSE/i.test(t)) return /Version 3/i.test(t) ? 'GPL-3.0' : 'GPL-2.0';
  if (/Mozilla Public License,? (Version|v\.?) ?2\.0/i.test(t)) return 'MPL-2.0';
  if (/Eclipse Public License/i.test(t)) return /2\.0/.test(t) ? 'EPL-2.0' : 'EPL-1.0';
  if (/Apache License,? Version 2\.0|Licensed under the Apache License/i.test(t)) return 'Apache-2.0';
  if (/Server Side Public License/i.test(t)) return 'SSPL-1.0';
  if (/Business Source License/i.test(t)) return 'BUSL-1.1';
  if (/Permission is hereby granted, free of charge, to any person obtaining a copy/i.test(t)) return 'MIT';
  if (/Permission to use, copy, modify, and\/or distribute this software for any purpose with or without fee/i.test(t)) return /copyright notice and this permission notice appear/i.test(t) ? 'ISC' : '0BSD';
  if (/Redistribution and use in source and binary forms/i.test(t)) {
    if (/advertising materials/i.test(t)) return 'BSD-4-Clause';
    return /Neither the name|names of (its|the) contributors|endorse or promote/i.test(t) ? 'BSD-3-Clause' : 'BSD-2-Clause';
  }
  if (/This is free and unencumbered software released into the public domain/i.test(t)) return 'Unlicense';
  if (/CC0 1\.0 Universal/i.test(t)) return 'CC0-1.0';
  if (/Boost Software License/i.test(t)) return 'BSL-1.0';
  if (/This software is provided 'as-is', without any express or implied warranty/i.test(t)) return 'Zlib';
  if (/Android Software Development Kit License/i.test(t)) return 'Android-SDK';
  return null;
}

const riskOfId = (id) => {
  if (!id) return 'unknown';
  if (WEAK.test(id)) return 'weak'; // before STRONG: "GPL-2.0-with-classpath-exception"
  if (STRONG.test(id)) return 'strong';
  if (PERMISSIVE.test(id)) return 'permissive';
  return 'unknown';
};
const ORDER = { permissive: 0, weak: 1, unknown: 2, strong: 3 };

/**
 * Risk of an SPDX expression: "(MIT OR Apache-2.0)" takes the friendliest choice, "MIT AND Zlib" the strictest.
 * permissive: keep the notice · weak: conditions (e.g. keep the library replaceable, share changes to its files)
 * strong: copyleft that can require publishing the app's own source · unknown: check by hand
 */
export function licenseRisk(expr) {
  const s = String(expr ?? '').trim().replace(/^\((.*)\)$/, '$1');
  if (!s || /^(UNLICENSED|SEE LICENSE IN|UNKNOWN|NOASSERTION|proprietary|custom)/i.test(s)) return 'unknown';
  if (/\s+OR\s+/i.test(s)) return s.split(/\s+OR\s+/i).map(licenseRisk).sort((a, b) => ORDER[a] - ORDER[b])[0];
  if (/\s+AND\s+/i.test(s)) return s.split(/\s+AND\s+/i).map(licenseRisk).sort((a, b) => ORDER[b] - ORDER[a])[0];
  return riskOfId(s.replace(/[()]/g, '').replace(/\+$/, ''));
}

/** Normalise a package.json "license" field (string, {type}, or the old "licenses" array). */
function npmLicense(pkg) {
  let l = pkg?.license ?? pkg?.licenses;
  if (Array.isArray(l)) l = l.map((x) => x?.type ?? x).filter(Boolean).join(' OR ');
  if (l && typeof l === 'object') l = l.type;
  if (typeof l !== 'string' || !l.trim()) return null;
  return /^[\w.+\-() ]+$/.test(l) && !/\s/.test(l.replace(/\s+(OR|AND|WITH)\s+/gi, '').replace(/[()]/g, '')) ? l.trim() : spdxFromName(l) ?? l.trim();
}

function entry(ecosystem, name, version, { license = null, text = '', url = '', note = '' } = {}) {
  const id = license || spdxFromText(text);
  return { ecosystem, name, version: version ? String(version) : '', license: id || 'Unknown', risk: licenseRisk(id), url, text, note };
}

// ---------------------------------------------------------------------------------------------------------------
// npm / yarn / pnpm

function resolveNodeModule(fromDir, name, root) {
  let dir = fromDir;
  for (;;) {
    const p = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(p, 'package.json'))) return fs.realpathSync(p);
    if (path.resolve(dir) === path.resolve(root) || path.dirname(dir) === dir) break;
    dir = path.dirname(dir);
    // pnpm keeps a package's own dependencies next to it: .pnpm/<id>/node_modules/<dep>
    if (path.basename(dir) === 'node_modules') dir = path.dirname(dir);
  }
  const p = path.join(root, 'node_modules', name);
  return fs.existsSync(path.join(p, 'package.json')) ? fs.realpathSync(p) : null;
}

function scanNpm(root) {
  const pkg = json(path.join(root, 'package.json'));
  if (!pkg) return null;
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.optionalDependencies ?? {}) };
  if (!Object.keys(deps).length) return { packages: [], note: '' };

  if (isDir(path.join(root, 'node_modules'))) {
    const seen = new Map();
    const queue = Object.keys(deps).map((n) => [root, n]);
    while (queue.length) {
      const [from, name] = queue.shift();
      const dir = resolveNodeModule(from, name, root);
      if (!dir) continue;
      const p = json(path.join(dir, 'package.json'));
      const key = `${p?.name ?? name}@${p?.version ?? ''}`;
      if (seen.has(key)) continue;
      const text = licenseText(dir);
      const repo = typeof p?.repository === 'string' ? p.repository : p?.repository?.url;
      seen.set(key, entry('npm', p?.name ?? name, p?.version, { license: npmLicense(p), text, url: p?.homepage || cleanRepo(repo) || `https://www.npmjs.com/package/${name}` }));
      for (const d of Object.keys({ ...(p?.dependencies ?? {}), ...(p?.optionalDependencies ?? {}) })) queue.push([dir, d]);
    }
    return { packages: [...seen.values()], note: '' };
  }

  const lock = json(path.join(root, 'package-lock.json'));
  if (lock?.packages) {
    const out = [];
    for (const [k, v] of Object.entries(lock.packages)) {
      if (!k || v.dev || v.link) continue;
      const name = v.name ?? k.split('node_modules/').pop();
      out.push(entry('npm', name, v.version, { license: npmLicense(v), url: `https://www.npmjs.com/package/${name}` }));
    }
    return { packages: out, note: 'node_modules is missing: license names come from package-lock.json, without their texts. Run npm install, then scan again.' };
  }
  return { packages: [], note: 'node_modules is missing: install the packages (npm install / yarn / pnpm install), then scan again.' };
}

const cleanRepo = (u) => (u ? String(u).replace(/^git\+/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/').replace(/\.git$/, '') : '');

// ---------------------------------------------------------------------------------------------------------------
// Flutter / Dart

export function pubCacheDir(env = process.env, home = os.homedir()) {
  if (env.PUB_CACHE) return env.PUB_CACHE;
  if (process.platform === 'win32') return path.join(env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local'), 'Pub', 'Cache');
  return path.join(home, '.pub-cache');
}

function pubPackageDir(cache, name, info) {
  if (info?.source === 'hosted') {
    const host = (info.description?.url ?? 'https://pub.dev').replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/\//g, '%47');
    for (const h of [host, 'pub.dev', 'pub.dartlang.org']) {
      const d = path.join(cache, 'hosted', h, `${name}-${info.version}`);
      if (isDir(d)) return d;
    }
  }
  if (info?.source === 'git') {
    const ref = info.description?.['resolved-ref'];
    const sub = info.description?.path ?? '.';
    const hit = list(path.join(cache, 'git')).find((d) => d.startsWith(`${name}-`) && (!ref || d.endsWith(ref)) && isDir(path.join(cache, 'git', d)));
    if (hit) return path.join(cache, 'git', hit, sub);
  }
  return null;
}

function scanPub(root, { env, home }) {
  const lock = yaml(path.join(root, 'pubspec.lock'));
  if (!lock?.packages) return isDir(root) && fs.existsSync(path.join(root, 'pubspec.yaml')) ? { packages: [], note: 'pubspec.lock is missing: run flutter pub get, then scan again.' } : null;
  const cache = pubCacheDir(env, home);
  const pkgs = lock.packages;
  const dirOf = (name) => (pkgs[name]?.source === 'path' ? path.resolve(root, pkgs[name].description?.path ?? '') : pubPackageDir(cache, name, pkgs[name]));

  // Walk the dependency graph from the app's own (non-dev) dependencies, when the cache has the packages.
  const rootSpec = yaml(path.join(root, 'pubspec.yaml')) ?? {};
  const shipped = new Set();
  const queue = Object.keys(rootSpec.dependencies ?? {});
  let walked = true;
  while (queue.length) {
    const name = queue.shift();
    if (shipped.has(name) || !pkgs[name]) continue;
    shipped.add(name);
    if (pkgs[name].source === 'sdk') continue;
    const dir = dirOf(name);
    if (!dir) {
      walked = false;
      continue;
    }
    queue.push(...Object.keys(yaml(path.join(dir, 'pubspec.yaml'))?.dependencies ?? {}));
  }
  const names = walked ? [...shipped] : Object.keys(pkgs).filter((n) => !/dev/.test(pkgs[n].dependency ?? ''));

  const out = [];
  let missing = 0;
  const inside = (d) => d && !path.relative(root, d).startsWith('..');
  for (const name of names.sort()) {
    const info = pkgs[name];
    if (!info || info.source === 'sdk') continue;
    if (info.source === 'path' && inside(dirOf(name))) continue; // the app's own packages // flutter, flutter_localizations…: part of the Flutter SDK (BSD-3-Clause)
    const dir = dirOf(name);
    const text = dir ? licenseText(dir) : '';
    if (!dir) missing++;
    out.push(entry('pub', name, info.version, { text, url: info.source === 'hosted' ? `https://pub.dev/packages/${name}` : '' }));
  }
  out.push(entry('pub', 'Flutter', '', { license: 'BSD-3-Clause', url: 'https://github.com/flutter/flutter/blob/master/LICENSE', note: 'The Flutter SDK and its engine (includes third-party code listed by Flutter’s own license page).' }));
  return { packages: out, note: missing ? `${missing} package(s) are not in the pub cache (${cache}): run flutter pub get, then scan again.` : '' };
}

// ---------------------------------------------------------------------------------------------------------------
// CocoaPods

function scanPods(root) {
  const dir = ['ios', '.', 'macos'].map((d) => path.join(root, d)).find((d) => fs.existsSync(path.join(d, 'Podfile.lock')));
  if (!dir) return null;
  const lock = yaml(path.join(dir, 'Podfile.lock'));
  const names = new Map();
  for (const p of lock?.PODS ?? []) {
    const s = typeof p === 'string' ? p : Object.keys(p)[0];
    const m = String(s).match(/^([^\s/]+)(?:\/\S+)? \(([^)]+)\)/);
    if (m && !names.has(m[1])) names.set(m[1], m[2]);
  }
  // Flutter plugins and React Native modules come from local paths: their licenses are already in pub/npm.
  const local = new Set(Object.keys(lock?.['EXTERNAL SOURCES'] ?? {}).filter((k) => lock['EXTERNAL SOURCES'][k]?.[':path']));
  const acks = podAcknowledgements(path.join(dir, 'Pods', 'Target Support Files'));
  const out = [];
  let missing = 0;
  for (const [name, version] of names) {
    if (local.has(name)) continue;
    const podDir = path.join(dir, 'Pods', name);
    if (!isDir(podDir)) missing++;
    const text = licenseText(podDir) || acks[name]?.text || '';
    const declared = acks[name]?.license;
    const license = spdxFromText(text) ?? (declared ? spdxFromName(declared) : null);
    const note = !license && declared ? `The pod declares its license as “${declared}”: read its terms.` : '';
    out.push(entry('cocoapods', name, version, { license, text, note, url: `https://cocoapods.org/pods/${name}` }));
  }
  return { packages: out, note: missing ? 'Some pods are not installed: run pod install, then scan again.' : '' };
}

const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
/** CocoaPods' generated Pods-<target>-acknowledgements.plist: pod name → { license (from the podspec), text }. */
export function podAcknowledgements(supportDir) {
  const out = {};
  for (const t of list(supportDir)) {
    const xml = read(path.join(supportDir, t, `${t}-acknowledgements.plist`));
    for (const d of xml.split('<dict>')) {
      const field = (k) => d.match(new RegExp(`<key>${k}</key>\\s*<string>([\\s\\S]*?)</string>`))?.[1];
      const title = field('Title');
      if (!title || out[title]) continue;
      out[unxml(title)] = { license: field('License') ? unxml(field('License')).trim() : null, text: field('FooterText') ? unxml(field('FooterText')).trim() : '' };
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Swift Package Manager

function findResolved(root) {
  const found = [];
  for (const base of [root, path.join(root, 'ios'), path.join(root, 'macos')]) {
    if (fs.existsSync(path.join(base, 'Package.resolved'))) found.push(path.join(base, 'Package.resolved'));
    for (const f of list(base)) {
      const ws = f.endsWith('.xcworkspace') ? path.join(base, f) : f.endsWith('.xcodeproj') ? path.join(base, f, 'project.xcworkspace') : null;
      const p = ws && path.join(ws, 'xcshareddata', 'swiftpm', 'Package.resolved');
      if (p && fs.existsSync(p)) found.push(p);
    }
  }
  return [...new Set(found)];
}

function scanSwiftPM(root, { home }) {
  const files = findResolved(root);
  if (!files.length) return null;
  const pins = new Map();
  for (const f of files) {
    const r = json(f);
    for (const p of r?.pins ?? r?.object?.pins ?? []) {
      const url = p.location ?? p.repositoryURL ?? '';
      const name = p.identity ?? p.package ?? url.split('/').pop()?.replace(/\.git$/, '');
      if (name) pins.set(name.toLowerCase(), { name, url, version: p.state?.version ?? p.state?.branch ?? p.state?.revision?.slice(0, 7) ?? '' });
    }
  }
  const derived = path.join(home, 'Library', 'Developer', 'Xcode', 'DerivedData');
  const checkouts = list(derived).map((d) => path.join(derived, d, 'SourcePackages', 'checkouts')).filter(isDir);
  const out = [];
  let missing = 0;
  for (const { name, url, version } of pins.values()) {
    const repo = url.split('/').pop()?.replace(/\.git$/, '') ?? name;
    const dir = checkouts.map((c) => [path.join(c, repo), path.join(c, name)]).flat().find(isDir);
    if (!dir) missing++;
    out.push(entry('swiftpm', name, version, { text: dir ? licenseText(dir) : '', url: url.replace(/\.git$/, '') }));
  }
  return { packages: out, note: missing ? 'Some Swift packages have not been downloaded on this computer: open the project in Xcode (or build it once), then scan again.' : '' };
}

// ---------------------------------------------------------------------------------------------------------------
// Gradle (Android)

/** Libraries from gradle/libs.versions.toml: alias → "group:name:version". Only the parts appship needs. */
export function parseVersionCatalog(text) {
  const versions = {};
  const libs = {};
  let section = '';
  for (const raw of String(text).split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const sec = line.match(/^\[(\w+)\]$/);
    if (sec) {
      section = sec[1];
      continue;
    }
    const kv = line.match(/^([\w.-]+)\s*=\s*(.+)$/);
    if (!kv) continue;
    const [, key, value] = kv;
    if (section === 'versions') versions[key] = value.match(/^"([^"]*)"/)?.[1] ?? value.match(/strictly\s*=\s*"([^"]+)"|require\s*=\s*"([^"]+)"|prefer\s*=\s*"([^"]+)"/)?.slice(1).find(Boolean) ?? '';
    if (section === 'libraries') {
      const str = value.match(/^"([^"]+)"$/)?.[1];
      if (str) {
        libs[key] = str;
        continue;
      }
      const f = (k) => value.match(new RegExp(`\\b${k}\\s*=\\s*"([^"]+)"`))?.[1];
      const module = f('module') ?? (f('group') && f('name') ? `${f('group')}:${f('name')}` : null);
      const ref = value.match(/version\.ref\s*=\s*"([^"]+)"/)?.[1];
      const version = ref ? versions[ref] : f('version') ?? '';
      if (module) libs[key] = version ? `${module}:${version}` : module;
    }
  }
  return libs;
}

const GRADLE_CONFIGS = /^(implementation|api|compile|runtimeOnly|releaseImplementation|releaseApi|releaseRuntimeOnly)$/;
/** "group:artifact:version" coordinates written in a build.gradle(.kts), plus libs.xxx catalog aliases. */
export function gradleDependencies(text, catalog = {}) {
  const out = [];
  // Comments only where they start after a space or a line start: "META-INF/*" and "https://…" in strings stay.
  const src = String(text).replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1').replace(/(^|\s)\/\/.*$/gm, '$1');
  // One declaration per line: implementation("g:a:v"), implementation 'g:a:v', implementation(libs.foo.bar)
  const re = /^\s*(\w+)\s*\(?\s*(platform\s*\(|enforcedPlatform\s*\()?\s*(?:"([^"$]+)"|'([^'$]+)'|(libs(?:\.\w+)+))/;
  for (const line of src.split('\n')) {
    const m = line.match(re);
    if (!m || !GRADLE_CONFIGS.test(m[1]) || m[2]) continue; // platform(...) BOMs carry no code
    const alias = m[5]?.slice(5);
    const coord = m[3] ?? m[4] ?? (alias && (catalog[alias.replace(/\./g, '-')] ?? catalog[alias.replace(/\./g, '_')] ?? catalog[alias]));
    if (coord && /^[\w.-]+:[\w.-]+(:[\w.+-]+)?(@\w+)?$/.test(coord)) out.push(coord.replace(/@\w+$/, ''));
  }
  return [...new Set(out)];
}

function pomLicenses(cache, group, artifact, version, depth = 0) {
  const vdir = path.join(cache, group, artifact, version);
  for (const h of list(vdir)) {
    const pom = list(path.join(vdir, h)).find((f) => f.endsWith('.pom'));
    if (!pom) continue;
    const xml = read(path.join(vdir, h, pom));
    const names = [...xml.matchAll(/<license>[\s\S]*?<name>\s*([\s\S]*?)\s*<\/name>[\s\S]*?<\/license>/g)].map((x) => x[1]);
    if (names.length) return names;
    const parent = xml.match(/<parent>[\s\S]*?<groupId>([^<]+)<\/groupId>[\s\S]*?<artifactId>([^<]+)<\/artifactId>[\s\S]*?<version>([^<]+)<\/version>[\s\S]*?<\/parent>/);
    if (parent && depth < 3) return pomLicenses(cache, parent[1].trim(), parent[2].trim(), parent[3].trim(), depth + 1);
  }
  return [];
}

function scanGradle(root, { env, home }) {
  const base = ['android', '.'].map((d) => path.join(root, d)).find((d) => ['settings.gradle', 'settings.gradle.kts'].some((f) => fs.existsSync(path.join(d, f))));
  if (!base) return null;
  const catalog = parseVersionCatalog(read(path.join(base, 'gradle', 'libs.versions.toml')));
  const files = [];
  for (const mod of list(base)) {
    for (const f of ['build.gradle', 'build.gradle.kts']) if (fs.existsSync(path.join(base, mod, f))) files.push(path.join(base, mod, f));
  }
  const coords = [...new Set(files.flatMap((f) => gradleDependencies(read(f), catalog)))];
  const cache = path.join(env.GRADLE_USER_HOME ?? path.join(home, '.gradle'), 'caches', 'modules-2', 'files-2.1');
  const out = [];
  let missing = 0;
  for (const c of coords) {
    let [group, artifact, version] = c.split(':');
    if (!version) version = list(path.join(cache, group, artifact)).sort(compareVersions).pop() ?? ''; // version from a BOM
    const names = version ? pomLicenses(cache, group, artifact, version) : [];
    if (!names.length) missing++;
    const ids = names.map((n) => spdxFromName(n) ?? n);
    out.push(entry('gradle', `${group}:${artifact}`, version, { license: ids.length ? [...new Set(ids)].join(' OR ') : null, url: `https://central.sonatype.com/artifact/${group}/${artifact}` }));
  }
  const notes = !out.length ? [] : ['Gradle: only the libraries written in the build files are listed, not the ones they pull in. For the full list in the app itself, Google’s oss-licenses Gradle plugin can show it (see the guide).'];
  if (missing) notes.push(`${missing} Gradle librar${missing === 1 ? 'y has' : 'ies have'} no license in the Gradle cache: build the app once, then scan again.`);
  return out.length || missing ? { packages: out, note: notes.join(' ') } : null;
}

const compareVersions = (a, b) => a.localeCompare(b, undefined, { numeric: true });

// ---------------------------------------------------------------------------------------------------------------

const SCANNERS = { pub: scanPub, npm: scanNpm, cocoapods: scanPods, swiftpm: scanSwiftPM, gradle: scanGradle };
export const ECOSYSTEM_LABELS = { pub: 'Flutter / Dart', npm: 'npm', cocoapods: 'CocoaPods', swiftpm: 'Swift Package Manager', gradle: 'Gradle (Android)' };

/**
 * Scan a project. Returns { root, ecosystems: [{id, label, count, note}], packages: [...], counts: {risk: n} }.
 * Each package: { ecosystem, name, version, license, risk, url, text, note }.
 */
export function scanLicenses(root, { env = process.env, home = os.homedir() } = {}) {
  const ecosystems = [];
  const packages = [];
  for (const [id, scan] of Object.entries(SCANNERS)) {
    const res = scan(root, { env, home });
    if (!res) continue;
    ecosystems.push({ id, label: ECOSYSTEM_LABELS[id], count: res.packages.length, note: res.note || '' });
    packages.push(...res.packages);
  }
  packages.sort((a, b) => ORDER[b.risk] - ORDER[a.risk] || a.name.localeCompare(b.name));
  const counts = Object.fromEntries(RISKS.map((r) => [r, packages.filter((p) => p.risk === r).length]));
  return { root, ecosystems, packages, counts };
}

// ---------------------------------------------------------------------------------------------------------------
// The notice page

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const spdxUrl = (id) => (/^[\w.+-]+$/.test(id) && !['Unknown', 'Android-SDK', 'Public-Domain', 'BSD'].includes(id) ? `https://spdx.org/licenses/${id}.html` : '');

/** The packages that belong on the page (all of them; "Unknown" ones too, so nothing is left out silently). */
const noticeList = (report) => [...report.packages].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

export function noticeMarkdown(report, { appName = 'This app' } = {}) {
  const lines = [`# Open source licenses`, '', `${appName} uses the open source software listed below. Thank you to everyone who made it.`, ''];
  for (const p of noticeList(report)) {
    lines.push(`## ${p.name}${p.version ? ` ${p.version}` : ''}`, '', `License: ${p.license}${p.url ? ` · ${p.url}` : ''}`, '');
    if (p.text) lines.push('```', p.text.replace(/```/g, "'''"), '```', '');
    else if (spdxUrl(p.license)) lines.push(`License text: ${spdxUrl(p.license)}`, '');
  }
  return lines.join('\n');
}

export function noticeHtml(report, { appName = 'This app' } = {}) {
  const items = noticeList(report)
    .map(
      (p, i) => `<details id="p${i}"><summary><b>${esc(p.name)}</b>${p.version ? ` <span class="v">${esc(p.version)}</span>` : ''} <span class="l">${esc(p.license)}</span></summary>
${p.url ? `<p class="u"><a href="${esc(p.url)}" rel="noopener">${esc(p.url)}</a></p>` : ''}${p.text ? `<pre>${esc(p.text)}</pre>` : spdxUrl(p.license) ? `<p><a href="${spdxUrl(p.license)}" rel="noopener">${esc(p.license)} license text</a></p>` : ''}</details>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Open source licenses · ${esc(appName)}</title>
<style>
  :root { --bg: #fff; --ink: #16181d; --muted: #6b7280; --line: #e5e7eb; --code: #f6f7f9; color-scheme: light dark; }
  @media (prefers-color-scheme: dark) { :root { --bg: #141518; --ink: #eef0f3; --muted: #9aa0a8; --line: #2c2e33; --code: #1d1f23; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.55 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { font-size: 26px; margin: 0 0 8px; }
  .intro { color: var(--muted); margin: 0 0 24px; }
  details { border-top: 1px solid var(--line); padding: 12px 0; }
  summary { cursor: pointer; overflow-wrap: anywhere; }
  .v, .l, .u { color: var(--muted); font-size: 13px; }
  .l { margin-left: 6px; }
  .u { margin: 8px 0 0; overflow-wrap: anywhere; }
  a { color: inherit; }
  pre { background: var(--code); padding: 12px; border-radius: 8px; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<main>
<h1>Open source licenses</h1>
<p class="intro">${esc(appName)} uses the open source software listed below. Thank you to everyone who made it.</p>
${items}
</main>
</body>
</html>
`;
}

/** Writes release/licenses/open-source-licenses.{html,md}. Returns the paths written. */
export function writeNotice(report, dir, { appName } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const html = path.join(dir, 'open-source-licenses.html');
  const md = path.join(dir, 'open-source-licenses.md');
  fs.writeFileSync(html, noticeHtml(report, { appName }));
  fs.writeFileSync(md, noticeMarkdown(report, { appName }));
  return { html, md };
}

/** How to show the page inside the app, by project type. */
export function inAppHints(framework, ecosystems = []) {
  const has = (id) => ecosystems.some((e) => e.id === id);
  const out = [];
  if (framework === 'flutter' || has('pub')) out.push('Flutter: showLicensePage(context: context) (or an AboutListTile) lists the Dart packages’ licenses automatically. Native iOS/Android libraries are not in it: add them with LicenseRegistry.addLicense, or link to the page above.');
  if (framework === 'react-native' || has('npm')) out.push('React Native: add the HTML page to the app and open it in a WebView from Settings → About, or link to it on your website.');
  if (has('gradle')) out.push('Android: Google’s oss-licenses plugin (com.google.android.gms:oss-licenses-plugin) builds a licenses screen from all Gradle libraries, including the ones they pull in.');
  if (has('cocoapods')) out.push('iOS: CocoaPods also writes Pods/Target Support Files/Pods-<target>/Pods-<target>-acknowledgements.plist, which a Settings.bundle can show under Settings → your app.');
  if (has('swiftpm') || (!out.length && framework === 'native')) out.push('iOS: add the HTML page to the app and show it in a WKWebView, or link to it from Settings → About.');
  out.push('Website: put the HTML page next to your privacy policy (e.g. https://your-site/licenses) and link to it from the app.');
  return out;
}
