---
name: store-video
description: Make App Store App Preview videos (and prepare the Google Play promo video link) for an app released with appship, at the exact sizes and lengths the stores accept, with translated captions per language. Use when the user asks to make, record, edit, caption, translate, resize or fix an app preview, preview video, promo video, store video or Play video.
---

# Store videos for appship

appship pushes App Preview videos from a plain folder. Your job is to fill that folder with correct videos. Never upload anything.

| Store | Where | What appship does |
|---|---|---|
| App Store | `release/ios/previews/<locale>/01_IPHONE_67.mp4` | `appship metadata` uploads them with fastlane deliver (fastlane 2.234.0 or newer) and **replaces** the App Previews already on App Store Connect for that language. `--no-previews` skips them. |
| Google Play | `release/android/metadata/<locale>/video.txt` | One YouTube URL. Play does not take video files. `appship metadata` sends the URL with the listing. |

The folder can be changed in `release/release.yml` (`ios.previews_path`, `ios.upload_previews: false` turns it off). Keep your sources in `release/video-src/` (raw recordings, caption images, the edit commands). The stores never read that folder; ask the user whether to commit it, since videos are large.

## App Preview rules (checked against fastlane 2.234.0)

deliver skips a video that breaks these with only a warning, so check them yourself. `appship doctor` checks them too.

| Rule | Value |
|---|---|
| File | `.mp4`, `.mov` or `.m4v`, at most 500 MB |
| Length | 15 to 30 seconds |
| File name | Must contain the device type. Files are ordered by name. |
| Per language and device type | At most 3 (only the first 3 by name are uploaded) |
| iPhone 6.9" `IPHONE_67` | 886 × 1920 portrait (or 1920 × 886 landscape) |
| iPad 13" `IPAD_PRO_3GEN_129` | 1200 × 1600 portrait (or 1600 × 1200 landscape) |
| Encoding (safe choice) | H.264, `yuv420p`, 30 fps, stereo AAC audio (add a silent track if there is no sound) |
| Poster frame | deliver uses the frame at 5 seconds (`00:00:05:00`). Make that moment look good. |

Other types exist (`IPHONE_65`, `IPHONE_61`, `IPHONE_58` also 886 × 1920; `IPHONE_55` 1080 × 1920; `IPAD_PRO_3GEN_11` 1200 × 1600), but one `IPHONE_67` video is enough for most apps. Make the iPad one only if the app runs on iPad (`TARGETED_DEVICE_FAMILY` in `ios/**/project.pbxproj` contains `2`) and the user wants it. Previews are optional; screenshots are not.

Content (App Store guideline 2.3.4): show only footage captured from the app itself. Captions, transitions, music and narration the user owns are fine. No people holding devices, no other platforms, no prices or "free", no rankings or "best" claims, no personal data. The video autoplays muted, so the first 3 seconds and the captions must make sense without sound.

## Steps

1. **Read the project.** `release/release.yml` (`app.primary_locale`, `ios:` / `android:`, `ios.previews_path`), the locale folders under `release/ios/metadata/` (iOS codes: `ja`, not `ja-JP`), iPad support (above), what is already in `release/ios/previews/` and `video.txt`. Check the tools: `ffmpeg -version`, `ffprobe -version` (install with `brew install ffmpeg` if missing), `fastlane --version` (2.234.0 or newer is needed to upload previews; tell the user if it is older).
2. **Agree on a storyboard with the user before recording.** Propose 3 to 5 shots, 4 to 7 seconds each, 15 to 30 seconds in total, best feature first. For each shot: the screen, what to tap, and one short caption in the primary language (2 to 6 words). Reuse the screenshot headlines in `release/screenshots-src/captions.yml` when they fit. Ask for the brand colors only if you cannot read them from the app.
3. **Record the raw footage** into `release/video-src/raw/<ios|android>/<locale>/01_<shot>.mov`.
   - **iOS Simulator**: boot a 6.9" iPhone (iPhone 16 Pro Max or newer), install and launch the app, clean the status bar (`xcrun simctl status_bar booted override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100`). Start `xcrun simctl io booted recordVideo --codec=h264 --force <file>.mov` in the background, ask the user to perform the shot, then stop it with `kill -INT <pid>` (a hard kill leaves a broken file). For another language, relaunch with `xcrun simctl launch booted <bundle_id> -AppleLanguages "(ja)" -AppleLocale ja_JP` and record again, so the app's own text matches the captions.
   - **Android emulator or device**: `adb shell screenrecord --time-limit 30 /sdcard/shot.mp4` while the user performs the shot, then `adb pull /sdcard/shot.mp4 <file>.mp4`. Use demo mode for a clean status bar (see the store-screenshots skill).
   - You usually cannot tap through the app yourself. Tell the user exactly what to do in each shot and wait until they say it is done.
   - Use realistic demo data. No real personal data, no debug banners, no keyboard autocomplete with real names.
4. **Write the captions for every language.** Translate naturally, keep product names, keep each caption short enough for two lines. Save them in `release/video-src/captions.yml` (`<locale>: { 01_<shot>: "…" }`).
5. **Make caption images.** One transparent PNG per shot and language, at the video size (886 × 1920 or 1200 × 1600): the caption at the top, bold, large, with a solid or gradient band behind it so it reads on any frame. Use an HTML template like the store-screenshots skill and render it with a transparent background, for example `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=886,1920 --screenshot=<out.png> "file://<abs>/caption.html?…"`. Use a font stack that covers every language (`-apple-system, "SF Pro Display", "Hiragino Sans", "Apple SD Gothic Neo", "Noto Sans CJK JP", "Noto Sans", sans-serif`). Save them in `release/video-src/captions/<locale>/`.
6. **Edit with ffmpeg.** For each shot: trim, fit the recording into the frame, put the caption on top. Then join the shots and add a silent stereo track (or the user's music). Example for one iPhone shot (keep `W`, `H` and the background color the same for every shot):

   ```sh
   W=886 H=1920 BG=0x5b4bf5
   ffmpeg -y -ss 0.5 -t 6 -i raw/ios/en-US/01_home.mov -i captions/en-US/01_home.png \
     -filter_complex "[0:v]scale=$W:$H:force_original_aspect_ratio=decrease,pad=$W:$H:(ow-iw)/2:(oh-ih)/2:color=$BG,fps=30,setsar=1[v];[v][1:v]overlay=0:0,format=yuv420p[out]" \
     -map "[out]" -an -c:v libx264 -preset slow -crf 18 parts/en-US/01.mp4
   ```

   To fit the screen under the caption instead of behind it, scale the recording to about 80% of the height and pad it toward the bottom. Join the parts and add audio:

   ```sh
   printf "file '%s'\n" "$PWD"/parts/en-US/*.mp4 > parts/en-US/list.txt   # absolute paths: concat reads them relative to the list file
   ffmpeg -y -f concat -safe 0 -i parts/en-US/list.txt -f lavfi -i anullsrc=r=48000:cl=stereo \
     -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -r 30 \
     -c:a aac -b:a 256k -shortest -movflags +faststart ../ios/previews/en-US/01_IPHONE_67.mp4
   ```

   For music the user owns, replace the `anullsrc` input with the music file and fade it out at the end (`-af afade=t=out:st=<end-1.5>:d=1.5`). Name the files `01_IPHONE_67.mp4`, `01_IPAD_PRO_3GEN_129.mp4`, and use `02_…`, `03_…` only if the user wants more than one video per device.
7. **Check every file.** `ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact <file>`: 15 to 30 seconds, the exact size, H.264 and AAC. Look at the frame at 5 seconds (`ffmpeg -ss 5 -i <file> -frames:v 1 poster.png`) and a frame from each shot, and show them to the user. Then run `appship doctor --skip-artifacts` and fix every App Preview problem it reports.
8. **Only write into language folders that already exist** under `release/ios/metadata/`. If `release/ios/previews/<locale>/` already has videos, show them and ask before replacing; remove the ones the user agrees to drop, because the folder is what gets uploaded.
9. **Google Play.** Play only takes a YouTube link. You cannot upload to YouTube; give the user the file to upload (a landscape 16:9 version, e.g. 1920 × 1080 with the same shots, reads best on the Play page), and tell them the video must be public or unlisted, embeddable, without ads, and not age-restricted. When they give you the URL, write it to `release/android/metadata/<locale>/video.txt` (one line, `https://www.youtube.com/watch?v=…`) for the languages they choose.
10. **Hand back to the user.** List the files per language and the source folder, with the poster frames. Do not run `appship metadata`, `submit` or `first-release`. Tell them that `appship metadata` replaces all App Previews on App Store Connect for each language that has videos in the folder, needs fastlane 2.234.0 or newer, and that `appship metadata --no-previews` skips the videos.
