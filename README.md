<div align="center">

# ♠ PlayWorld ♥

### A better seat at the card table.

Two classic card games. One shared table. Play with friends, or take on the bots.

<br />

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)

</div>

---

PlayWorld is a cross-platform card game app built with Expo, React Native, and TypeScript. Create a match, invite players with a room code, and settle in for a round of **502** or **Rang**.

## At the table

| Game | Seats | What to expect |
| --- | :---: | --- |
| **502** | 2–6 | Fast turns, special cards, and a race to the target score. |
| **Rang** | 4 | Team bidding, a hidden trump suit, and 13-trick rounds. |

### Made for game night

- **Create or join a match** with a short, shareable room code.
- **Play Rang solo** against three bots.
- **Follow the action** with turn indicators, scoreboards, and in-game reactions.
- **Review past games** in your personal match history.
- **Play on mobile or web** from the same codebase.

## Get started

### Requirements

- Node.js LTS
- npm
- For device builds: Android Studio or Xcode, as appropriate

### Install and launch

```bash
npm install
npm start
```

From the Expo terminal, open the app on a device or emulator. You can also launch a platform directly:

```bash
npm run android
npm run ios
npm run web
```

## Firebase setup

PlayWorld uses Firebase Authentication and Firestore for online matches and game history. To enable those features:

1. Create a Firebase project.
2. Enable **Anonymous** sign-in and create a **Cloud Firestore** database.
3. Copy `.env.example` to `.env` and add your Firebase web app configuration.
4. Deploy the rules in `firestore.rules` to your Firestore database.

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

Expo reads the `EXPO_PUBLIC_FIREBASE_*` variables when the app starts. The `.env` file is ignored by Git; keep it that way. Without Firebase configuration, the match service falls back to local in-memory matches, which do not persist after the app reloads.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo development server |
| `npm run android` | Start the Android app |
| `npm run ios` | Start the iOS app |
| `npm run web` | Start the web app |
| `npm test` | Run the Jest test suite |

## Project map

```text
.
├── assets/                 App icons and splash screen
├── src/
│   ├── components/         Cards, player badges, and shared UI
│   ├── constants/          Game rules and visual tokens
│   ├── engines/            502 and Rang game logic
│   ├── navigation/         App navigation
│   ├── screens/            Menus, lobbies, rules, and game tables
│   ├── services/           Match sync, Firebase, and game history
│   └── __tests__/          Engine tests
├── .env.example            Firebase configuration template
└── App.tsx                 App entry point
```

## Built with

Expo · React Native · TypeScript · React Navigation · Firebase
