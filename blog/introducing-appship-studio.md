---
title: "Introducing AppShip Studio: release iOS and Android apps without the terminal"
description: "AppShip Studio is a desktop app that guides you from your project to the App Store and Google Play in six steps, built on the open-source appship CLI."
date: 2026-11-12
tags: [AppShip Studio, announcement, no-code]
image: /studio/app-publish.jpg
image_alt: "AppShip Studio on the Publish step, with the six steps in the sidebar"
product: studio
---

appship started as a command-line tool: one config file, the store listing as plain files, and fastlane doing the uploads. It works well if you live in the terminal. Many people who build apps don't, and the hardest part of a release for them is not the build. It is the store forms.

AppShip Studio is a desktop app for them. It is in early access for macOS.

## Six steps, a red dot until each is done

Open your app's folder. Studio finds the bundle ID and package name and walks you through:

1. **App details**: name, bundle ID and package name, read from your project.
2. **Store accounts**: connect App Store Connect and Google Play once.
3. **Store listing**: description, keywords and links for every language, with live character counts.
4. **Screenshots**: make store-ready images, or add your own.
5. **Store questions**: age rating, App Privacy, Data safety and the reviewer contact, as plain questions.
6. **Publish**: send a test version, update the store page, submit for review, check the status.

A **Check my app** button runs the same checks as `appship doctor` and puts each problem, in plain words, on the step where you fix it.

## Your store keys stay on your computer

To upload for you, the stores need a key from your account. Studio never sends it to our servers. You choose, per store, between **Ask each time** (nothing secret is stored; Studio asks for the file when needed and forgets it after 15 minutes) and **Saved on this computer** (encrypted with the macOS Keychain).

## Works without AI, faster with an agent

Every step works by hand. A few jobs are quicker with an AI agent, and those buttons carry an **Agent** label:

- Answer the store questions from your code.
- Write "What's new" in every language from your git history.
- Write and translate screenshot headlines, or capture screens from the Simulator.
- Plan, record and edit an App Preview video.

Studio uses Claude Code or Codex if you have them, or your own API key from Anthropic, OpenAI, Google Gemini or OpenRouter. You pay the provider directly.

## Screenshots and preview videos

The screenshot maker turns plain captures into store images at the exact sizes each store accepts, with a headline per screen and per language, and no transparency. The Preview video tab checks App Preview videos against Apple's rules before you publish (see [the rules](/blog/app-store-app-preview-video-rules/)).

## The CLI stays free

Everything Studio sends to the stores goes through [appship-ai](https://github.com/W-Geeks/appship-ai), which stays MIT-licensed. No CLI feature will be locked behind Studio, and both write the same `release/` folder.

[See AppShip Studio](https://bestaso.app/) for the full feature list and plans.
