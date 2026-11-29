<div align="center">

# ♠ PlayWorld ♥

### A better seat at the Rang table

A cross-platform Rang card game. Play with friends or face three bots.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)

</div>

---

PlayWorld is a React Native and Expo app for Rang. Create a match, share a room code, and play as a team or start a solo match against bots.

## Rang Rules

Rang is a four-player, two-team trick-taking card game. Partners sit opposite each other:

- Team A: seats 0 and 2
- Team B: seats 1 and 3
- Partners may not discuss or signal their cards

### Players and cards

- Exactly 4 players
- Standard 52-card deck with no jokers
- Card rank: Ace high, then King, Queen, Jack, 10 through 2 low
- Each round contains 13 tricks
- Each player starts bidding with 5 cards

### Dealing and bidding

1. Bidding starts with player 0 and proceeds clockwise.
2. Each player receives 5 cards before bidding.
3. Bids range from **8 to 13**, representing the tricks the bidding team expects to win.
4. Every bid must be strictly higher than the current high bid.
5. A player may pass.
6. The highest bidder becomes the bidder and their team becomes the bidding team.
7. If all four players pass, the first player becomes bidder with a bid of 8.

### Selecting Rang

- The highest bidder chooses the trump suit, called **Rang**.
- The bidder places one card of the selected suit face-down.
- Other players do not know the hidden Rang card or trump suit.
- The Rang suit cannot be changed after selection.
- The remaining cards are dealt so every player has 13 cards.
- The bidder leads the first trick.

### Playing tricks

- Play proceeds clockwise.
- The first card in a trick establishes the led suit.
- A player must follow the led suit if possible.
- The winner of each trick leads the next trick.

Before Rang is revealed:

- The highest card of the led suit wins.
- Off-suit cards cannot win the trick.

### Revealing Rang

Rang can be revealed in two ways:

1. The bidder reveals it at any time.
2. A player who cannot follow the led suit plays a Rang card, which reveals it automatically.

After Rang is revealed:

- Every Rang card beats every card of another suit.
- Even the 2 of Rang beats the Ace of another suit.
- The highest Rang card wins if multiple trump cards are played in one trick.

### Trick collection after reveal

This is a central Rang rule:

- Before reveal, tricks go directly to the team that wins them.
- After reveal, tricks accumulate in a central pile.
- The **same player** must win **two consecutive tricks** for their team to collect the pile.
- A new player winning a trick starts a new consecutive-win sequence, even if they belong to the same team.
- Any tricks remaining in the central pile at round end go to the team that won the final trick.

### Scoring and winning

- The bidding team wins the round if it takes at least its bid amount.
- A successful bidding team adds its **bid amount** to the team score.
- If the bidding team fails, the defending team adds the number of tricks it collected to its score.
- The first team to reach **30 points** wins the match.

In a 13-trick round, both the bidding target and all tricks collected in the central pile determine the outcome.

## Match lobby

- Create or join a match with a shareable room code.
- The lobby shows connected players and empty seats.
- Only the host can start the match.
- Rang supports exactly 4 human players.
- Starting a solo Rang lobby automatically fills the other three seats with bots.
- The lobby provides copy and share controls for the match code.

## Features

- Real-time multiplayer when Firebase is configured
- Solo Rang mode against three bots
- Hidden Rang suit selection
- Turn indicators and Rang scoreboards
- In-game reactions
- Personal match history
- Mobile and web support from one codebase

## Get started

### Requirements

- Node.js LTS
- npm
- Android Studio or Xcode for native device and emulator builds

### Install and launch

```bash
npm install
npm start
```

Open the app from the Expo terminal on a device or emulator, or launch it directly:

```bash
npm run android
npm run ios
npm run web
```

## Firebase setup

PlayWorld uses Firebase Authentication and Firestore for online lobbies and match history.

1. Create a Firebase project.
2. Enable **Anonymous** authentication.
3. Create a Cloud Firestore database.
4. Copy `.env.example` to `.env`.
5. Add the Firebase web app configuration values.
6. Deploy `firestore.rules` to your Firebase project.

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

Expo reads variables prefixed with `EXPO_PUBLIC_FIREBASE_*` at startup. Keep `.env` private and out of Git.

If Firebase is not configured, the app falls back to local in-memory matches. Local matches persist only while the app remains loaded and do not synchronize across real devices.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo development server |
| `npm run android` | Start the Android app |
| `npm run ios` | Start the iOS app |
| `npm run web` | Start the web app |
| `npm test` | Run the Jest engine test suite |

## Project structure

```text
.
├── assets/                 App icons and splash screen
├── src/
│   ├── components/         Cards, badges, modals, and shared UI
│   ├── constants/          Rang constants and visual tokens
│   ├── engines/            Rang game logic
│   ├── navigation/         React Navigation setup
│   ├── screens/            Menus, lobby, rules, history, and table
│   ├── services/           Firebase, match sync, and history
│   └── __tests__/          Rang engine tests
├── .env.example            Firebase environment template
├── firestore.rules         Firestore security rules
├── App.tsx                 App entry point
└── Demo.mp4                Project demonstration video
```

## Built with

Expo · React Native · TypeScript · React Navigation · Firebase
