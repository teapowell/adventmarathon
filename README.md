# 🎄 Advent Marathon

A simple running challenge: complete a marathon distance (42.2 km) over the 24 days of Advent.

Advent Marathon helps you keep track of your daily runs, monitor your progress towards the marathon target, and automatically adjust how far you need to run each remaining day.

Built as a lightweight Android app, with a festive calendar interface and offline progress tracking.

## Features

- **24-day Advent calendar** – Track your running progress from 1–24 December.
- **Daily distance logging** – Record, edit and delete running distances for individual days.
- **Dynamic daily targets** – Automatically calculates the average distance needed on each remaining running day to reach your marathon target.
- **Flexible rest days** – Designate days off and automatically redistribute the remaining distance across eligible days.
- **Customisable challenge** – Change the marathon distance target and challenge start and end dates.
- **Progress tracking** – See your total distance, remaining distance and percentage towards the marathon.
- **Achievements and milestones** – Track key milestones along the way, including 10 km, half marathon, 30 km and marathon completion.
- **Offline operation** – No account, subscription or internet connection required.
- **Persistent storage** – Running entries and challenge settings are saved locally on your device.

## How it works

The default challenge is to run 42.2 km between 1 and 24 December.

Each time a distance is logged, the app recalculates the remaining distance and divides it across the eligible running days left in the challenge.

For example:

- Marathon target: 42.2 km
- Distance completed: 10 km
- Distance remaining: 32.2 km
- Eligible running days remaining: 10
- Recommended daily distance: 3.22 km

Rest days and days already completed are excluded from the calculation. Previous running entries can be edited or deleted, with progress automatically recalculated.

The challenge target and date range can be customised in Settings.

## Technology

The app is built using:

- **React Native** – Cross-platform mobile application framework.
- **Expo** – Application development and native build tooling.
- **TypeScript** – Application logic and type safety.
- **Expo Router** – Screen navigation.
- **AsyncStorage** – Persistent local storage of challenge data.
- **EAS Build** – Cloud builds for installable Android APKs.

The app currently operates entirely on-device. There is no backend, user account system or cloud synchronisation. Each installation maintains its own independent challenge data.

## Getting started

### Requirements

- Node.js 24 LTS
- pnpm 10.26.1

### Install dependencies

Clone the repository:

```bash
git clone https://github.com/teapowell/adventmarathon.git
cd adventmarathon
```

Install dependencies:

```bash
pnpm install --frozen-lockfile
```

### Run the app

Start the Expo development server:

```bash
pnpm start
```

Install Expo Go on an Android device and scan the QR code displayed in the terminal. Your computer and phone should be connected to the same Wi-Fi network.

Use an Expo Go version compatible with the project's Expo SDK.

### Run checks

TypeScript type checking:

```bash
pnpm typecheck
```

Run the automated tests:

```bash
pnpm test
```

The tests cover distance calculations, rest days, retrospective edits, deletion, target completion, date ranges, decimal precision and saved-state validation.

## Building an Android APK

The project includes an Expo Application Services (EAS) configuration for producing a standalone Android APK.

Log in to Expo:

```bash
pnpm dlx eas-cli@latest login
```

Build the Android application:

```bash
pnpm dlx eas-cli@latest build --platform android --profile preview
```

The `preview` profile produces an installable APK using internal distribution.

Once the build completes, Expo provides a download and installation link. This can be shared with other Android users without publishing the app on Google Play.

See the [Expo EAS Build documentation](https://docs.expo.dev/build/introduction/) for further information.

## Data and privacy

All challenge data is stored locally on the device using AsyncStorage.

- No personal account or registration is required.
- Running distances and settings are not sent to a server.
- The app works without an internet connection once installed.
- Uninstalling the app or clearing its application data may remove saved progress.
- Installing an update over an existing installation should preserve saved progress.

There is currently no automatic backup or synchronisation between devices.

## Project structure

```text
adventmarathon/
├── app/                  # Application screens
│   ├── Calendar          # Advent calendar and progress
│   ├── Day editor        # Daily running entries
│   ├── Settings          # Challenge configuration
│   └── Milestones        # Achievements
├── assets/
│   └── images/           # App icons and visual assets
├── components/           # Reusable UI components
├── constants/            # Colours and design constants
├── context/              # Challenge state and persistence
├── hooks/                # Reusable React hooks
├── lib/
│   └── challenge.ts      # Challenge calculations and validation
├── tests/                # Automated calculation tests
├── app.json              # Expo application configuration
├── eas.json              # Android build configuration
├── package.json          # Dependencies and scripts
└── README.md
```

## Future development

Potential future improvements include:

- Shared challenges and family leaderboards.
- Cloud synchronisation between devices.
- Additional achievements and challenge options.
- Running activity integrations.

## AI-assisted development

Advent Marathon was developed with the assistance of AI tools, including OpenAI ChatGPT and Replit Agent.

AI was used to support application design, code generation, implementation, troubleshooting and documentation. The project is human-directed, with functionality and design decisions guided by the project maintainer.

The project is an example of using AI-assisted development to turn a simple idea into a working mobile application.

