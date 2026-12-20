# Flows and screens

Status as of 2026-12-20. ✅ = mockup exists, ⬜ = missing.

## 1. Get in (first open)

| Step | Screen | Status |
|---|---|---|
| Flyer or sticker QR code in Hamburg | Landing page: what the app is, App Store link, "only Hamburg for now" | ⬜ |
| Draw to start, Sign in with Apple or phone | onboarding 1 | ✅ |
| Phone number: enter number, SMS code | — | ⬜ |
| Birth year, who you want to draw with | onboarding 2 | ✅ |
| Kiez | onboarding 3 | ✅ |
| 15-second self-portrait | onboarding 4 | ✅ |
| One photo | onboarding 5 | ✅ |
| Anthem and what you make | onboarding 6 | ✅ |
| Permissions: microphone, notifications, location (asked just in time, each with a reason) | — | ⬜ |
| Who's out there | onboarding 7 | ✅ |
| Doodle while matching | onboarding 8 | ✅ |
| Land on the canvas with the surprise doodle | onboarding 9 | ✅ |
| Outside Hamburg: waitlist ("we're coming to your city, tell your friends") | — | ⬜ |

## 2. Draw together (core loop)

| Step | Screen | Status |
|---|---|---|
| Drawing screen: canvas, prompt card, colors, undo, stickers | drawing-screen-v2 | ✅ |
| Chat: last bubble, chat over the canvas | drawing-screen-v2 | ✅ |
| Music: CD, pick next track | drawing-screen-v2 | ✅ |
| Profile and options: mute, save, leave, block, report | drawing-screen-v2 | ✅ |
| Pen down: draw again? | drawing-screen-v2 | ✅ (simple) |
| Goodbye doodle (5 seconds) before leaving | — | ⬜ |
| Sticker drawer: free and locked packs, tap to place | drawing-screen-v2 | ✅ |
| Photo reveal moment (100%: the photo unblurs with a small celebration) | — | ⬜ |
| "Let's meet" (the dating goal): suggest a real date, Hamburg spots, both must agree | — | ⬜ |
| Partner lost connection: "Mila's pencil is offline…", 60 s to come back | — | ⬜ |
| No match found after a while: keep doodling, Hamburg wall, or try later | — | ⬜ |
| Spotify not connected, or no Premium: what plays instead | — | ⬜ |

## 3. Come back (returning user)

| Step | Screen | Status |
|---|---|---|
| Live tab: gifts, radar, "Pencil me in", live bar for chats | app-screens: Live busy | ✅ |
| Push notifications: "Mila is live", "a gift for you", new message | — | ⬜ |
| Hamburg wall (the full screen) | — | ⬜ |
| Sketchbook and one canvas (share, draw again, delete) | app-screens: Sketchbook | ✅ |
| Chats list and chat with doodle messages (no pokes) | app-screens: Chats | ✅ |
| Received a gift: unwrap moment | — | ⬜ |
| Someone said "draw again" to you, both yes: "It's mutual" moment | — | ⬜ |

## 4. Me, money and safety

| Step | Screen | Status |
|---|---|---|
| Paywall: for me or as a gift | drawing-screen-v2 | ✅ |
| Me: self-portrait, photo, tags, anthem, stats, plan | app-screens: Me | ✅ |
| Settings: invisible mode, notifications, blocked people, subscription, legal, delete account | app-screens: Settings | ✅ |
| Report and block | drawing-screen-v2 | ✅ |
| Moderation behind the scenes: check photos and drawings, handle reports within 24 h | (not a screen) | ⬜ |
| Legal (Germany): Impressum, Datenschutzerklärung, AGB, consent for location and microphone, age 18+ | — | ⬜ |

## Growth loops (added 2026-12-20)

| What | Where | Status |
|---|---|---|
| Leave the canvas: ✕ top right, "Put the pen down?" confirm | drawing-screen-v2 | ✅ |
| Timelapse share (9:16, both pencils redraw, Kiez + QR) from "Pen down" and from the sketchbook | drawing-screen-v2, app-screens: One canvas | ✅ mockup; real video export not built |
| Invite a friend: draw for them, send by WhatsApp / Messages / Instagram / link / QR, they watch and draw back in the browser | app-screens: Invite | ✅ |
| Pick your paper color in onboarding (8 soft tints, all pens stay readable) | onboarding step 4 | ✅ |
| App name and domain (placeholder "scribble." / scribble.app) | everywhere | ⬜ |

## Biggest open questions

1. **Density.** What does someone see at 9:40 on a Tuesday? A quiet-hours screen was dropped; the Hamburg wall still needs a home. Opening hours, like "live every evening from 20:00", could help at launch.
2. **The path to a date.** Right now the app ends at "draw again". The step from drawing to meeting ("Let's meet") is the most important missing piece for a dating app.
3. **Safety on voice and drawing.** Live voice and free drawing make moderation harder than text. Decide early what is checked automatically and what can be reported.
