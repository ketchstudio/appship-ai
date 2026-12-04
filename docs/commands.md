# Các lệnh

Tuỳ chọn chung:

| Tuỳ chọn | Tác dụng |
|---|---|
| `--ios` / `--android` | Chỉ chạy cho một platform. Mặc định chạy mọi platform có trong `release.yml` |
| `-y, --yes` | Bỏ qua câu hỏi xác nhận. **Bắt buộc trên CI** với các lệnh ghi lên store |
| `--dry-run` | In lane fastlane và dữ liệu sẽ gửi (mật khẩu bị che), không gọi store |

Lệnh có thể chạy ở bất kỳ thư mục con nào của dự án. Tool tự tìm `release/release.yml` ở các thư mục cha.

Chi tiết từng lệnh: `appship <lệnh> --help`.

## `appship init`

Tạo `release/` trong dự án hiện tại.

```bash
appship init                                   # hỏi từng bước
appship init --yes --name "Word Bank"          # dùng giá trị tự nhận diện
appship init --yes --platforms android --package-name com.x.y --framework none
appship init --yes --locales preset            # thêm es, pt-BR, de, fr, ja, ko (xem configuration.md)
appship init --yes --locales es,ja             # chỉ một số ngôn ngữ
appship init --force                           # tạo lại release.yml và questionnaire.yml (giữ metadata)
appship init --yes --agents codex,antigravity  # cài skill cho Codex/Antigravity thay vì Claude Code (all | none)
```

## `appship doctor`

Kiểm tra mọi thứ mà không gọi store:

- Node và fastlane
- Config hợp lệ
- Key có tồn tại và đúng định dạng không, lấy từ nguồn nào
- Key có bị git track không
- Artifact có tồn tại và đã cũ chưa
- Signing iOS (khi có `ios.signing` hoặc `.ipa`): profile còn hạn, đúng loại App Store, đúng bundle id và team, certificate có trong keychain, `.ipa` được ký bằng profile nào (xem [signing.md](signing.md))
- Metadata: giới hạn ký tự, URL, `TODO`, kích thước ảnh, tên locale (iOS sai = lỗi, mã Android không có trong danh sách của Play = cảnh báo kèm gợi ý, ví dụ `ja` → `ja-JP`)
- Questionnaire đã đủ chưa
- Giấy phép mã nguồn mở: package copyleft, đã có trang "Open source licenses" chưa (xem `appship licenses`; tắt bằng `--skip-licenses`)

Thoát với mã 1 nếu có lỗi, nên dùng được làm bước đầu tiên trong CI.

```bash
appship doctor --skip-artifacts --skip-screenshots
```

`doctor` cũng kiểm tra ảnh: Play cần 2–8 ảnh `phoneScreenshots`, mỗi ảnh cạnh dài không quá 2 lần cạnh ngắn (lỗi); PNG có kênh alpha ở screenshot iOS, `phoneScreenshots` và `featureGraphic` (cảnh báo); thư mục iOS trộn file `*_framed` với file thường (cảnh báo, vì deliver chỉ upload file framed).

## `appship skills`

Cài và cập nhật các skill đi kèm (`release-notes`, `store-screenshots`, `store-video`, `app-content`) cho AI agent: `.claude/skills/` (Claude Code) hoặc `.agents/skills/` (Codex, Antigravity). Chi tiết và cách chạy với từng agent: [skills.md](skills.md).

```bash
appship skills                       # = skills list: theo từng agent, skill nào đã có, khác bản đi kèm, hay còn thiếu
appship skills add                   # cài skill còn thiếu vào thư mục agent đã có (chưa có: .claude/skills/), giữ skill đã có
appship skills add app-content       # chỉ một skill
appship skills add --force           # ghi đè bằng bản của appship đang cài (mất phần đã sửa)
appship skills add --agent codex     # cài cho Codex/Antigravity (.agents/skills/); claude | codex | antigravity | all
```

Lệnh chỉ ghi vào `.claude/skills/` hoặc `.agents/skills/` trên máy, không gọi store và không gọi AI.

## `appship credentials`

```bash
appship credentials add <profile> [--asc-key f.p8 --asc-key-id ID --asc-issuer-id UUID
                         --apple-id email --play-json f.json]   # bỏ --asc-issuer-id nếu là key cá nhân
appship credentials list
appship credentials remove <profile> [--yes]
```

## `appship signing` (iOS)

Dành cho người không phải chủ tài khoản, ký bằng file owner đưa. Cần khối `ios.signing` trong `release.yml`, xem [signing.md](signing.md).

```bash
appship signing import                      # cài profile + import .p12 vào keychain (hỏi xác nhận, hỏi mật khẩu .p12)
appship signing import --dry-run            # chỉ in việc sẽ làm
appship signing import --yes --keychain "$RUNNER_TEMP/appship.keychain-db"   # CI: keychain riêng
appship signing export-options              # chỉ ghi release/.appship/ExportOptions.plist
```

Biến môi trường: `APPSHIP_P12_PASSWORD` (mật khẩu `.p12`), `APPSHIP_KEYCHAIN_PASSWORD` (bắt buộc khi dùng `--keychain`). `signing import` ghi lên keychain của máy nên hỏi xác nhận, hoặc cần `--yes`.

## `appship build`

Chạy `build_command` của từng platform. Khi có `ios.signing`, lệnh build iOS nhận thêm `$APPSHIP_EXPORT_OPTIONS`, `$APPSHIP_IOS_BUNDLE_ID` và `$APPSHIP_IOS_TEAM_ID`.

## `appship upload`

- iOS: upload `.ipa` lên **TestFlight**.
- Android: upload `.aab` lên track.

```bash
appship upload                          # mọi platform, artifact mới nhất
appship upload --build                  # build trước
appship upload --android --track alpha
appship upload --android --track production --rollout 20%   # hỏi xác nhận
appship upload --ios --groups "QA,Beta" --changelog "Test the new quiz"
appship upload --ios --artifact ~/Desktop/App.ipa
```

## `appship metadata [push|pull]`

```bash
appship metadata                  # push: text + screenshots (hỏi xác nhận vì ghi đè listing trên store)
appship metadata --no-screenshots
appship metadata --no-previews     # không đẩy video App Preview (release/ios/previews)
appship metadata pull             # tải listing hiện tại về release/ (dùng cho app đã có)
```

Nếu validate lỗi thì lệnh push dừng lại. Dùng `--force` để bỏ qua.

Push đẩy mọi thư mục locale trong `release/*/metadata/`, gồm cả release notes của từng ngôn ngữ. iOS: nếu `release/ios/previews/` có video thì đẩy luôn video App Preview (cần fastlane 2.234.0+) và thay các video đang có trên App Store Connect của locale đó; xem "App Preview" trong [configuration.md](configuration.md). Cách thêm ngôn ngữ mới: xem "Release notes nhiều ngôn ngữ" trong [configuration.md](configuration.md).

## `appship header` (iOS)

```bash
appship header --file release/ios/header/en-US.png --app-version 1.2 --locale en-US --dry-run
appship header --file release/ios/header/en-US.png --app-version 1.2 --locale en-US --yes
```

Lệnh này upload ảnh lên Asset Library của Apple và đặt ảnh vào **Product Page Header** của phiên bản iOS có thể chỉnh sửa. `--locale` mặc định lấy từ `app.primary_locale`; `--app-version` có thể lấy từ `ios.version` trong `release.yml`. Ảnh phải là PNG/JPEG 3840×1646 hoặc PNG 5244×2950, không có alpha. Nếu đã có header ở locale đó, lệnh thay placement cũ. Sau đó submit phiên bản để Apple duyệt. Lệnh này dùng App Store Connect API; `appship metadata` qua Fastlane không upload header. Video header và cập nhật header của phiên bản đã phát hành chưa được hỗ trợ.

## `appship submit`

- **iOS:** đẩy metadata, chọn build (mới nhất hoặc `--build-number`), trả lời export compliance và content rights, rồi gửi **App Review**.
- **Android:** promote release từ `android.track` (hoặc `--from`) lên **production**. Google vẫn review trước khi app lên store.

```bash
appship submit
appship submit --ios --app-version 1.3.0 --build-number 57
appship submit --android --from alpha --rollout 10%
```

## `appship promote` (Android)

```bash
appship promote --from internal --to alpha
appship promote --from production --to production --rollout 50%    # tăng rollout
```

## `appship status`

- iOS: version đang live, đang review, chờ phát hành, đang editable, và build TestFlight mới nhất.
- Android: version code và release name trên từng track.

## `appship first-release`

```bash
appship first-release --create-app
```

1. iOS:
   - Tạo app. Chỉ chạy khi có `--create-app`, cần `apple_id`, có thể hỏi 2FA.
   - Đẩy metadata.
   - Upload App Privacy nếu có `apple_id`.
2. Android: in hướng dẫn các bước bắt buộc làm tay.
3. Ghi `release/CHECKLIST.md`.

## `appship licenses`

Liệt kê các thư viện mã nguồn mở mà app mang theo, giấy phép của từng cái, và tạo trang "Open source licenses" để hiện cho người dùng. Chỉ đọc file trong dự án và cache trên máy, không gọi mạng, không gửi code đi đâu.

```bash
appship licenses                 # xem danh sách và cảnh báo
appship licenses --write         # ghi release/licenses/open-source-licenses.html và .md
appship licenses --out docs/legal --dir path/to/app
```

| Loại dự án | Đọc gì |
|---|---|
| Flutter | `pubspec.lock`, đi theo `dependencies` của `pubspec.yaml` qua pub cache (`~/.pub-cache`, hoặc `PUB_CACHE`); bỏ `dev_dependencies` và package `path:` nằm trong dự án |
| npm / yarn / pnpm | `node_modules`, đi theo `dependencies` của `package.json` (bỏ `devDependencies`); thiếu `node_modules` thì chỉ lấy tên giấy phép từ `package-lock.json` |
| CocoaPods | `Podfile.lock`, `Pods/<tên>/LICENSE`, và `Pods-<target>-acknowledgements.plist` khi pod không có file LICENSE; bỏ pod lấy từ đường dẫn local (plugin Flutter, module React Native) |
| Swift Package Manager | `Package.resolved` trong `.xcodeproj`/`.xcworkspace`, file LICENSE trong checkout của Xcode (`~/Library/Developer/Xcode/DerivedData/*/SourcePackages/checkouts`) |
| Gradle | thư viện viết trong `build.gradle(.kts)` và `gradle/libs.versions.toml`, chỉ thư viện trực tiếp; tên giấy phép lấy từ file POM trong `~/.gradle/caches/modules-2` (đi lên POM cha tối đa 3 tầng) |

Mức cảnh báo:

- **permissive** (MIT, Apache, BSD, ISC…): chỉ cần giữ thông báo bản quyền.
- **conditions** (LGPL, MPL, EPL…): có điều kiện, ví dụ giữ thư viện thay được, chia sẻ phần sửa trong file của thư viện.
- **copyleft** (GPL, AGPL…): có thể buộc công bố mã nguồn app, thường xung đột với điều khoản App Store.
- **unknown**: không tìm thấy giấy phép, cần xem tay.

Biểu thức SPDX: `A OR B` lấy lựa chọn dễ nhất, `A AND B` lấy cái chặt nhất. Đây là gợi ý ban đầu, không phải tư vấn pháp lý.

Cuối output là gợi ý cách hiện trang trong app theo loại dự án (Flutter `showLicensePage`, plugin oss-licenses của Google cho Android, `acknowledgements.plist` cho Settings.bundle, WebView, hoặc đặt trên website cạnh trang privacy). Ở chế độ `APPSHIP_JSON=1`, lệnh in thêm một dòng `{"type":"result","command":"licenses","data":{…}}` (không kèm toàn văn giấy phép).

`doctor` cũng chạy phần quét này (tắt bằng `--skip-licenses`): cảnh báo package copyleft, cảnh báo khi chưa có trang `release/licenses/open-source-licenses.html` hoặc trang cũ hơn file lock.

## `appship checklist`

Tạo lại `release/CHECKLIST.md` từ `questionnaire.yml`. Nên commit file này để cả team cùng xem.
