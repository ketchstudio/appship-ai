---
title: "App Store and Google Play screenshot sizes: the exact pixels that pass"
description: "The screenshot, feature graphic and icon sizes Apple and Google accept, which ones you actually need, and the mistakes that get uploads rejected."
date: 2026-11-12
tags: [screenshots, App Store, Google Play, ASO]
image: /studio/feature-graphic.jpg
image_alt: "A Google Play feature graphic, 1024 × 500, with the app name TripMate"
product: studio
---

Store screenshots are the first thing people see on your store page, and the first thing that fails when you upload. Both stores check sizes and formats strictly, and the error messages rarely say which file is wrong. This is the short list of sizes that work, and the rules behind them.

## The sizes to make

| Store | Slot | Size (portrait) | Notes |
|---|---|---|---|
| App Store | iPhone 6.9″ | 1320 × 2868 | Scaled down by Apple for smaller iPhones |
| App Store | iPad 13″ | 2064 × 2752 | Also accepted: 2048 × 2732. Needed only if your app runs on iPad |
| Google Play | Phone | 1080 × 1920 | Any size from 320 to 3840 px works if the long side is at most twice the short side |
| Google Play | Feature graphic | 1024 × 500 | Exact size, required to publish |
| Google Play | App icon | 512 × 512 | 32-bit PNG, the only image here that may have transparency |

Landscape works too: turn the iPhone and iPad sizes around (2868 × 1320, for example).

## Apple: one set is enough

You do not need a screenshot for every iPhone. Upload the 6.9″ set and App Store Connect scales it down for the smaller iPhones. Add the 13″ iPad set only if your app runs on iPad; in Xcode that is when `TARGETED_DEVICE_FAMILY` includes `2`.

- PNG or JPEG, **no transparency**. An alpha channel is the most common reason a PNG is refused.
- Up to 10 screenshots per device size and language. Put your strongest screens first: the first ones are what people see in search results.
- Show your real app. Text and backgrounds around the screen are fine; screens of features you don't have are not.

## Google: flexible, with a few hard limits

Play is looser on sizes but has its own rules:

- JPEG or 24-bit PNG with **no alpha**, 320 to 3840 px per side, long side no more than twice the short side.
- At least 2 screenshots to publish, up to 8 per device type. Google recommends at least 4 at 1080 px or more so your app can appear in screenshot-based recommendations.
- The **feature graphic** (1024 × 500) is required. It also covers your promo video if you add one, so keep important text away from the center, where the play button sits.
- The **icon** is 512 × 512, 32-bit PNG, at most 1 MB, with no badges like "#1" or "Free".

## Make one design, export every size

The fastest way to stay inside the rules is to design each screenshot once (a short headline plus a real capture of your app) and render it at each size from the same source. That also makes translations simple: change the headline, keep the layout.

![An exported iPhone screenshot with a Japanese headline on a purple gradient](/studio/shot-ja.jpg)

Two tools that do exactly this:

- **AppShip Studio** has a screenshot maker: drop in raw captures, write a headline per screen and per language, pick a look, and it writes every size as PNG without transparency. No AI needed.
- **The free appship CLI** includes a `store-screenshots` skill for Claude Code or Codex that captures and frames screenshots for you, and `appship doctor` checks every image before you upload.

## Check before you upload

Whatever tool you use, check the files before the store does:

```sh
npm i -g appship-ai
appship doctor --skip-artifacts
```

`doctor` reports wrong sizes, transparency, missing languages and too many screenshots per slot, with the file name and what to change. Then `appship metadata` uploads the listing and screenshots together, after showing what will be replaced.

> Store rules change from time to time. Apple's [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) and Google's [preview assets guide](https://support.google.com/googleplay/android-developer/answer/9866151) are the final word.
