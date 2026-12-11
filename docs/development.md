# Phát triển và phát hành tool

## Kiến trúc

```
bin/appship.js          entry point
src/cli.js              định nghĩa lệnh (commander)
src/config.js           đọc và validate release.yml
src/credentials.js      resolve key: env → release.yml → profile; quản lý profile
src/locales.js          gói ngôn ngữ gợi ý (mã iOS và Play), danh sách mã Play, gợi ý đổi mã iOS sang Play
src/metadata.js         template và validate metadata, kích thước ảnh
src/signing.js          ký iOS từ file: đọc .mobileprovision, kiểm tra profile/certificate, ExportOptions.plist, import vào keychain
src/questionnaire.js    questionnaire → JSON cho fastlane, checklist cho phần làm tay
src/skills.js           liệt kê skill đi kèm, so sánh với bản trong dự án, copy vào .claude/skills/
src/context.js          gom config và key thành JSON context cho lane
src/apple-header.js     gọi thẳng App Store Connect API cho Product Page Header (Asset Library), vì fastlane chưa hỗ trợ; xem quyết định 10 trong design.md
src/fastlane.js         chạy fastlane trong release/.appship/fastlane-run
src/commands/*.js       từng lệnh (signing.js: `appship signing import|export-options`; skills.js: `appship skills list|add`)
fastlane/Fastfile       lane dùng chung; chỉ đọc context JSON, không tự parse YAML
templates/              release.yml, questionnaire.yml cho init
skills/                 skill đi kèm cho AI agent (release-notes, store-screenshots, store-video, app-content); init và `appship skills add` copy vào .claude/skills/ (Claude Code) hoặc .agents/skills/ (Codex, Antigravity) của dự án (xem skills.md)
website/                trang giới thiệu tĩnh (HTML/CSS/JS, không cần build, không nằm trong gói npm)
scripts/deploy-website.sh   đẩy website/ lên server
deploy/nginx/           server block nginx của trang giới thiệu
```

Luồng một lệnh: CLI đọc config, resolve key, validate, rồi ghi `context.json` với quyền 600. Tiếp theo nó copy `Fastfile` vào `release/.appship/fastlane-run/` và chạy `fastlane <platform> <lane>`. Chạy xong thì xoá `context.json`.

Dự án không chứa Fastfile riêng, nên khi sửa `fastlane/Fastfile` trong repo này, mọi dự án nhận thay đổi ở lần chạy tiếp theo.

## Output JSON (cho GUI, CI, AI agent)

Đặt `APPSHIP_JSON=1` thì `log.*` in mỗi thông báo thành một dòng JSON trên stdout:

```
{"type":"step","msg":"Doctor"}
{"type":"fail","msg":"en-US/description.txt still contains a TODO"}
{"type":"error","message":"release/ already exists","exitCode":1}
```

- `type`: `step`, `ok`, `warn`, `fail`, `hint`, `info`, `dim`; `error` chỉ xuất hiện một lần, ở cuối, khi lệnh dừng vì lỗi.
- `result`: dữ liệu có cấu trúc của lệnh, dạng `{"type":"result","command":"licenses","data":{…}}` (`log.result`). Hiện chỉ `licenses` dùng.
- Output của fastlane và `build_command` không bị bọc, nên dòng nào không parse được JSON thì coi là output thô.
- Không có TTY nên các lệnh ghi lên store sẽ báo lỗi nếu thiếu `--yes`. Chương trình gọi phải tự hỏi người dùng (hoặc chạy `--dry-run` trước) rồi mới truyền `--yes`, đúng quyết định 6 trong `design.md`.
- Code mới phải in qua `log.*`, không gọi `console.log` trực tiếp, để chế độ này luôn đúng.

## Chạy local

```bash
npm install
npm link            # lệnh appship trỏ vào source này
npm test
```

Thử trên dự án thật mà không đẩy gì lên store:

```bash
appship upload --dry-run
appship submit --dry-run
```

## Thêm một lane mới

1. Thêm lane vào `fastlane/Fastfile`. Đọc input từ `ios_ctx` hoặc `android_ctx`.
2. Nếu lane cần input mới, thêm trường vào `iosContext`/`androidContext` trong `src/context.js`.
3. Thêm lệnh hoặc tuỳ chọn trong `src/cli.js` và `src/commands/`.
4. Viết test (`test/`) và cập nhật `docs/commands.md`.

## Prompt dựng sẵn cho AI agent

Bản gốc nằm ở `docs/prompts.md`. Các prompt có mặt ở 3 chỗ, khi sửa phải sửa đủ:

- `docs/prompts.md` (cả 4 prompt)
- Mục `#ai-prompts` của `website/docs.html` và 7 bản dịch (cả 4 prompt, giữ tiếng Anh ở mọi ngôn ngữ), kèm khối giới thiệu prompt 1 trên trang chủ (`website/index.html` và bản dịch, mục `#ai-setup`)
- Prompt 1 trong `README.md` và `docs/README.vi.md`

Khi đổi tên lệnh, cờ, đường dẫn trong `release/` hoặc anchor của website, tìm trong prompt: `grep -rn 'appship \|docs.html#' docs/prompts.md`.

## Phát hành

Thông tin package:

- Tên: `appship-ai` (tên `appship` đã có người dùng). Cài ra lệnh `appship`, kèm alias `appship-ai` để `npx appship-ai …` chạy được.
- License: MIT (`LICENSE`), bản quyền W Lab.
- Repo (public): https://github.com/W-Geeks/appship-ai. `repository` và `bugs` trong `package.json` trỏ về repo; `homepage` trỏ về website https://cli.bestaso.app. Trong Settings của repo, ô Website cũng đặt là URL này, và footer của website có link GitHub nên hai bên trỏ lẫn nhau.
- README tiếng Anh ở gốc repo (hiển thị trên npm và GitHub); bản tiếng Việt ở `docs/README.vi.md`.

**Cài từ git** (một phiên bản cụ thể theo tag):

```bash
npm i -g git+https://github.com/W-Geeks/appship-ai.git#v1.0.0
```

**Đã publish** (tài khoản npm `jackty`, tài khoản cá nhân; chưa kèm bước "chạy thật với store", xem `roadmap.md`):

- `appship-ai@0.1.0`, ngày 2026-10-01, tag git `v0.1.0`.
- `appship-ai@0.2.0`, ngày 2026-10-01, tag git `v0.2.0`. Dùng Granular Access Token có Bypass 2FA; xoá khỏi máy ngay sau khi publish. Token lần này bị dán vào chat; đã revoke trên npmjs.com ngay sau đó.
- `appship-ai@0.3.0`, ngày 2026-10-16, tag git `v0.3.0`. Granular Access Token chỉ cho gói `appship-ai`, truyền qua file `--userconfig` tạm (không ghi vào `~/.npmrc`) và xoá ngay sau khi publish. Token lại bị dán vào chat nên phải revoke trên npmjs.com.
- `appship-ai@1.0.0`, ngày 2026-12-11, tag git `v1.0.0`. Token không còn bỏ qua được 2FA (npm hạn chế từ 2026): `npm publish` trả `E_STAGE_REQUIRED`. Cách đã dùng, với npm 12 (`npx -y npm@12 …`, npm 11 chưa có lệnh `stage`):
  1. Đóng gói từ commit sạch: `git archive HEAD | tar -x -C <thư mục tạm>` (tránh file đang sửa dở lọt vào gói).
  2. `npm stage publish --access public --auth-type=web --userconfig <file tạm>` trong thư mục đó; npm trả `stage id`.
  3. Chờ `npm stage view <id>` chuyển từ `validating` sang `staged` (khoảng 2 phút).
  4. `npm stage approve <id> --auth-type=web`: mở link `npmjs.com/auth/cli/…` để xác nhận 2FA trên trình duyệt. Lệnh cần TTY để chờ xác nhận.
  Token lại bị dán vào chat nên phải revoke trên npmjs.com.

Sau khi publish, registry có thể vẫn trả version cũ vài phút (cache). Kiểm tra bằng `curl -s https://registry.npmjs.org/appship-ai` thay vì chỉ `npm view`.

**Publish lên npm (các bước đã dùng):**

1. Tài khoản npmjs.com có **bật 2FA** (Account → Two-Factor Authentication).
2. `npm login`, rồi `npm whoami` để kiểm tra.
3. Xem trước nội dung package: `npm pack --dry-run`. Không được có key hay file `.env`.
4. `npm test && npm publish --access public`.

Khi 2FA chỉ dùng passkey (không có authenticator app), CLI không lấy được OTP: `npm publish` báo `EOTP` và không đưa link xác nhận qua trình duyệt. Hai cách: thêm authenticator app làm 2FA rồi `npm publish --otp=<mã>`, hoặc dùng Granular Access Token (Read and write, **All packages** vì gói mới chưa tồn tại, **bật Bypass two-factor authentication**), đặt bằng `npm config set //registry.npmjs.org/:_authToken <token>`. Thiếu Read and write/All packages thì npm trả 403; thiếu Bypass 2FA thì vẫn trả `EOTP`. Token không được dán vào chat hay commit; publish xong thì thu hồi token và `npm config delete //registry.npmjs.org/:_authToken`. Sau lần publish đầu, `npm view` có thể trả 404 vài phút vì registry cache kết quả "không tìm thấy"; thêm `--prefer-online` để kiểm tra.

**Ra phiên bản mới:**

```bash
# cập nhật CHANGELOG.md trước
npm version patch      # hoặc minor / major, tự tạo commit và tag
git push --follow-tags
npm publish
```

## Trang giới thiệu (cli.bestaso.app)

Trang tĩnh trong `website/` chạy ở https://cli.bestaso.app, trên VPS của W Lab (139.99.90.203, dùng chung với bestaso.app và các site khác của W Lab). Trước 2026-12 trang chạy ở `appship.ketchsoft.com`.

| Thành phần | Vị trí |
|---|---|
| File web | `/var/www/appship-cli` (chủ sở hữu `www-data`) |
| Config nginx | `/etc/nginx/sites-available/appship-cli`, symlink trong `sites-enabled`. Bản trong repo: `deploy/nginx/cli.bestaso.app.conf` (đủ cả phần HTTP và HTTPS) |
| HTTPS | Let's Encrypt: `certbot certonly --webroot -w /var/www/certbot -d cli.bestaso.app`, tự gia hạn bằng timer của certbot |
| DNS | Bản ghi A `cli` → `139.99.90.203` trong vùng `bestaso.app` |
| SSH | `wgroup@139.99.90.203`, key `~/.ssh/id_ed25519_wlab` (sudo không cần mật khẩu) |

**Cập nhật trang** sau khi sửa file trong `website/`:

```bash
scripts/deploy-website.sh --dry-run   # xem file nào sẽ thay đổi
scripts/deploy-website.sh
```

Script chỉ đồng bộ thư mục `/var/www/appship-cli` (rsync qua `sudo`, rồi trả quyền cho `www-data`), không đụng vào nginx. Có thể đổi host, key hoặc thư mục qua `APPSHIP_WEB_HOST`, `APPSHIP_WEB_KEY`, `APPSHIP_WEB_DIR`. CSS/JS được cache 1 giờ, nên trình duyệt có thể cần tải lại cứng để thấy thay đổi ngay.

**Nhiều ngôn ngữ:** bản tiếng Anh nằm ở gốc `website/`, mỗi ngôn ngữ khác là một thư mục con có đủ `index.html`, `docs.html` và `license.html` (`vi`, `ja`, `fr`, `es`, `pt` = pt-BR, `de`, `ko`), dùng chung `style.css` và `main.js`. Menu chọn ngôn ngữ là `<details class="lang-menu">` (chạy được khi tắt JS), hiện ngôn ngữ đang xem, cùng các thẻ `hreflang` trong `<head>`. Cả hai nằm giữa cặp comment `langs:head` / `langs:nav` và được sinh bởi `scripts/website-langs.mjs`. Đừng sửa tay hai khối này.

**Trang giấy phép** (`license.html`): tóm tắt MIT, toàn văn giấy phép, giấy phép của phần mềm bên thứ ba và lưu ý nhãn hiệu; link ở footer mọi trang. Toàn văn MIT luôn giữ tiếng Anh ở mọi ngôn ngữ và phải khớp với file `LICENSE` ở gốc repo. Khi đổi `LICENSE` hoặc thêm/bớt dependency trong `package.json`, sửa bảng "Third-party software" và văn bản ở cả 8 bản.

**Badge lượt tải npm:** `main.js` chèn một link `.dl-badge` (cùng nút Ko-fi, trong nhóm `.nav-promo`) cạnh logo trên thanh nav của mọi trang, hiện tổng lượt tải `appship-ai` lấy từ `https://api.npmjs.org/downloads/range/2024-01-01:<hôm nay>/appship-ai` (API có CORS, giới hạn khoảng 18 tháng nên ngày bắt đầu sớm không sao). Fetch khi tải trang và mỗi 60 giây (bỏ qua khi tab bị ẩn); lỗi mạng hoặc bị rate limit thì giữ số cũ, chưa có số thì ẩn badge. Viền badge có một vệt vàng chạy vòng quanh (conic-gradient xoay bằng `@property --dl-angle`) và phát sáng nhẹ theo nhịp 3 giây; khi người xem bật `prefers-reduced-motion` thì viền vàng đứng yên. Từ 960px trở xuống thanh nav không đủ chỗ, badge treo ngay dưới nav ở góc phải (trong padding đầu hero) và ẩn khi cuộn. Nhãn "downloads" từng ngôn ngữ nằm trong `DL_LABELS` ở `main.js`; thêm ngôn ngữ thì thêm nhãn vào đó.

**Ủng hộ qua Ko-fi:** trang Ko-fi là https://ko-fi.com/jackty101 (nối PayPal). Link nằm ở: nút "Buy me a coffee" cạnh badge lượt tải trên nav và nút nổi cố định ở góc phải dưới màn hình (`.kofi-pill`, `.kofi-float`, cả hai do `main.js` chèn vào mọi trang; URL ở `KOFI_URL`, nhãn từng ngôn ngữ ở `KOFI_LABELS`), footer của cả 24 trang (`.kofi-link`, ngay sau link GitHub), khối `.support` trong mục `closing` của 8 trang chủ, mục "Support" của `README.md` và "Ủng hộ" của `docs/README.vi.md`, `.github/FUNDING.yml` (nút Sponsor trên GitHub) và trường `funding` trong `package.json` (hiện trong `npm fund`, có hiệu lực từ lần publish sau). Đổi username thì sửa ở tất cả các chỗ này; kiểm tra bằng `grep -rn 'ko-fi.com' website README.md docs .github package.json`.

**Video giới thiệu** (mục `#video` ngay dưới hero của 8 trang chủ): video YouTube `2xf084XyVv0` (bản tiếng Anh, dùng cho mọi ngôn ngữ; nguồn ở `marketing/intro-video-en/`). Trang chỉ hiện ảnh `website/video-poster.jpg` (thumbnail của YouTube, host trên site) trong một link tới YouTube; khi bấm, `main.js` thay bằng iframe `youtube-nocookie.com` có `autoplay`, nên trước khi bấm trang không tải gì từ YouTube. Tắt JS thì link mở YouTube. Đổi video: thay ID ở 8 trang chủ (`grep -rn 2xf084XyVv0 website README.md docs`), tải lại thumbnail (`https://i.ytimg.com/vi/<id>/maxresdefault.jpg`) đè lên `video-poster.jpg` và sửa nhãn `0:30` nếu độ dài khác.

**Thẻ skill trên trang chủ:** mục Features có hai thẻ riêng cho skill `store-screenshots` (khung minh hoạ ảnh store vẽ bằng CSS, `.shot-board`, chữ trong ảnh cố ý giữ en/ja/vi ở mọi ngôn ngữ) và `app-content` (đoạn `questionnaire.yml` mẫu). Khi đổi kích thước ảnh trong skill hoặc tên khoá trong `templates/questionnaire.yml`, sửa cả hai thẻ ở 8 trang chủ.

**SEO:** khối `langs:head` còn chứa `canonical`, `hreflang` tuyệt đối (kèm `x-default`), `robots`, `theme-color`, Open Graph (kèm `og:locale` và `og:locale:alternate`), Twitter Card và JSON-LD (`SoftwareApplication` cho trang chủ, `TechArticle` cho docs). Cùng script đó sinh `website/sitemap.xml` (có `xhtml:link` các ngôn ngữ) và `website/robots.txt`. Dữ liệu lấy từ: `<meta name="description">` và `<title>` của từng trang (trang docs); `<title>` trang chủ lấy từ trường `title` trong `LANGS`. Muốn đổi title hay mô tả thì sửa ở đó (hoặc trong trang), rồi chạy lại script. Ảnh chia sẻ `website/og.png` (1200×630) là ảnh tĩnh, sinh bằng cách chụp một trang HTML; đổi thương hiệu thì chụp lại. Domain nằm ở hằng `BASE` trong script.

- Sửa nội dung: sửa bản tiếng Anh trước, rồi sửa các bản dịch tương ứng. Các bản dịch phải giữ nguyên class, id, anchor `#...` và SVG; chỉ đổi chữ. Nhãn nút Copy của từng ngôn ngữ nằm trong `LABELS` ở `website/main.js`.
- Thêm ngôn ngữ: thêm dòng vào `LANGS` trong `scripts/website-langs.mjs` (thư mục, mã `lang` HTML, mã `og:locale`, tên hiển thị, title trang chủ), thêm nhãn vào `LABELS`, `DL_LABELS` và `KOFI_LABELS` trong `main.js`, tạo `index.html`, `docs.html` và `license.html` trong thư mục mới (trong bản dịch: `../style.css`, `../main.js`, chép nguyên hai khối marker), rồi chạy `node scripts/website-langs.mjs` để cập nhật menu, `hreflang`, thẻ SEO và sitemap của mọi trang.
- Footer của mọi trang có link GitHub và link Ko-fi (`https://github.com/W-Geeks/appship-ai`, mỗi trang đúng một link). Nếu đổi tên repo thì sửa ở 24 trang; kiểm tra bằng `grep -rc 'W-Geeks/appship-ai' website/`. Chỉ deploy website sau khi repo đã public, nếu không link sẽ 404.

**Blog** (`/blog/`, chỉ tiếng Anh): mỗi bài là một file `blog/<slug>.md` (tên file là URL, chữ thường và gạch ngang) với front matter YAML: `title`, `description` (một câu, dùng cho SEO và RSS), `date` (YYYY-MM-DD); tuỳ chọn `updated`, `tags`, `image` (đường dẫn trong site, ví dụ `/studio/shot-ja.jpg`), `image_alt`, `product` (`cli` hoặc `studio`: khối kêu gọi cuối bài), `draft: true` (chưa đăng). Markdown chỉ hỗ trợ: `##`/`###` tiêu đề, đoạn văn, danh sách `-` và `1.`, khối code ```, `>` trích dẫn, bảng `|`, **đậm**, *nghiêng*, `code`, link và ảnh. Link nội bộ viết dạng `/studio/`. Chạy `npm run website` (= `scripts/website-blog.mjs` rồi `website-langs.mjs`) để sinh `website/blog/<slug>/index.html`, `website/blog/index.html`, `website/blog/feed.xml` và cập nhật sitemap; thư mục bài đã xoá được dọn (chỉ thư mục do script sinh). Đừng sửa tay các file sinh ra; CSS riêng của blog là `website/blog/blog.css` (dùng chung token và nav của `website/studio/studio.css`). Chỉ viết điều đã kiểm chứng (luật store kèm link nguồn của Apple/Google), không viết số liệu hay lời quảng cáo không có căn cứ.

**Khi sửa config nginx:** server đang chạy nhiều site khác. Chỉ sửa file của appship, luôn chạy `nginx -t` trước và chỉ `systemctl reload nginx` khi test đạt.

**Homebrew tap (tuỳ chọn):** tạo repo `homebrew-tap` với formula phụ thuộc `node` và `fastlane`, trỏ tới tarball của release trên GitHub. Người dùng cài bằng `brew install W-Geeks/tap/appship`.
