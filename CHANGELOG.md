# Changelog

## Chưa phát hành

- Website: trang `/blog/` có nút sang blog AppShip Studio (`https://bestaso.app/blog/`); JSON-LD `Blog` gắn với site và app CLI (`isPartOf`, `about`) và `relatedLink` tới blog Studio. Phía bestaso.app: nav có link CLI, và các trang Studio đã dịch trỏ tới trang CLI cùng ngôn ngữ. CLI không đổi.

## 1.0.0 — 2026-12-11

- Phiên bản 1.0.0, gồm mọi thay đổi từ sau 0.3.0 liệt kê bên dưới (lệnh `licenses`, video App Preview, `APPSHIP_JSON=1`, website và blog…) và việc đổi chủ sở hữu sang W Lab. Việc chạy thật với store vẫn theo dõi ở `docs/roadmap.md`.
- Tên hiển thị **AppShip CLI** (gói npm và lệnh vẫn là `appship-ai` / `appship`), cho khớp với AppShip Studio: tiêu đề trang, `og:site_name`, blog, README EN/VI, `description` và `keywords` trong `package.json`.
- Website (SEO, liên kết với AppShip Studio):
  - JSON-LD mọi trang là một `@graph`: `WebPage`/`TechArticle`, `SoftwareApplication` AppShip CLI (`@id` `https://cli.bestaso.app/#app`, `softwareVersion` đọc từ `package.json`, `downloadUrl` npm, `sameAs` GitHub và npm), AppShip Studio (`@id` `https://bestaso.app/#app`, `isBasedOn` CLI) và tổ chức W Lab (`@id` `https://w-lab.app/#org`). Site Studio dùng cùng các `@id` này.
  - Trang chủ 8 ngôn ngữ có mục `#studio` so sánh CLI và Studio, link sang `https://bestaso.app/<ngôn ngữ>/`; nav và footer của trang chủ, docs, license (8 ngôn ngữ) và blog có link Studio.
  - Bỏ trang trùng `/studio/` (nội dung đã có ở bestaso.app); nginx chuyển `/studio/` sang `https://bestaso.app/` bằng 301, ảnh và CSS trong `website/studio/` giữ lại cho blog. Sitemap không còn `/studio/`.
  - Nhãn phiên bản trên website: `v1.0.0 · free & open source` (8 ngôn ngữ).
- README EN/VI có đoạn giới thiệu AppShip Studio và link bestaso.app.

- Đổi chủ sở hữu và địa chỉ: repo chuyển về `W-Geeks/appship-ai`; website chuyển từ `appship.ketchsoft.com` sang https://cli.bestaso.app (VPS của W Lab); thương hiệu và bản quyền đổi từ Ketchsoft sang W Lab (`LICENSE`, `author` trong `package.json`, footer và JSON-LD của website, README EN/VI, tài liệu). `scripts/deploy-website.sh` và `deploy/nginx/cli.bestaso.app.conf` dùng VPS mới. Trang npm cập nhật ở lần publish sau. CLI không đổi.

- Lệnh mới `appship licenses [--write] [--out <thư mục>] [--dir <dự án>]`: liệt kê thư viện mã nguồn mở app mang theo và giấy phép của từng cái, đọc từ `pubspec.lock` + pub cache, `node_modules` (hoặc `package-lock.json`), `Podfile.lock` + `Pods/`, `Package.resolved` + checkout của Xcode, và thư viện trực tiếp trong file Gradle + POM trong cache Gradle. Không gọi mạng. Phân mức permissive / conditions / copyleft / unknown; `--write` ghi `release/licenses/open-source-licenses.html` và `.md` kèm toàn văn giấy phép; gợi ý cách hiện trong app theo loại dự án. Không phải tư vấn pháp lý.
- `doctor` có mục "Open source licenses": cảnh báo package copyleft, chưa có trang licenses, hoặc trang cũ hơn file lock. Tắt bằng `--skip-licenses`.
- `APPSHIP_JSON=1`: loại sự kiện mới `result` (`{"type":"result","command":"licenses","data":{…}}`) cho dữ liệu có cấu trúc.
- 4 test mới (tổng 49).

- Website: trang `/studio/`: kiểm tra trang store (ASO) chuyển từ "Coming soon" sang gói Free; Pro thêm lịch sử release; bỏ Hosted AI (agent luôn dùng tài khoản AI của người dùng). CLI không đổi.
- Website: trang `/studio/` cập nhật gói Pro: khung máy và bố cục Big screen cho screenshot, hộp thư review cho cả hai store (đã có trong Studio, không còn ghi "Planned"). CLI không đổi.
- Video **App Preview** cho App Store: đặt video ở `release/ios/previews/<locale>/`, tên file chứa loại thiết bị (ví dụ `01_IPHONE_67.mp4`). `appship metadata` và `first-release` đẩy video qua deliver (`app_previews_path`, `overwrite_preview_videos: true`) khi thư mục có video, và hỏi xác nhận vì thay các video đang có. Cần fastlane 2.234.0+ (bản cũ hơn thì lane dừng với hướng dẫn). Tắt bằng `--no-previews` hoặc `ios.upload_previews: false`; đổi thư mục bằng `ios.previews_path`. `submit` không đẩy video.
- `doctor` (và `metadata` trước khi push) kiểm tra video App Preview theo luật của fastlane 2.234.0, vì deliver chỉ cảnh báo rồi bỏ qua video sai: tên thư mục là locale iOS, tên file có loại thiết bị, dài 15–30 giây, đúng kích thước theo loại (iPhone 886×1920, iPad 1200×1600…), tối đa 500 MB, tối đa 3 video mỗi loại, fastlane đủ mới. Độ dài và kích thước đọc từ header MP4/QuickTime, không cần ffprobe.
- Skill mới `store-video`: lên kịch bản, quay từ iOS Simulator (`simctl recordVideo`) hoặc Android (`screenrecord`), dịch tiêu đề, dựng bằng ffmpeg đúng kích thước và độ dài App Preview, xuất ảnh poster để duyệt, chạy `doctor`. Với Google Play: chuẩn bị file để người dùng đưa lên YouTube rồi ghi link vào `video.txt`.
- 4 test mới cho video.
- Website: blog tiếng Anh ở `/blog/` kèm RSS (`/blog/feed.xml`, RSS 2.0 có `content:encoded`). Bài viết là file Markdown trong `blog/` (ngoài `website/`, không vào gói npm), sinh trang bằng `scripts/website-blog.mjs` (không thêm dependency): mỗi bài có `canonical`, Open Graph `article`, JSON-LD `BlogPosting` và `BreadcrumbList`, mục lục; trang danh sách có JSON-LD `Blog`. `sitemap.xml` có blog và từng bài (kèm `lastmod`). Trang `/studio/` và trang chủ tiếng Anh có link Blog và thẻ RSS. Lệnh mới `npm run website` (blog rồi sitemap). 4 bài đầu: kích thước screenshot, luật video App Preview, release cả hai store từ một file config, giới thiệu AppShip Studio. 2 test mới (tổng 45).
- Website: trang `/studio/` đổi sang giao diện riêng (không dùng `style.css`/`main.js` của trang CLI): tông tím, font Bricolage Grotesque + Instrument Sans, bố cục dạng thẻ, có chế độ tối.
- Website: trang `/studio/` (tiếng Anh) giới thiệu AppShip Studio, app desktop trả phí xây trên CLI này: 6 bước, bảo mật key, agent và API key tự nhập, screenshot maker, video App Preview, các phần sắp có, bảng giá (chưa có giá), FAQ. Trang chủ tiếng Anh có link "Studio" ở nav và footer; `sitemap.xml` có `/studio/` (`scripts/website-langs.mjs` giữ trang này khi tạo lại sitemap). CLI không đổi.

- Chế độ máy đọc `APPSHIP_JSON=1`: mọi thông báo của CLI in thành một object JSON mỗi dòng (NDJSON) trên stdout, dạng `{"type":"step|ok|warn|fail|hint|info|dim","msg":"..."}`; lỗi dừng lệnh in `{"type":"error","message":"...","exitCode":n}`. Output của fastlane và `build_command` vẫn đi thẳng ra, nên dòng không phải JSON là output thô. Dùng cho GUI, CI và AI agent. Không đổi gì khi không đặt biến này. Thêm 1 test (tổng 39).
- Website: mục video giới thiệu 30 giây ngay dưới phần đầu trang chủ (8 ngôn ngữ). Trang chỉ hiện ảnh thumbnail host trên site, bấm vào mới tải player `youtube-nocookie.com`. Hai thẻ feature mới giới thiệu riêng skill `store-screenshots` (kèm khung minh hoạ ảnh store nhiều ngôn ngữ, đúng kích thước) và `app-content` (kèm đoạn `questionnaire.yml` được điền từ code). README EN/VI có link video.
- Website: nút "Buy me a coffee" (Ko-fi) đặt cạnh badge lượt tải với cùng kiểu viền nhấp nháy, và một nút nổi cố định ở góc phải dưới mọi trang (màn từ 560px trở xuống chỉ còn biểu tượng ly cà phê).
- Ủng hộ qua Ko-fi (https://ko-fi.com/jackty101): link ở footer mọi trang website và một khối "Buy me a coffee" cuối trang chủ (8 ngôn ngữ), mục Support/Ủng hộ trong README EN/VI, `.github/FUNDING.yml` để GitHub hiện nút Sponsor, trường `funding` trong `package.json` cho `npm fund`.
- Website: badge tổng lượt tải npm của `appship-ai` ở góc trên mọi trang (8 ngôn ngữ), lấy từ API downloads của npm khi tải trang và mỗi 60 giây. Viền badge có vệt sáng vàng chạy vòng quanh và phát sáng nhẹ (đứng yên khi bật giảm chuyển động). Màn từ 960px trở xuống thì badge nằm ngay dưới thanh nav và ẩn khi cuộn. CLI không đổi.

## 0.3.0 — 2026-10-16

- Lệnh mới `appship header --file <ảnh> [--app-version] [--locale] [--dry-run|--yes]` (iOS): upload ảnh lên App Asset Library của App Store Connect và gắn vào **Product Page Header** của phiên bản iOS đang sửa được (`PREPARE_FOR_SUBMISSION`, các trạng thái bị reject). Ảnh phải là PNG/JPEG 3840×1646 hoặc PNG 5244×2950, không có alpha; lệnh kiểm tra trước khi gọi Apple. Nếu locale đã có header thì thay placement cũ; tạo placement mới lỗi thì gắn lại ảnh cũ. Hỏi xác nhận trước khi ghi, chế độ không tương tác phải có `--yes`. Chưa hỗ trợ video header và phiên bản đã phát hành.
- Lệnh này gọi thẳng App Store Connect API (JWT ES256 từ API key, không qua fastlane), vì fastlane 2.232.2 chưa có Asset Library. Ghi thành quyết định 10 trong `design.md`.
- Prompt dựng sẵn cho AI agent (`docs/prompts.md`, README EN/VI, website 8 ngôn ngữ) thêm `header` vào danh sách lệnh ghi lên store không được tự chạy.
- 5 test mới cho `header` (tổng 38).
- Prompt dựng sẵn để dán vào AI coding agent (Claude Code, Codex, Antigravity, Cursor…): setup dự án từ đầu (cài fastlane/appship, `init --yes --agents`, chỉ cách lấy key, điền nội dung bằng skill, `doctor`), setup GitHub Actions, mỗi lần release, ký iOS khi không phải owner. Mọi prompt có luật an toàn: không ghi lên store khi chưa được yêu cầu, `--dry-run` trước, `--yes` chỉ sau khi người dùng duyệt dry run, không đụng file key, không tự commit/push. CLI không đổi.
- Tài liệu mới `docs/prompts.md` (bản gốc của prompt). README (EN, VI) có mục "Set up with an AI agent" kèm prompt setup; `getting-started.md`, `skills.md`, `development.md` trỏ tới prompt.
- Website: trang docs (8 ngôn ngữ) có mục `#ai-prompts` với 4 prompt và nút Copy; trang chủ (8 ngôn ngữ) có khối `#ai-setup` với prompt setup. Prompt giữ tiếng Anh ở mọi ngôn ngữ.

## 0.2.0 — 2026-10-01

- Skill mới, được `init` cài cùng `release-notes`:
  - `store-screenshots`: lên kế hoạch ảnh, chụp từ iOS Simulator (`simctl`) hoặc Android emulator (`adb`, demo mode), dịch tiêu đề cho từng locale, dàn ảnh bằng template HTML và render đúng kích thước bằng headless browser (iPhone 1320x2868, iPad 2064x2752 khi app chạy trên iPad, Play 1080x1920, feature graphic 1024x500, icon 512x512). Kích thước và luật đặt tên đối chiếu với `Deliver::AppScreenshot`, `Deliver::Loader` và `Supply` của fastlane 2.232.2.
  - `app-content`: điền `release/questionnaire.yml` (age rating, App Privacy, export compliance, content rights, reviewer, Data safety, content rating, target audience, ads, app access) từ dependency, `Info.plist`, `AndroidManifest.xml` và code; hỏi người dùng phần code không cho biết; giữ câu trả lời iOS và Android khớp nhau; chạy `doctor` và `checklist`.
- Skill dùng được với 3 AI agent: Claude Code (`.claude/skills/`), Codex và Antigravity (cùng đọc `.agents/skills/`). Nội dung skill trung lập, không nhắc riêng agent nào. appship không gọi AI và không cần key AI.
- `appship init --agents claude|codex|antigravity|all|none` (khi chạy tương tác thì hỏi bằng checkbox; mặc định Claude Code như trước).
- Lệnh `appship skills` (`list`, mặc định, trạng thái theo từng agent) và `appship skills add [name…] [--agent …] [--force] [--dir]`: cài skill cho dự án đã `init` trước khi có skill hoặc khi đổi agent; không có `--agent` thì cài vào các thư mục agent đã có (chưa có thì `.claude/skills/`); không ghi đè bản đã sửa trừ khi có `--force`. Thay cho hướng dẫn `cp -r` bằng tay.
- Tài liệu `docs/skills.md`: cách cài và chạy skill với Claude Code, Codex, Antigravity. `design.md` thêm quyết định "soạn nội dung bằng AI là skill, không phải tính năng của CLI".
- `doctor` kiểm tra thêm ảnh: Play `phoneScreenshots` tối đa 8 ảnh, mỗi cạnh 320–3840 px và cạnh dài ≤ 2 lần cạnh ngắn (ảnh chụp thô 1080x2400 giờ bị báo lỗi thay vì bị Play từ chối lúc push); cảnh báo PNG có kênh alpha (screenshot iOS, `phoneScreenshots`, `featureGraphic`) và thư mục iOS trộn file `*_framed` với file thường.
- Sửa tài liệu: category App Privacy "Khác" là `OTHER_DATA` (không phải `OTHER_DATA_TYPES`), theo `Spaceship::ConnectAPI::AppDataUsageCategory`.
- Tài liệu mới `docs/skills.md`; cập nhật `commands.md`, `configuration.md`, `getting-started.md`, `questionnaire.md`, `development.md`, README (EN, VI) và trang docs của website (8 ngôn ngữ). Trang chủ website (8 ngôn ngữ) có thêm mục tính năng "Your AI agent drafts the store content".

## 0.1.0 — 2026-10-01

Bản đầu tiên.

- CLI `appship` gồm các lệnh: `init`, `doctor`, `credentials`, `build`, `upload`, `metadata`, `submit`, `promote`, `status`, `first-release`, `checklist`.
- Fastfile dùng chung cho iOS (TestFlight, deliver, produce, App Privacy) và Android (supply).
- Key lấy theo thứ tự: biến môi trường → `release.yml` → profile trong `~/.appship`.
- `questionnaire.yml` cho các câu hỏi của store, cùng `CHECKLIST.md` cho các bước phải làm tay.
- Tên package: `appship-ai`. Lệnh: `appship`, kèm alias `appship-ai`.
- Trang giới thiệu tĩnh trong `website/` (HTML, CSS, JS thuần, có animation nhẹ), kèm trang hướng dẫn tích hợp `website/docs.html`. Chỉ hướng dẫn cài qua npm. Chạy tại https://appship.ketchsoft.com; cập nhật bằng `scripts/deploy-website.sh`, config nginx ở `deploy/nginx/`.
- License MIT, bản quyền Ketchsoft. `package.json` có thêm `author` (Ketchsoft), `repository`, `homepage`, `bugs`. README, website và tài liệu ghi "powered by Ketchsoft", không còn tên hay email cá nhân.
- `doctor` cảnh báo khi một số locale iOS có `release_notes.txt` còn locale khác thì trống. Tài liệu mới về release notes nhiều ngôn ngữ (iOS và Android), danh sách locale iOS hợp lệ, và các lỗi thường gặp (`configuration.md`, `troubleshooting.md`, README).
- `release.yml` có thêm `ios.locales` và `android.locales` (tuỳ chọn) để khai báo ngôn ngữ. `doctor`, `metadata`, `submit` và `upload` đối chiếu danh sách với các thư mục locale (thiếu thư mục = lỗi, thư mục thừa = cảnh báo). Tên locale iOS sai (ví dụ `zh-CN`) bị báo lỗi sớm, trước khi fastlane từ chối. `init` ghi sẵn dòng `locales` dạng comment vào template.
- Skill `release-notes` (`skills/release-notes/SKILL.md`) cho Claude Code: sinh release notes nhiều ngôn ngữ vào `release_notes.txt` (iOS) và `changelogs/default.txt` (Android) từ `git log`. `appship init` copy skill vào `.claude/skills/` của dự án (không ghi đè nếu đã có). Skill không đẩy gì lên store.
- README tiếng Anh; bản tiếng Việt chuyển sang `docs/README.vi.md`.
- Ký iOS khi không phải chủ tài khoản: khối `ios.signing` (`style`, `method`, `certificate`, `profiles`) trong `release.yml`, lệnh `appship signing import` (cài profile, import `.p12` vào keychain, hỗ trợ `--keychain` riêng cho CI) và `appship signing export-options`. `build_command` nhận `$APPSHIP_EXPORT_OPTIONS`, `$APPSHIP_IOS_BUNDLE_ID`, `$APPSHIP_IOS_TEAM_ID`. Mật khẩu `.p12` chỉ qua `APPSHIP_P12_PASSWORD`.
- `doctor` có mục **iOS · signing**: profile đúng loại App Store, còn hạn (cảnh báo dưới 30 ngày), đúng team và bundle id, certificate có trong keychain, `.ipa` đã build được ký bằng profile nào.
- `issuer_id` không còn bắt buộc, để dùng API key cá nhân của người không phải Account Holder/Admin (chưa thử với key thật).
- Gói ngôn ngữ gợi ý (Tây Ban Nha, Bồ Đào Nha Brazil, Đức, Pháp, Nhật, Hàn): `appship init --locales preset|es,ja` tạo sẵn thư mục metadata và ghi `locales` đúng mã của từng store (iOS `ja`/`es-MX`, Play `ja-JP`/`es-419`); `init` tương tác cho chọn ngôn ngữ; `doctor` gợi ý khi chỉ có một ngôn ngữ và cảnh báo mã locale Android không hợp lệ kèm mã đúng; mã Play đối chiếu với `Supply::Languages` của fastlane 2.232.2. Skill `release-notes` có thêm hướng dẫn từng ngôn ngữ (xưng hô, biến thể vùng, dấu câu Nhật/Pháp, đếm ký tự) và bảng mã iOS/Android. Chi tiết ở `docs/configuration.md`, mục "Gói ngôn ngữ gợi ý".
- Website có 8 ngôn ngữ (English ở gốc; `vi`, `ja`, `fr`, `es`, `pt` = pt-BR, `de`, `ko` là thư mục con). Menu chọn ngôn ngữ dạng dropdown hiện ngôn ngữ đang xem, kèm `hreflang`; sinh bằng `scripts/website-langs.mjs`.
- Sửa: khi `release.yml` có `credentials.profile`, giá trị mẫu của `init` (`TODO` hoặc đường dẫn `release/keys/...` chưa tồn tại) không còn che profile, nên làm theo hướng dẫn của `credentials add` (chỉ thêm dòng `profile:`) là chạy được. Thứ tự env > release.yml > profile giữ nguyên.
- Website có trang giấy phép mã nguồn mở `license.html` ở cả 8 ngôn ngữ: tóm tắt MIT bằng lời thường, toàn văn giấy phép (luôn tiếng Anh, khớp `LICENSE`), giấy phép của fastlane và các dependency npm (commander, @inquirer/prompts: MIT; picocolors, yaml: ISC), lưu ý nhãn hiệu Apple/Google. Link "License" ở footer mọi trang; trang có trong `sitemap.xml` và JSON-LD `WebPage`.
- SEO cho website: mỗi trang có `canonical`, `hreflang` tuyệt đối kèm `x-default`, `robots`, `theme-color`, Open Graph, Twitter Card (`summary_large_image`) và JSON-LD (`SoftwareApplication` / `TechArticle`); thêm `sitemap.xml` (kèm liên kết các ngôn ngữ), `robots.txt` và ảnh chia sẻ `og.png` 1200×630. Title trang chủ của cả 8 ngôn ngữ giờ có mô tả thay vì chỉ "appship". Tất cả do `scripts/website-langs.mjs` sinh.
- Repo công khai và liên kết với website: tên repo đổi thành `ketchstudio/appship-ai`; `package.json` có `repository` và `bugs` trỏ về repo, `homepage` trỏ về https://appship.ketchsoft.com; footer của 24 trang website có link GitHub; README (EN và VI) có link website và URL clone mới. Đã quét lịch sử git trước khi public, không có key hay token (chỉ có fixture `BEGIN PRIVATE KEY` giả trong test).
- Đã publish lên npm: `npm i -g appship-ai` và `npx appship-ai` chạy được; README (EN và VI) đưa lệnh npm lên đầu và bỏ ghi chú "chưa có trên npm"; tag git `v0.1.0`. Hướng dẫn publish (kèm xử lý 2FA bằng passkey và access token) ở `docs/development.md`.
- Tài liệu mới `docs/signing.md`: 5 trường hợp (owner, có file + key, có file không key, không có key, chỉ có key), CI, danh sách `doctor` kiểm tra. Cập nhật `credentials.md`, `configuration.md`, `commands.md`, `ci.md`, `troubleshooting.md`, `design.md`, `development.md`.
