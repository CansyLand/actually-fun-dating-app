# An actually fun dating app

Two strangers draw together, live, on one canvas. Fun first, dating second. Launching in Hamburg.

This repo has two parts:

- **`app/`**: a working prototype for testing with friends. Open it on two phones and you get matched, draw on one shared canvas, chat, and share the result.
- **`mockups/`**: the clickable design mockups (every screen, onboarding, the 10 early drawing-screen concepts). The app serves them at `/mockups/`.

`flows.md` maps every flow and what's still missing.

## What works in the prototype

The whole app as designed, working on real phones. Only payments and Spotify are simulated.

- **Onboarding:** trace a line to start, birth year and who you want to meet, Kiez on a map (with live counts), paper color, a 15-second self-portrait, one photo with your name on it (the photo is optional), your anthem and what you make.
- **Live (home):** who is online, friends who are online right now, gifts you got, "Pencil me in" and "Invite a friend". Bottom menu: Live, Sketchbook, Chats, Me.
- **Matching:** doodle while you wait, ✕ to stop. Preferences count, but while few people are testing you meet anyone after about 12 seconds.
- **Canvas:** both papers blended, live strokes and cursor, undo, prompts, chat, a CD with the shared track (one of your anthems), sticker packs, 4 extra colors behind the paywall. The other person's photo starts blurry and clears up over 4 minutes.
- **Pen down:** "Draw again 💘" (only if both say yes) makes you friends. "Let it be" goes home. "Find someone new" goes straight back to matching. Timelapse and a 1080×1920 image for Stories.
- **Chats:** everyone you both said "draw again" to: text and doodle messages, online status, "Draw with them now" (they get a ping).
- **Me:** profile, stats, go invisible, who you want to meet, edit every onboarding step, plan, community rules, delete profile.
- **Safety:** block, report (with reasons, optionally block too). Reports go to the server log.
- **Simulated:** purchases (a confirmation, nothing is charged) and Spotify (you pick from 6 tracks, there is no audio).

Profiles, friends, chats and unlocks are kept in `app/data/store.json` on the server (`DATA_DIR`). The sketchbook stays on the phone. One profile per browser; there is no login yet.

## Run it locally

```bash
cd app
npm install
npm start
```

Open http://localhost:3000 in two browser windows (or two phones on the same Wi-Fi, using your computer's IP). `npm test` runs a two-phone smoke test against the running server.

## Deploy (cansy server)

The app runs as its own Linux user `drawwithme`, as `drawwithme.service` on 127.0.0.1:8796, behind nginx at https://drawwithme.parutkin.com.

First time:

```bash
curl -fsSL https://raw.githubusercontent.com/CansyLand/actually-fun-dating-app/main/deploy/install.sh | sudo bash
```

Updates after a `git push`:

```bash
sudo /home/drawwithme/app/deploy/update.sh
```

Logs: `/home/drawwithme/logs/app.log`. Reports from the in-app "Report" button show up there as `[report]` lines.

## Third-party assets

- Stickers: [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji), MIT license.
- Icons: [Tabler Icons](https://github.com/tabler/tabler-icons), MIT license.
- Album covers in the mockups are not in this repo. `scripts/fetch-covers.sh` downloads them for local use.
- The name "scribble." is a placeholder.
