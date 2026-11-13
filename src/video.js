import fs from 'node:fs';
import path from 'node:path';
import { IOS_LOCALES } from './metadata.js';

// App Preview rules, checked against fastlane 2.234.0 (Deliver::SyncAppPreviews,
// Spaceship::ConnectAPI::AppPreviewSet). deliver skips a video that breaks them with only a warning,
// so doctor reports them as errors before anything is pushed.
export const MIN_FASTLANE_FOR_PREVIEWS = '2.234.0';
export const PREVIEW_EXTENSIONS = ['.mp4', '.mov', '.m4v'];
export const PREVIEW_MAX_BYTES = 500 * 1024 * 1024;
export const PREVIEW_MIN_SECONDS = 15;
export const PREVIEW_MAX_SECONDS = 30;
export const PREVIEWS_PER_TYPE = 3;

/** Accepted portrait resolutions per preview type (landscape is the same pair turned). */
export const PREVIEW_TYPES = {
  IPHONE_67: [[886, 1920]], // 6.9"
  IPHONE_65: [[886, 1920]],
  IPHONE_61: [[886, 1920]],
  IPHONE_58: [[886, 1920]],
  IPHONE_55: [[1080, 1920]],
  IPHONE_47: [[750, 1334]],
  IPHONE_40: [[1080, 1920]],
  IPAD_PRO_3GEN_129: [[1200, 1600]], // 13"
  IPAD_PRO_3GEN_11: [[1200, 1600]],
  IPAD_PRO_129: [[1200, 1600], [900, 1200]],
  IPAD_105: [[1200, 1600]],
  IPAD_97: [[900, 1200]],
};
// Same order as fastlane's PreviewType::ALL, which picks the first type whose name is in the file name.
const TYPE_ORDER = ['IPHONE_40', 'IPHONE_47', 'IPHONE_55', 'IPHONE_58', 'IPHONE_61', 'IPHONE_65', 'IPHONE_67', 'IPAD_97', 'IPAD_105', 'IPAD_PRO_129', 'IPAD_PRO_3GEN_11', 'IPAD_PRO_3GEN_129'];

export function previewTypeFromName(name) {
  const upper = String(name).toUpperCase();
  return TYPE_ORDER.find((t) => upper.includes(t)) ?? null;
}

export function versionAtLeast(version, min) {
  const a = String(version).split('.').map(Number);
  const b = min.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
  return true;
}

/**
 * Read duration (seconds) and the largest track size from an MP4/QuickTime file, from the container
 * headers only (mvhd, tkhd), like fastlane's VideoUtils. Returns null when it cannot be read.
 */
export function readVideoInfo(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size;
    const read = (pos, len) => {
      const buf = Buffer.alloc(len);
      return fs.readSync(fd, buf, 0, len, pos) === len ? buf : null;
    };
    const boxes = (start, end, fn) => {
      let pos = start;
      while (pos + 8 <= end) {
        const head = read(pos, 16);
        if (!head) return;
        let len = head.readUInt32BE(0);
        const type = head.toString('latin1', 4, 8);
        let headLen = 8;
        if (len === 1) {
          len = Number(head.readBigUInt64BE(8));
          headLen = 16;
        } else if (len === 0) len = end - pos;
        if (len < headLen || pos + len > end) return;
        if (fn(type, pos + headLen, pos + len) === false) return;
        pos += len;
      }
    };
    const info = { duration: null, width: null, height: null };
    boxes(0, size, (type, start, end) => {
      if (type !== 'moov') return;
      boxes(start, end, (t, s, e) => {
        if (t === 'mvhd') {
          const b = read(s, Math.min(e - s, 32));
          if (!b) return;
          const v1 = b[0] === 1;
          const scale = b.readUInt32BE(v1 ? 20 : 12);
          const dur = v1 ? Number(b.readBigUInt64BE(24)) : b.readUInt32BE(16);
          if (scale) info.duration = dur / scale;
        } else if (t === 'trak') {
          boxes(s, e, (tt, ts, te) => {
            if (tt !== 'tkhd') return;
            const b = read(ts, Math.min(te - ts, 96));
            if (!b) return;
            const at = b[0] === 1 ? 88 : 76;
            if (b.length < at + 8) return;
            const w = Math.round(b.readUInt32BE(at) / 65536);
            const h = Math.round(b.readUInt32BE(at + 4) / 65536);
            if (w * h > (info.width ?? 0) * (info.height ?? 0)) Object.assign(info, { width: w, height: h });
          });
        }
      });
      return false;
    });
    return info.duration === null && info.width === null ? null : info;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

const isVideo = (f) => PREVIEW_EXTENSIONS.includes(path.extname(f).toLowerCase());

/** The video files under previews/<locale>/, sorted by name. */
export function listPreviews(previewsPath) {
  if (!previewsPath || !fs.existsSync(previewsPath)) return {};
  const out = {};
  for (const locale of fs.readdirSync(previewsPath).sort()) {
    const dir = path.join(previewsPath, locale);
    if (!fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter(isVideo).sort();
    if (files.length) out[locale] = files.map((f) => path.join(dir, f));
  }
  return out;
}

export const hasPreviews = (previewsPath) => Object.keys(listPreviews(previewsPath)).length > 0;

/**
 * Check App Preview videos the way deliver will treat them. Returns doctor issues
 * ({ level, msg, hint }) and the locales that have videos.
 */
export function validatePreviews(previewsPath, { metadataLocales = [], fastlaneVersion = null } = {}) {
  const issues = [];
  const all = listPreviews(previewsPath);
  const rel = (f) => path.relative(path.dirname(previewsPath), f);
  if (fs.existsSync(previewsPath)) {
    for (const locale of fs.readdirSync(previewsPath)) {
      const dir = path.join(previewsPath, locale);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir)) {
        if (!isVideo(f) && !f.startsWith('.')) issues.push({ level: 'warn', msg: `${rel(path.join(dir, f))} is not a video deliver reads`, hint: `Use ${PREVIEW_EXTENSIONS.join(', ')}.` });
      }
    }
  }
  const locales = Object.keys(all);
  if (locales.length && fastlaneVersion && !versionAtLeast(fastlaneVersion, MIN_FASTLANE_FOR_PREVIEWS)) {
    issues.push({ level: 'error', msg: `App Preview videos need fastlane ${MIN_FASTLANE_FOR_PREVIEWS} or newer (you have ${fastlaneVersion})`, hint: 'Update fastlane (brew upgrade fastlane / gem update fastlane), or push with --no-previews.' });
  }
  for (const locale of locales) {
    if (!IOS_LOCALES.includes(locale)) {
      issues.push({ level: 'error', msg: `ios/previews/${locale}: not an App Store language code`, hint: 'Use the same folder names as release/ios/metadata (en-US, ja, de-DE…).' });
      continue;
    }
    if (metadataLocales.length && !metadataLocales.includes(locale)) {
      issues.push({ level: 'warn', msg: `ios/previews/${locale}: there is no store listing in this language`, hint: 'deliver skips videos for languages the version does not have.' });
    }
    const perType = {};
    for (const file of all[locale]) {
      const name = path.basename(file);
      const type = previewTypeFromName(name);
      if (!type) {
        issues.push({ level: 'error', msg: `${rel(file)}: the file name must say which device it is for`, hint: 'Add IPHONE_67 (iPhone 6.9″, 886×1920) or IPAD_PRO_3GEN_129 (iPad 13″, 1200×1600), e.g. 01_IPHONE_67.mp4.' });
        continue;
      }
      (perType[type] ??= []).push(name);
      const bytes = fs.statSync(file).size;
      if (bytes > PREVIEW_MAX_BYTES) issues.push({ level: 'error', msg: `${rel(file)} is ${Math.round(bytes / 1048576)} MB`, hint: 'App Preview videos must be 500 MB or less.' });
      const info = readVideoInfo(file);
      if (!info) {
        issues.push({ level: 'warn', msg: `${rel(file)}: could not read the video length and size`, hint: 'Make sure it is an H.264 .mp4 or .mov.' });
        continue;
      }
      if (info.duration !== null && (info.duration < PREVIEW_MIN_SECONDS || info.duration > PREVIEW_MAX_SECONDS)) {
        issues.push({ level: 'error', msg: `${rel(file)} is ${info.duration.toFixed(1)} s long`, hint: `App Preview videos must be ${PREVIEW_MIN_SECONDS} to ${PREVIEW_MAX_SECONDS} seconds.` });
      }
      if (info.width && info.height) {
        const [w, h] = info.width <= info.height ? [info.width, info.height] : [info.height, info.width];
        const ok = PREVIEW_TYPES[type].some(([cw, ch]) => cw === w && ch === h);
        if (!ok) issues.push({ level: 'error', msg: `${rel(file)} is ${info.width}×${info.height}`, hint: `${type} needs ${PREVIEW_TYPES[type].map(([a, b]) => `${a}×${b}`).join(' or ')} (portrait or landscape).` });
      }
    }
    for (const [type, names] of Object.entries(perType)) {
      if (names.length > PREVIEWS_PER_TYPE) issues.push({ level: 'warn', msg: `ios/previews/${locale}: ${names.length} ${type} videos`, hint: `Only the first ${PREVIEWS_PER_TYPE} by file name are uploaded.` });
    }
  }
  return { issues, locales };
}
