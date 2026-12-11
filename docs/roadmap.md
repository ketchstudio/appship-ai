# Trạng thái và lộ trình

Cập nhật lần cuối: 2026-12-11

## Trạng thái hiện tại (v1.0.0)

**Đã xong**

- [x] CLI gồm các lệnh: `init`, `doctor`, `credentials add/list/remove`, `build`, `upload`, `metadata push/pull`, `submit`, `promote`, `status`, `first-release`, `checklist`
- [x] Fastfile dùng chung: 6 lane iOS (`create_app`, `privacy`, `upload`, `metadata`, `submit`, `status`) và 4 lane Android (`upload`, `metadata`, `promote`, `status`)
- [x] Quản lý key: biến môi trường, `release.yml`, profile
- [x] Chuyển `questionnaire.yml` thành age rating, App Privacy JSON, thông tin cho reviewer, submission info, và checklist cho Android
- [x] Tự nhận diện Flutter, React Native, Cocos, native
- [x] Kiểm tra bảo mật: gitignore, phát hiện key bị commit
- [x] `doctor` cảnh báo release notes iOS thiếu ở một số locale; tài liệu release notes nhiều ngôn ngữ
- [x] `ios.locales` / `android.locales` trong `release.yml`, kiểm tra tên locale iOS
- [x] Skill `release-notes` (Claude Code) sinh release notes đa ngôn ngữ, cài bởi `init`
- [x] Gói ngôn ngữ gợi ý (es, pt-BR, de, fr, ja, ko): `init --locales`, mã riêng cho iOS và Play, `doctor` cảnh báo mã Android sai, skill `release-notes` có hướng dẫn từng ngôn ngữ
- [x] Ký iOS khi không phải chủ tài khoản: `ios.signing`, `appship signing import|export-options`, `$APPSHIP_EXPORT_OPTIONS` cho `build_command`, `doctor` kiểm tra profile/certificate/`.ipa`; `issuer_id` tuỳ chọn cho API key cá nhân; hướng dẫn cho 5 trường hợp ở `docs/signing.md`
- [x] Skill `store-screenshots` (chụp từ Simulator/emulator, tiêu đề theo ngôn ngữ, render đúng kích thước iPhone 6.9", iPad 13", Play 1080x1920, icon và feature graphic) và skill `app-content` (điền `questionnaire.yml` từ dependency, quyền và code, giữ hai store khớp nhau). Lệnh `appship skills list|add [--agent] [--force]` để cài/cập nhật skill cho dự án đã `init` từ trước. Chi tiết: `docs/skills.md`
- [x] Skill dùng được với Claude Code (`.claude/skills/`), Codex và Antigravity (`.agents/skills/`): `init --agents` (hỏi khi chạy tương tác), `skills add --agent`, `skills list` theo từng agent; hướng dẫn cài và chạy từng agent trong `docs/skills.md`
- [x] `doctor` kiểm tra thêm ảnh: Play tối đa 8 ảnh, tỉ lệ ≤ 2:1 và cạnh 320–3840 px (lỗi); PNG có alpha ở screenshot iOS, `phoneScreenshots`, `featureGraphic` (cảnh báo); thư mục iOS trộn file `*_framed` với file thường (cảnh báo)
- [x] `appship header` (iOS): upload ảnh Product Page Header lên App Asset Library và gắn vào phiên bản đang sửa, gọi thẳng App Store Connect API vì fastlane chưa hỗ trợ (quyết định 10 trong `design.md`)
- [x] Prompt dựng sẵn cho AI agent (`docs/prompts.md`, README, website 8 ngôn ngữ): setup dự án, CI, mỗi lần release, ký iOS
- [x] Video App Preview: `release/ios/previews/<locale>/NN_<LOẠI_MÁY>.mp4` được `metadata`/`first-release` đẩy qua deliver (fastlane 2.234.0+, `--no-previews`, `ios.upload_previews`); `doctor` kiểm tra tên file, độ dài 15–30 giây, kích thước, dung lượng, số video và phiên bản fastlane (`src/video.js`). Skill `store-video` quay, dịch tiêu đề và dựng bằng ffmpeg. Chưa chạy upload thật lên App Store Connect
- [x] `APPSHIP_JSON=1`: output NDJSON cho GUI/CI/AI agent (`docs/development.md`, mục "Output JSON")
- [x] `appship licenses`: quét giấy phép mã nguồn mở (Flutter, npm/yarn/pnpm, CocoaPods, Swift Package Manager, Gradle trực tiếp) chỉ từ file trên máy, phân mức permissive / conditions / copyleft / unknown, ghi trang "Open source licenses" HTML + Markdown; `doctor` cảnh báo copyleft và khi chưa có trang (`src/licenses.js`)
- [x] 49 test (`npm test`): unit (kể cả đọc `.mobileprovision` giả và certificate tạo bằng openssl) và luồng CLI end-to-end ở chế độ dry-run
- [x] Tài liệu tiếng Việt và mẫu GitHub Actions
- [x] License MIT; `package.json` có `author`, `repository`, `homepage`, `bugs`
- [x] README tiếng Anh cho npm/GitHub (bản tiếng Việt ở `docs/README.vi.md`)

**Chưa kiểm chứng.** Mới test bằng key giả và dry-run, **chưa chạy thật với store**:

- [ ] `status` với key thật. Nên thử đầu tiên vì lệnh này chỉ đọc.
- [ ] `metadata pull` và `metadata push`
- [ ] `upload`: TestFlight và Google Play internal track
- [ ] `first-release --create-app` (Apple ID, 2FA)
- [ ] Upload App Privacy JSON
- [ ] `submit` iOS và promote Android
- [ ] Ký iOS bằng file trên máy thật: `signing import` với `.p12` và profile thật (mới thử bằng file giả và `--dry-run`, chưa import vào keychain thật), build bằng `--export-options-plist` / gym `--export_options`, và cấu hình archive thủ công trong Xcode
- [ ] API key cá nhân (không Issuer ID) với `deliver`/`pilot` thật, cùng các role Developer / App Manager
- [ ] `signing import --keychain` trên runner CI macOS
- [ ] Skill `release-notes` chạy thật trong Claude Code (mới kiểm tra file được copy đúng chỗ, chưa thử sinh nội dung)
- [ ] Cả 3 skill chạy thật trong Codex và Antigravity: skill có được nhận từ `.agents/skills/` không, gọi `$tên-skill` trong Codex, sandbox của Codex có chặn `xcrun simctl`/`adb`/`npx playwright` không. Đường dẫn và cách gọi lấy từ tài liệu ngày 2026-10-01, chưa thử
- [ ] Skill `store-screenshots` chạy thật: chụp bằng `simctl`/`adb` trên Word Bank, render bằng Playwright và Chrome headless (kiểm tra `--window-size` của Chrome cho ra đúng kích thước), ảnh được App Store Connect và Play chấp nhận khi `metadata` push
- [ ] Skill `app-content` chạy thật trên Word Bank; bảng ánh xạ SDK → loại dữ liệu (Firebase, AdMob…) cần đối chiếu lại với tài liệu hiện hành của từng SDK; tên loại dữ liệu và mục đích của Play Data safety lấy theo Play Console, chưa có nguồn từ fastlane để đối chiếu
- [ ] Cảnh báo alpha cho screenshot iOS: Apple ghi "no transparency" trong spec, nhưng chưa thử xem App Store Connect có từ chối PNG RGBA không
- [ ] Gói ngôn ngữ gợi ý với store thật: push metadata `es-419`, `ja-JP`, `ko-KR` lên Play và `es-MX`, `ja`, `ko` lên App Store Connect; chất lượng bản dịch của skill `release-notes` do người bản ngữ kiểm tra
- [ ] Prompt dựng sẵn chạy thật trong Claude Code, Codex, Antigravity và Cursor: agent có làm đúng thứ tự, có dừng trước lệnh ghi lên store, có tránh đụng file key, `init --yes --agents <agent>` có nhận đúng agent không; agent có chạy được lệnh cài global (`brew`, `npm i -g`) trong sandbox không. Bản dịch phần chữ quanh prompt trên website chưa có người bản ngữ rà soát
- [ ] `appship header` với store thật: tên endpoint và trường của Asset Library (`appAssetLibraryImages`, `appAssetLibraryPlacements`, `placementType`, `placementGroup`, các trạng thái xử lý ảnh) mới được test bằng API giả, chưa gọi App Store Connect thật; API key cá nhân (không Issuer ID) có quyền với Asset Library không; Apple có từ chối JPEG baseline/progressive nào không
- [ ] `appship licenses` trên dự án React Native thật (yarn, pnpm), dự án Swift Package Manager thật, và Gradle có BOM; Gradle chưa có thư viện bắc cầu (cần chạy Gradle, chưa làm). Bảng nhận diện tên giấy phép cần đối chiếu thêm với POM thực tế
- [ ] Đường dẫn artifact mặc định cho Cocos và React Native
- [ ] Danh sách category App Privacy trong `docs/questionnaire.md` có còn khớp tên hiện hành của Apple không

## Giai đoạn tiếp theo

### Giai đoạn 1: Chạy thật trên 1–2 dự án

- Dùng Word Bank làm dự án thử: `init`, `doctor`, `status`, `metadata pull`, `upload` lên internal/TestFlight.
- Ghi mọi chỗ vướng vào `docs/troubleshooting.md`.
- Sửa lane nếu option của fastlane không hoạt động như mong đợi.

### Giai đoạn 2: Hoàn thiện first release

- Kiểm tra app đã tồn tại trên store chưa trước khi chạy `create_app`.
- Tự sinh Data Safety CSV cho Google Play. Play có API nhận CSV cho phần này; cần nghiên cứu thêm.
- Tự tăng version code / build number (tuỳ chọn).

### Giai đoạn 3: Vận hành

- `appship reviews`: đọc và trả lời review của user (cả hai store đều có API). Có thể dùng AI soạn nháp câu trả lời.
- Gửi thông báo Slack/Telegram khi upload, submit, hoặc khi trạng thái review thay đổi.
- `status --watch`: theo dõi đến khi app được duyệt.

### Giai đoạn 4: Phát hành tool

- [x] Đã publish `appship-ai@0.3.0` lên npm (2026-10-16, tag `latest`, tag git `v0.3.0`): lệnh `appship header`; website đã deploy `v0.3.0`.
- [x] Đã publish `appship-ai@0.2.0` lên npm (2026-10-01, tag `latest`, tag git `v0.2.0`): skill `store-screenshots`, `app-content`, lệnh `appship skills`, hỗ trợ Codex/Antigravity; website đã deploy `v0.2.0`.
- [x] Đã publish `appship-ai@0.1.0` lên npm (2026-10-01, tài khoản `jackty`) và gắn tag `v0.1.0`; các bước và lưu ý về 2FA/token ở `docs/development.md`. Publish diễn ra trước khi chạy thật với store, nên gói còn ở trạng thái thử nghiệm; cân nhắc `npm deprecate` hoặc dist-tag `beta` nếu phát hiện lỗi lớn khi chạy thật.
- [x] Đã publish `appship-ai@1.0.0` lên npm (2026-12-11, tag `latest`, tag git `v1.0.0`, qua `npm stage`): tên hiển thị AppShip CLI, metadata trỏ `cli.bestaso.app` và `W-Geeks/appship-ai`, README giới thiệu AppShip Studio. Website đã deploy cùng ngày (2026-12-11).
- [ ] Chuyển tài khoản/org npm sang tên W Lab (hiện đứng tên cá nhân `jackty`), thu hồi các access token đã dùng để publish (token publish `0.2.0` đã revoke; token publish `0.3.0` cũng bị dán vào chat, phải revoke).
- Dịch các tài liệu chính (`getting-started`, `credentials`) sang tiếng Anh nếu có người dùng nước ngoài.
- Homebrew tap (tuỳ chọn).
- [x] Trang chủ (8 ngôn ngữ): mục video giới thiệu 30 giây (YouTube `2xf084XyVv0`, chỉ tải player khi bấm) ngay dưới hero, và hai thẻ feature riêng cho skill `store-screenshots` và `app-content`. Link video trong README EN/VI. Bản dịch phần chữ mới chưa có người bản ngữ rà soát.
- [x] Ủng hộ qua Ko-fi (`ko-fi.com/jackty101`): nút có viền nhấp nháy cạnh badge lượt tải, nút nổi ở góc phải dưới mọi trang, link ở footer 24 trang và cuối trang chủ 8 ngôn ngữ, mục Support trong README EN/VI, `.github/FUNDING.yml`, `funding` trong `package.json` (hiện trong `npm fund` từ lần publish sau). Câu kêu gọi ủng hộ ở các bản dịch chưa có người bản ngữ rà soát.
- [x] Website: badge tổng lượt tải npm của `appship-ai` ở góc trên mọi trang, tự cập nhật mỗi phút (`docs/development.md`, mục Badge lượt tải npm). Đã deploy 2026-10-25.
- [x] Website 8 ngôn ngữ (en, vi, ja, fr, es, pt-BR, de, ko) với menu dropdown chọn ngôn ngữ; cách thêm ngôn ngữ ở `docs/development.md`. Bản dịch do máy dịch, chưa có người bản ngữ rà soát.
- [x] Trang giấy phép mã nguồn mở `license.html` (8 ngôn ngữ): tóm tắt MIT, toàn văn, giấy phép của fastlane và 4 dependency npm (đối chiếu `node_modules` và fastlane 2.232.2), nhãn hiệu Apple/Google. Link ở footer. Bản dịch chưa có người bản ngữ rà soát, và phần tóm tắt "In plain words" chưa qua luật sư.
- [x] Blog tiếng Anh `/blog/` có RSS, sinh từ Markdown trong `blog/` (`docs/development.md`, mục Blog). Chưa deploy. Chưa làm: bản dịch bài viết, ảnh OG riêng từng bài, đăng ký feed/sitemap với Google Search Console.
- [x] SEO cho website: `canonical`, `hreflang` tuyệt đối, Open Graph, Twitter Card, JSON-LD, `robots`, `sitemap.xml`, `robots.txt`, ảnh `og.png`; title trang chủ có mô tả thay vì chỉ "appship". Chưa làm: đăng ký sitemap trong Google Search Console / Bing Webmaster, kiểm tra bằng công cụ Rich Results sau khi deploy.
- [x] Trang giới thiệu tĩnh trong `website/` (tiếng Anh), gồm trang chủ và hướng dẫn tích hợp (`docs.html`). Đã deploy tại https://cli.bestaso.app (cách cập nhật: `docs/development.md`). Khi sửa `docs/getting-started.md`, `credentials.md` hoặc `ci.md`, nhớ sửa cả `website/docs.html`.
- [ ] Repo công khai và liên kết với website: code và tài liệu đã sửa (URL `W-Geeks/appship-ai`, `homepage` = website, footer có link GitHub, README có link website). Đã xong (kiểm tra 2026-10-01): repo `W-Geeks/appship-ai` đã Public, `git remote` trỏ đúng, website đã deploy. **Còn lại:** kiểm tra ô Website trong Settings của repo. Repo đã chuyển về org `W-Geeks` (2026-12); remote `origin` trỏ `https://github.com/W-Geeks/appship-ai`. Lịch sử git đã quét, không có key.
- Site tài liệu (VitePress) nếu có người dùng bên ngoài.
- Sinh tự động phần tham chiếu lệnh và config từ code.
- Ký iOS: tích hợp `fastlane match` (hiện chỉ hướng dẫn chạy trước `build_command`); tự sinh CSR cho người không phải owner.

## Câu hỏi còn mở

- Tool sẽ chạy chủ yếu ở máy local hay trên CI?
- Tool dùng cho dự án của riêng bạn hay cho nhiều khách hàng / nhiều tài khoản developer?
- Lệnh gõ hằng ngày nên giữ là `appship` hay đổi thành `appship-ai`?
