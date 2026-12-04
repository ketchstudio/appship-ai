import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gradleDependencies, licenseRisk, noticeHtml, parseVersionCatalog, scanLicenses, spdxFromName, spdxFromText } from '../src/licenses.js';
import { appship, tmpDir } from './helpers.js';

const MIT = 'MIT License\n\nCopyright (c) 2024 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software…';
const GPL3 = 'GNU GENERAL PUBLIC LICENSE\nVersion 3, 29 June 2007\n…';
const MPL2 = 'Mozilla Public License Version 2.0\n==================================\n1. Definitions … "Secondary License" means either the GNU General Public License, Version 2.0, the GNU Lesser General Public License, Version 2.1, the GNU Affero General Public License, Version 3.0 …';

function writer(root) {
  return (rel, content) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  };
}

test('licenses: names, texts and risk levels', () => {
  assert.equal(spdxFromName('The Apache Software License, Version 2.0'), 'Apache-2.0');
  assert.equal(spdxFromName('GNU Lesser General Public License v2.1'), 'LGPL-2.1');
  assert.equal(spdxFromName('GNU General Public License, version 2 with the Classpath Exception'), 'GPL-2.0-with-classpath-exception');
  assert.equal(spdxFromName('MIT'), 'MIT');
  assert.equal(spdxFromText(MIT), 'MIT');
  assert.equal(spdxFromText(MPL2), 'MPL-2.0');
  assert.equal(spdxFromText(GPL3), 'GPL-3.0');
  assert.equal(licenseRisk('(MIT OR GPL-3.0)'), 'permissive');
  assert.equal(licenseRisk('MIT AND GPL-3.0'), 'strong');
  assert.equal(licenseRisk('LGPL-2.1'), 'weak');
  assert.equal(licenseRisk('GPL-2.0-with-classpath-exception'), 'weak');
  assert.equal(licenseRisk('UNLICENSED'), 'unknown');
  assert.equal(licenseRisk(null), 'unknown');
});

test('licenses: Gradle build files and version catalogs', () => {
  const catalog = parseVersionCatalog('[versions]\ncore = "1.2.0"\n[libraries]\nandroidx-core = { module = "androidx.core:core-ktx", version.ref = "core" }\nbom = { group = "a.b", name = "bom", version = "3" }\nplain = "x.y:z:1"\n');
  assert.deepEqual(catalog, { 'androidx-core': 'androidx.core:core-ktx:1.2.0', bom: 'a.b:bom:3', plain: 'x.y:z:1' });
  const gradle = `
    packaging { resources { excludes += "/META-INF/*" } }
    dependencies {
      implementation(platform(libs.bom))
      implementation(libs.androidx.core)
      implementation "com.squareup.okhttp3:okhttp:4.12.0" // http
      testImplementation 'junit:junit:4.13.2'
      // implementation("commented:out:1")
      api("io.coil-kt:coil:2.6.0")
    }`;
  assert.deepEqual(gradleDependencies(gradle, catalog), ['androidx.core:core-ktx:1.2.0', 'com.squareup.okhttp3:okhttp:4.12.0', 'io.coil-kt:coil:2.6.0']);
});

test('licenses: scans pub, npm, CocoaPods and Gradle from local files only', () => {
  const root = tmpDir();
  const home = tmpDir('appship-home-');
  const w = writer(root);
  const h = writer(home);

  // Flutter: http (MIT) pulls in a GPL package; build_runner is a dev dependency and is not shipped.
  w('pubspec.yaml', 'name: demo\ndependencies:\n  flutter:\n    sdk: flutter\n  http: ^1.0.0\n  own_pkg:\n    path: packages/own_pkg\ndev_dependencies:\n  build_runner: ^2.0.0\n');
  w('packages/own_pkg/pubspec.yaml', 'name: own_pkg\n');
  w(
    'pubspec.lock',
    `packages:
  flutter: { dependency: "direct main", source: sdk, version: "0.0.0", description: flutter }
  http: { dependency: "direct main", source: hosted, version: "1.2.0", description: { name: http, url: "https://pub.dev" } }
  gpl_thing: { dependency: transitive, source: hosted, version: "0.1.0", description: { name: gpl_thing, url: "https://pub.dev" } }
  own_pkg: { dependency: "direct main", source: path, version: "0.0.1", description: { path: packages/own_pkg, relative: true } }
  build_runner: { dependency: "direct dev", source: hosted, version: "2.4.0", description: { name: build_runner, url: "https://pub.dev" } }
`,
  );
  h('.pub-cache/hosted/pub.dev/http-1.2.0/pubspec.yaml', 'name: http\ndependencies:\n  gpl_thing: ^0.1.0\n');
  h('.pub-cache/hosted/pub.dev/http-1.2.0/LICENSE', MIT);
  h('.pub-cache/hosted/pub.dev/gpl_thing-0.1.0/pubspec.yaml', 'name: gpl_thing\n');
  h('.pub-cache/hosted/pub.dev/gpl_thing-0.1.0/LICENSE', GPL3);

  // npm: left-pad shipped, eslint (dev) not.
  w('package.json', JSON.stringify({ dependencies: { 'left-pad': '^1.0.0' }, devDependencies: { eslint: '^9' } }));
  w('node_modules/left-pad/package.json', JSON.stringify({ name: 'left-pad', version: '1.3.0', license: 'WTFPL', dependencies: { tiny: '1' } }));
  w('node_modules/tiny/package.json', JSON.stringify({ name: 'tiny', version: '1.0.0' }));
  w('node_modules/tiny/LICENSE.md', MIT);
  w('node_modules/eslint/package.json', JSON.stringify({ name: 'eslint', version: '9.0.0', license: 'MIT' }));

  // CocoaPods: a pod from the specs repo, and a Flutter plugin pod from a local path (skipped).
  w('ios/Podfile.lock', 'PODS:\n  - Alamofire (5.9.0)\n  - Firebase/Core (11.0.0):\n    - FirebaseCore\n  - http_plugin (0.0.1)\nEXTERNAL SOURCES:\n  http_plugin:\n    :path: .symlinks/plugins/http_plugin/ios\n');
  w('ios/Pods/Alamofire/LICENSE', MIT);
  w('ios/Pods/Target Support Files/Pods-Runner/Pods-Runner-acknowledgements.plist', '<plist><dict><array><dict><key>FooterText</key><string>Copyright Google</string><key>License</key><string>Apache-2.0</string><key>Title</key><string>Firebase</string></dict></array></dict></plist>');

  // Gradle: license name from the POM in the Gradle cache.
  w('android/settings.gradle', "include ':app'\n");
  w('android/app/build.gradle', 'dependencies {\n  implementation "com.squareup.okhttp3:okhttp:4.12.0"\n}\n');
  h('.gradle/caches/modules-2/files-2.1/com.squareup.okhttp3/okhttp/4.12.0/abc/okhttp-4.12.0.pom', '<project><licenses><license><name>The Apache Software License, Version 2.0</name></license></licenses></project>');

  const r = scanLicenses(root, { env: {}, home });
  const by = Object.fromEntries(r.packages.map((p) => [p.name, p]));
  assert.deepEqual(r.ecosystems.map((e) => e.id), ['pub', 'npm', 'cocoapods', 'gradle']);
  assert.equal(by.http.license, 'MIT');
  assert.equal(by.gpl_thing.risk, 'strong');
  assert.equal(by.build_runner, undefined, 'dev dependencies are not shipped');
  assert.equal(by.own_pkg, undefined, 'the app’s own packages are not third-party');
  assert.equal(by.Flutter.license, 'BSD-3-Clause');
  assert.equal(by['left-pad'].license, 'WTFPL');
  assert.equal(by.tiny.license, 'MIT');
  assert.equal(by.eslint, undefined);
  assert.equal(by.Alamofire.license, 'MIT');
  assert.equal(by.Firebase.license, 'Apache-2.0');
  assert.equal(by.http_plugin, undefined);
  assert.equal(by['com.squareup.okhttp3:okhttp'].license, 'Apache-2.0');
  assert.equal(r.packages[0].name, 'gpl_thing', 'riskiest first');
  assert.equal(r.counts.strong, 1);

  const html = noticeHtml(r, { appName: 'Demo <App>' });
  assert.match(html, /Demo &lt;App&gt; uses the open source software/);
  assert.match(html, /Permission is hereby granted/);
});

test('licenses: CLI writes the notice page and emits a result in JSON mode', () => {
  const root = tmpDir();
  const w = writer(root);
  w('package.json', JSON.stringify({ name: 'demo', dependencies: { a: '1' } }));
  w('node_modules/a/package.json', JSON.stringify({ name: 'a', version: '1.0.0', license: 'GPL-3.0' }));
  const res = appship(['licenses', '--write', '--dir', root], { cwd: root, env: { APPSHIP_JSON: '1' } });
  assert.equal(res.code, 0, res.out);
  const result = res.out.split('\n').filter((l) => l.includes('"result"')).map((l) => JSON.parse(l))[0];
  assert.equal(result.command, 'licenses');
  assert.equal(result.data.counts.strong, 1);
  assert.equal(result.data.packages[0].text, undefined, 'license texts stay out of events');
  assert.equal(result.data.notice.html, path.join('release', 'licenses', 'open-source-licenses.html'));
  assert.ok(fs.existsSync(path.join(root, 'release', 'licenses', 'open-source-licenses.md')));
});
