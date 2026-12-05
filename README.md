# One Egg, One Legendary Breakfast

[![make.fun · u-mfnakmal-one-egg-one-legendary-breakfast-92906f22](https://make.fun/badge/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22.svg)](https://make.fun/bounty/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-one-egg-one-legendary-breakfast-92906f22)
[![rank](https://make.fun/badge/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22/Richat1801/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22-entry/rank.svg)](https://make.fun/bounty/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-one-egg-one-legendary-breakfast-92906f22)
[![reward](https://make.fun/badge/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22/Richat1801/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22-entry/reward.svg)](https://make.fun/bounty/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22?utm_source=github&utm_medium=readme&utm_campaign=u-mfnakmal-one-egg-one-legendary-breakfast-92906f22)

Entry for [make.fun](https://make.fun/c/u-mfnakmal-one-egg-one-legendary-breakfast-92906f22):
a program that draws one legendary breakfast made from a single egg and
whatever is already in the kitchen — a sunny-side-up egg with a glossy yolk
on a golden potato rosti, melted cheese, cherry tomatoes, herbs, toast
soldiers and coffee — and writes it to `/output/entry.png`.

## Run

```sh
node main.ts
# writes /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png)
```

Deterministic: the same bytes on every run (sha256
`b5ca1449f5132899e44dab61b30dcb8985dc7d80ecd9fa21b0de842f5392f94b`).
Node 22, stdlib only, no network. Output 960×960 PNG, 241,970 bytes —
inside the gate (≤1 MiB, ≤1024×1024).

## Files

- `main.ts` — fully procedural renderer (own PNG encoder via node:zlib +
  CRC32, float framebuffer, soft-edged shapes, deterministic hash noise)
- `STRATEGY.md` — the dish idea, the judge criteria it targets, and the
  revisions that produced the final plate
