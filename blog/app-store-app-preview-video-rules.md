---
title: "App Preview videos: length, size and how to upload them with fastlane"
description: "The rules Apple checks on App Preview videos, the exact resolutions for iPhone and iPad, and how to upload previews with fastlane 2.234 or appship."
date: 2026-11-12
tags: [App Preview, video, App Store, fastlane]
product: cli
---

An App Preview is the short video that autoplays, muted, at the top of your App Store page. It is also easy to get wrong: a video that breaks one rule is simply not uploaded, and some tools only print a warning.

## The rules

| Rule | Value |
|---|---|
| Format | `.mov`, `.m4v` or `.mp4`, H.264 is the safe choice |
| Length | 15 to 30 seconds |
| File size | 500 MB or less |
| Per device size and language | Up to 3 videos |
| iPhone 6.9″ (and 6.5″, 6.1″, 5.8″) | 886 × 1920 portrait, or 1920 × 886 |
| iPad 13″ | 1200 × 1600 portrait, or 1600 × 1200 |
| Poster frame | The frame shown before playback. fastlane uses 5 seconds in by default |

Add an audio track even if the video is silent: some encoders produce files without one, and a silent stereo AAC track avoids surprises.

## What to show

Apple's guideline is short: show the app itself. Captions, transitions and music you own are fine. People holding phones, other platforms, prices, "best" or ranking claims and real personal data are not.

Because the video starts muted, the first three seconds and the captions have to work without sound. A good structure is 3 to 5 shots of 4 to 7 seconds, best feature first, with one short caption each.

## Recording and editing

On the iOS Simulator you can record a clean capture with:

```sh
xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100
xcrun simctl io booted recordVideo --codec=h264 --force shot.mov
```

Stop the recording with Ctrl-C (not a hard kill, which leaves a broken file). Then fit the capture into 886 × 1920 with ffmpeg, add captions, join the shots and add a silent track:

```sh
ffmpeg -i shot.mov -vf "scale=886:1920:force_original_aspect_ratio=decrease,pad=886:1920:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p" \
  -c:v libx264 -crf 18 part.mp4
```

## Uploading with fastlane

Since **fastlane 2.234.0**, `deliver` uploads App Previews. Put the videos in one folder per language and include the device type in the file name, because that is how deliver knows which slot a video belongs to:

```
previews/
  en-US/01_IPHONE_67.mp4
  ja/01_IPHONE_67.mp4
  en-US/01_IPAD_PRO_3GEN_129.mp4
```

The relevant `deliver` options are `app_previews_path`, `overwrite_preview_videos` and `preview_frame_time_code` (default `00:00:05:00`). Note that a video that breaks the rules is skipped with only a warning, so check them yourself first.

## Uploading with appship

The free appship CLI wraps this for you. Put the videos in `release/ios/previews/<language>/` and run:

```sh
appship doctor --skip-artifacts   # length, size, resolution, file names, fastlane version
appship metadata                  # uploads the listing, screenshots and previews, after confirmation
appship metadata --no-previews    # the same, without videos
```

`doctor` reports every rule above as an error before anything is sent, including a fastlane that is too old. The `store-video` skill lets Claude Code or Codex plan the shots with you, record the Simulator, add translated captions and edit the final video to the right size.

If you prefer a desktop app, **AppShip Studio** has a Preview video tab: play and scrub your videos, add one you already have (it is named for the right device automatically), and see the problems in plain words.

## Google Play

Play does not take video files. It takes one YouTube link per language, shown over your feature graphic. The video must be public or unlisted, embeddable, without ads and not age restricted. A landscape 16:9 version reads best there. With appship, write the link in `release/android/metadata/<language>/video.txt`.

> Apple's [App preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications/) are the final word on sizes and lengths.
