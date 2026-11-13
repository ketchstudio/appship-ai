import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { previewTypeFromName, readVideoInfo, validatePreviews, versionAtLeast } from '../src/video.js';
import { tmpDir } from './helpers.js';

const box = (type, ...parts) => {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length + 8);
  head.write(type, 4, 'latin1');
  return Buffer.concat([head, body]);
};
/** Smallest MP4 the parser needs: ftyp + moov(mvhd, trak(tkhd)) + a fake mdat. */
function fakeMp4({ seconds, width, height, v1 = false }) {
  let mvhd;
  if (v1) {
    mvhd = Buffer.alloc(32);
    mvhd[0] = 1;
    mvhd.writeUInt32BE(600, 20);
    mvhd.writeBigUInt64BE(BigInt(Math.round(seconds * 600)), 24);
  } else {
    mvhd = Buffer.alloc(100);
    mvhd.writeUInt32BE(600, 12);
    mvhd.writeUInt32BE(Math.round(seconds * 600), 16);
  }
  const tkhd = Buffer.alloc(84);
  tkhd.writeUInt32BE(width * 65536, 76);
  tkhd.writeUInt32BE(height * 65536, 80);
  const audio = Buffer.alloc(84); // audio track: 0×0
  return Buffer.concat([box('ftyp', Buffer.from('isom')), box('mdat', Buffer.alloc(64)), box('moov', box('mvhd', mvhd), box('trak', box('tkhd', audio)), box('trak', box('tkhd', tkhd)))]);
}

test('readVideoInfo reads duration and size from the container headers', () => {
  const dir = tmpDir();
  const f = path.join(dir, 'a.mp4');
  fs.writeFileSync(f, fakeMp4({ seconds: 20.5, width: 886, height: 1920 }));
  assert.deepEqual(readVideoInfo(f), { duration: 20.5, width: 886, height: 1920 });
  fs.writeFileSync(f, fakeMp4({ seconds: 16, width: 1600, height: 1200, v1: true }));
  assert.deepEqual(readVideoInfo(f), { duration: 16, width: 1600, height: 1200 });
  fs.writeFileSync(f, 'not a video at all');
  assert.equal(readVideoInfo(f), null);
});

test('preview type from file name, same order as fastlane', () => {
  assert.equal(previewTypeFromName('01_iphone_67.mp4'), 'IPHONE_67');
  assert.equal(previewTypeFromName('02_IPAD_PRO_3GEN_129.mov'), 'IPAD_PRO_3GEN_129');
  assert.equal(previewTypeFromName('02_IPAD_PRO_129.mov'), 'IPAD_PRO_129');
  assert.equal(previewTypeFromName('demo.mp4'), null);
  assert.ok(versionAtLeast('2.234.0', '2.234.0'));
  assert.ok(versionAtLeast('2.240.1', '2.234.0'));
  assert.ok(!versionAtLeast('2.232.2', '2.234.0'));
});

test('validatePreviews reports what deliver would skip', () => {
  const root = tmpDir();
  const p = path.join(root, 'previews');
  const put = (locale, name, opts) => (fs.mkdirSync(path.join(p, locale), { recursive: true }), fs.writeFileSync(path.join(p, locale, name), opts ? fakeMp4(opts) : 'x'));
  assert.deepEqual(validatePreviews(p), { issues: [], locales: [] });

  put('en-US', '01_IPHONE_67.mp4', { seconds: 20, width: 886, height: 1920 });
  put('en-US', '02_IPAD_PRO_3GEN_129.mp4', { seconds: 25, width: 1600, height: 1200 }); // landscape is fine
  let r = validatePreviews(p, { metadataLocales: ['en-US'], fastlaneVersion: '2.234.0' });
  assert.deepEqual(r.issues, []);
  assert.deepEqual(r.locales, ['en-US']);

  put('en-US', '03_IPHONE_67.mp4', { seconds: 40, width: 1080, height: 1920 });
  put('en-US', 'promo.mp4', { seconds: 20, width: 886, height: 1920 });
  put('en-US', 'notes.txt');
  put('english', '01_IPHONE_67.mp4', { seconds: 20, width: 886, height: 1920 });
  put('ja', '01_IPHONE_67.mp4', { seconds: 20, width: 886, height: 1920 });
  r = validatePreviews(p, { metadataLocales: ['en-US'], fastlaneVersion: '2.232.2' });
  const msgs = r.issues.map((i) => `${i.level}: ${i.msg}`);
  assert.ok(msgs.some((m) => m.startsWith('error: App Preview videos need fastlane 2.234.0')));
  assert.ok(msgs.includes('error: previews/en-US/03_IPHONE_67.mp4 is 40.0 s long'));
  assert.ok(msgs.includes('error: previews/en-US/03_IPHONE_67.mp4 is 1080×1920'));
  assert.ok(msgs.includes('error: previews/en-US/promo.mp4: the file name must say which device it is for'));
  assert.ok(msgs.includes('warn: previews/en-US/notes.txt is not a video deliver reads'));
  assert.ok(msgs.includes('error: ios/previews/english: not an App Store language code'));
  assert.ok(msgs.includes('warn: ios/previews/ja: there is no store listing in this language'));

  for (const n of ['04', '05']) put('ja', `${n}_IPHONE_67.mp4`, { seconds: 20, width: 886, height: 1920 });
  fs.rmSync(path.join(p, 'ja', '01_IPHONE_67.mp4'));
  put('ja', '06_IPHONE_67.mp4', { seconds: 20, width: 886, height: 1920 });
  put('ja', '07_IPHONE_67.mp4', { seconds: 20, width: 886, height: 1920 });
  r = validatePreviews(p, { metadataLocales: ['en-US', 'ja'] });
  assert.ok(r.issues.some((i) => i.msg === 'ios/previews/ja: 4 IPHONE_67 videos'));
});
