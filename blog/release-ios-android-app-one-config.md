---
title: "Release a Flutter or React Native app to both stores from one config file"
description: "A practical walkthrough for shipping iOS and Android from the terminal or CI with appship and fastlane: one release.yml, store listing as files, checks before every upload."
date: 2026-11-12
tags: [fastlane, Flutter, React Native, CI, release]
product: cli
---

Shipping a mobile app is more than uploading a binary. There is the store listing in every language, screenshots, the age rating, privacy labels, export compliance, review contacts, test tracks and staged rollouts, across two consoles. fastlane can do most of it, but every project ends up with its own copy-pasted Fastfile.

[appship](https://github.com/ketchstudio/appship-ai) is a small, MIT-licensed CLI that wraps fastlane so each project only keeps a `release/` folder: config, listing text and questionnaire answers. There is no Fastfile in your repo.

## Install

You need Node.js 22+, fastlane and, for iOS, a Mac.

```sh
brew install fastlane
npm i -g appship-ai
```

## 1. Add your store keys once

appship uses an App Store Connect API key (`.p8`) and a Google Play service account JSON. Save them once per developer account under a profile name:

```sh
appship credentials add my-company
```

Keys stay in `~/.appship` or a gitignored `release/keys/`. For CI, use environment variables. `appship doctor` also warns you if a key ends up committed to git.

## 2. Set up the project

```sh
cd my-app
appship init
```

`init` detects the framework (Flutter, React Native, Cocos Creator or native), the bundle ID and package name, and writes `release/release.yml`, the store listing files and `release/questionnaire.yml`. Add languages with `--locales es,ja` or `--locales preset`.

## 3. Fill in the listing and answers

The listing is plain text files per language under `release/ios/metadata/` and `release/android/metadata/`. The questionnaire covers age rating, App Privacy, Data safety, ads and the reviewer contact. appship sends what the store APIs allow and writes a `CHECKLIST.md` with ready-to-copy answers for the rest.

If you use Claude Code or Codex, the `app-content` skill reads your code and libraries to fill in the questionnaire with a reason for each answer, and `store-screenshots` makes the store images.

## 4. Check everything

```sh
appship doctor
```

`doctor` catches what the stores would reject: character limits, placeholder text, image sizes, App Preview video rules, missing answers, malformed or missing keys.

## 5. Release

```sh
appship first-release     # the first time an app goes to the stores
appship upload --build    # build, then TestFlight / a Google Play track
appship metadata          # push listing, screenshots and previews
appship submit            # iOS: App Review · Android: promote to production
appship status            # where each store is at
```

Everything that writes to a store shows what will happen and asks for confirmation (`--yes` for CI, `--dry-run` to preview). Staged rollouts work as you would expect:

```sh
appship submit --android --from alpha --rollout 10%
appship promote --from production --to production --rollout 50%
```

## In CI

Because the whole release lives in `release/` and a few commands, CI is a short job: install fastlane and appship, provide the keys as environment variables, run `appship doctor` and `appship upload --build --yes`. See the [integration guide](/docs.html) for a complete GitHub Actions example.

## Prefer a window to a terminal?

**AppShip Studio** is a desktop app built on the same engine: six guided steps, a red dot for what is left, a screenshot maker, store keys that never leave your computer. It writes the same `release/` folder, so you can switch between Studio and the CLI at any time.
