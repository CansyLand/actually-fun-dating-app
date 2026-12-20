# An actually fun dating app

Two strangers draw together, live, on one canvas. Fun first, dating second. Launching in Hamburg.

This repo has two parts:

- **`app/`**: a working prototype for testing with friends. Open it on two phones and you get matched, draw on one shared canvas, chat, and share the result.
- **`mockups/`**: the clickable design mockups (every screen, onboarding, the 10 early drawing-screen concepts). The app serves them at `/mockups/`.

`flows.md` maps every flow and what's still missing.

## What works in the prototype

- Sign up in about 20 seconds: first name, Kiez, paper color, a 15-second self-portrait.
- Doodle while you wait for a match. The person you match with sees your doodle first, then it fades.
- One shared canvas with both paper colors blended, live strokes and cursor, 5 pens, undo, stickers, shared prompts, chat with sketchy bubbles.
- Pen down, "draw again" (only if both say yes), leave and block, report.
- A timelapse of the canvas, plus a 1080×1920 image to share in Stories.
- Invite a friend: "Invite a friend to this canvas" sends a link that puts you both on the same canvas.

Not in it yet: voice calls, Spotify, accounts, the sketchbook, payments. Nothing is stored on the server: matches and canvases live in memory and are gone after a restart.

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
