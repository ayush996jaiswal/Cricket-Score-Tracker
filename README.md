# 🏏 Cricket Score Tracker

A browser-based cricket scoring app built with **HTML, CSS and JavaScript**. No backend, no installation. Works on phone and desktop, and can be installed as an app (PWA).

**Live demo:** https://ayush996jaiswal.github.io/cricket-score-tracker/

## Screenshots
| Home | Live Score | Result |
|---|---|---|
| ![Home](screenshots/home.png) | ![Live](screenshots/live.png) | ![Result](screenshots/result.png) 

## Features

**Scoring**
- Toss, bat/bowl choice, 1st and 2nd innings, target and result
- Runs 0/1/2/3/4/6, Wide, No Ball, Bye, Leg Bye (with extra runs)
- Free Hit after a No Ball
- Wicket types: Bowled, Caught, LBW, Stumped, Run Out (with fielder name)
- Automatic strike rotation, new batter and bowler change
- Penalty runs, Retired Hurt, Declare
- Undo and Redo

**Match situations**
- Powerplay tracking
- Super Over on a tie
- Rain / reduced overs with an approximate DLS-style target
- Custom teams and custom players

**Stats and visuals**
- Batting scorecard (R, B, 4s, 6s, SR) and bowling scorecard (O, M, R, W, Eco)
- Run rate, required run rate, partnership, fall of wickets, extras
- Over-by-over chart (Manhattan and worm) and wagon wheel
- Man of the Match, full scorecards of both innings
- Match history and points table with net run rate

**Commentary and experience**
- Three English/Hinglish commentary styles: 🔥 Josh, 🧠 Analyst, 📻 Classic
- Hindi (Devanagari) commentary option, voice on/off, sound effects
- Context-aware lines: wicket type, fielder, fifties/hundreds, dot-ball pressure, chase situation
- Animations for four, six and wicket; dark/light theme
- Big scoreboard display mode for a projector or TV

**Sharing and storage**
- Share result on WhatsApp, print / save as PDF, download scorecard as image
- Auto-save and resume (localStorage)
- Installable PWA that works offline

## How to use
1. Open the app and tap **Create New Match**.
2. Pick two teams (or enter custom teams and players), set the overs, tap **Continue**.
3. Choose who won the toss and whether they bat or bowl.
4. Tap the run buttons for every ball. Use **Wide, No Ball, Bye, Leg Bye** and **Wicket** for the rest.
5. Turn on **Track shot direction** to get a wagon wheel and direction-based commentary.
6. At the end, check the result, Man of the Match and both scorecards. Share or download them.

## Run locally
Open `index.html` in a browser. For PWA features serve the folder, for example:
```
python3 -m http.server 8000
```
then open http://localhost:8000

## Deploy on GitHub Pages
Settings → Pages → Branch `main` / `(root)` → Save.

## Project structure
```
index.html      screens and layout
style.css       styling and animations
script.js       all logic (match state G, undo stack U)
manifest.json   PWA manifest
sw.js           service worker (offline)
icon.svg        app icon
```

## Limitations
- The DLS calculation is an **approximation**, not the official ICC DLS tables.
- Data is stored only in your browser (localStorage). No live score on other devices.
- Voice commentary depends on the voices installed on your device.

## Viva Q&A
- **How does Undo work?** Before every ball the full match state `G` is saved as a JSON string on a stack. Undo pops it and restores it. Redo uses a second stack.
- **What is localStorage?** Browser key-value storage. It is used to auto-save the match, history and settings so a refresh does not lose data.
- **How is strike rotated?** Odd runs swap striker and non-striker. The end of an over swaps them again.
- **How is a Free Hit handled?** A No Ball sets `G.free`. On the next ball only Run Out is offered as a dismissal.
- **Run rate and required run rate?** RR = runs × 6 / balls. RRR = runs needed × 6 / balls left.
- **Net run rate?** (runs scored / overs faced) − (runs conceded / overs bowled).
- **How does the commentary choose lines?** It picks a random line from a pool for the event type and current style, fills in player names, and adds extra lines for milestones and pressure.
- **What is a PWA?** A web app with a manifest and service worker so it can be installed and work offline (needs https or localhost).

## License
MIT License. See `LICENSE`.
