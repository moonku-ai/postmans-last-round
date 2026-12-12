# postmans-last-round

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/moonku-ai/postmans-last-round/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/moonku-ai/postmans-last-round/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**The Postman's Last Round** — a dawn maze on cream paper. Carry every parcel
to its numbered house through ink-navy rooftop streets, then reach the
vermilion post office before the sun is up. Five districts grow bigger and
tighter: one-way lanes, toll gates that trade stamps for short cuts, ladders
that climb one wall, a whistle that freezes the trams, dead ends stamped
WRONG ADDRESS (−5s) and tram clips (−8s). The map inks in as you walk, the
run is timed against dawn and counted against par steps, and every district
ends in a grade. Keyboard (WASD/arrows, Space whistle, P pause) or click a
street to ink a route there. Static files, no network, synthesised sound.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in the entry (copies `game/` and `screenshots/` to `/output` and writes
the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split one job per file under `game/src/`: `config-palette`,
`seeded-random`, `districts`, `maze-generator`, `route-finder`, `game-state`,
`render-city`, `render-panel`, `input-controls`, `audio-sfx`, `main`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
