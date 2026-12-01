# Advent Marathon — downloadable source

This is the complete offline Expo app, including the renamed Advent Marathon
screens and per-day recommended/logged distances. This download is source code,
not an APK. No Android binary has been compiled or signed.

## Requirements

- Node.js 24 LTS.
- pnpm 10.26.1 (the packageManager field pins the version).
- For testing on your Android phone: a compatible Expo Go installation.
- For native compilation: the Android development prerequisites described in
  Expo's Android documentation (Android Studio, Android SDK and the supported JDK).

## Run locally

Extract the ZIP, open a terminal inside the advent-marathon-source folder, then:

```sh
pnpm install --frozen-lockfile
pnpm start
```

Your computer and Android phone should be on the same Wi-Fi network. Scan the
terminal QR code from Expo Go. Allow local-network/firewall access if requested.
The app uses Expo SDK 58; use an Expo Go version compatible with that SDK.

No Replit account, GitHub connection, database, environment variables or API keys
are needed for this local development command. The retained "dev" script is the
original Replit-managed command; use "pnpm start", not "pnpm dev", on your computer.
Dependencies must be downloaded initially. After that, challenge data and all
challenge features are local. Expo Go still uses the development server; a
standalone release bundles the application for independent offline use.

## Check the source

```sh
pnpm typecheck
pnpm test
```

The calculation tests cover rest dates, retrospective edits, deletion, target
completion, date-range changes, decimal arithmetic and saved-state validation.

## Android APK

The included eas.json has a "preview" profile configured for an internal,
standalone APK, not an AAB and not a development client.

Follow the current official Android build and signing documentation for your
chosen local or hosted build route:

- https://docs.expo.dev/guides/local-app-development/
- https://docs.expo.dev/build-reference/apk/
- https://docs.expo.dev/build-reference/local-builds/

This standalone export has its package.json at the root, so it is not necessary
to use the original workspace's artifacts/december-marathon base directory.
If connecting it to an existing Expo project, use that project's actual identity
and project ID rather than inventing one. The application currently retains its
original Expo slug, "december-marathon"; the visible name is "Advent Marathon".

Keep Android package "com.decembermarathon.app" and the same signing key for
future updates. Do not share signing keys or put them in source control.
Install updates without uninstalling or clearing storage to preserve saved runs.
Expo Go data does not automatically transfer into a standalone app installation.

## Source layout

- app/: calendar, day editor, settings and milestones.
- context/: serialized local persistence with AsyncStorage.
- lib/challenge.ts: validation and distance calculations.
- constants/: the sage, teal, forest, terracotta and lime palette.
- assets/: app icon, fonts/images used by the project.
- tests/: eleven calculation and saved-state checks.

The download excludes secrets, device data, node_modules, caches, Git history
and unrelated backend/design projects. Dependencies are pinned to the versions
installed in the working project. The unused generated backend client reference
was removed from this export only; the running Replit app was not changed.
