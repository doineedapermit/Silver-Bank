# Coin Pusher Arcade 2

- `dist/site/`: the website. Upload this folder to any static host. On Vercel, import this repo: `vercel.json` has the settings.
- `dist/Coin_Pusher_Arcade.html`: the whole game in one file. Works offline.

## Working on it
```
npm install
npm run build                      # writes dist/
node tests/check.cjs               # needs Playwright; run after a build
npm run odds -- silver '{"drops":300,"rack":true}'   # simulate a machine and print its payout
npm run bake -- silver             # re-grow a machine's starting pile, then build again
```

- `src/machines.js`: the 13 machines. `slot` sets the odds: it is the length of the open gutter at each side, so a bigger number pays less.
- `src/sim.js`: physics, bonus cup and payouts (also what the odds tool runs)
- `src/cabinet.js`, `src/gfx.js`: the 3D cabinet, lighting and coins
- `src/main.js`: controls, saving, sound cues

After changing a machine's size, friction or `slot`, run `odds` and `bake` for it. Saved games in players' browsers keep their old pile until they re-rack.
