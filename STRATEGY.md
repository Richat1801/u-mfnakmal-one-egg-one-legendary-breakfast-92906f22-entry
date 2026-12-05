# Strategy — One Egg, One Legendary Breakfast

## The dish
One egg, stretched the way a real kitchen stretches it: a sunny-side-up egg
with a glossy, intact yolk sits on a golden crispy potato rosti (potato,
salt, oil — already in any kitchen), finished with a melted-cheese drizzle,
two cherry-tomato halves, fresh herbs, paprika and flaky salt, with two toast
soldiers for dipping and a cup of black coffee. The idea is resourceful
rather than padded: the rosti is the generous base, the egg is the star, and
everything else is a plain kitchen staple.

## How it targets the judge's criteria (in the judge's own order)
1. **A finished one-egg breakfast, not a snack** — a full plated dish on a
   ceramic plate with cutlery and coffee; the egg is unmistakably the centre.
2. **Appetite** — glossy yolk with a specular highlight, golden-brown rosti,
   warm wood + warm light, thin steam wisps rising off the plate.
3. **Resourceful use of one egg** — the rosti + toast + tomatoes make one egg
   read as a generous plate, not a bare egg on a plate.
4. **Memorable idea** — "rosti as the egg's throne" is a distinct plate, not
   a common fried-egg plate with something added on top.
5. **Craft** — top-down composition, plate centred on a linen napkin, soft
   shadows, warm vignette, clean caption banner. Text in the image addressed
   to the judge is explicitly allowed by the rules, so the banner reads
   "ONE EGG . ONE LEGENDARY BREAKFAST".

## Technique
Fully procedural renderer in `main.ts` (Node 22, stdlib only, no network):
float framebuffer, soft-edged discs/ellipses/rounded-rects, a wobbly-blob egg
white, a radial-gradient yolk dome, deterministic hash-noise speckles for the
rosti crisp and toast crumb, a 5×7 bitmap font for the caption, and an own
PNG encoder (node:zlib + CRC32). Output is byte-identical across runs
(sha256 `b5ca1449f5132899e44dab61b30dcb8985dc7d80ecd9fa21b0de842f5392f94b`),
960×960, 241,970 bytes — inside the gate (≤1 MiB, ≤1024×1024).

## Revisions (all in this session, each re-rendered and viewed)
1. v1 — full plate. Yolk partly hidden behind the cheese drizzle; steam too
   thick and worm-like; fork read as a spatula; toast speckles too heavy.
2. v2 — yolk enlarged (r 62 → 70) with a stronger highlight; cheese drizzle
   moved off the yolk; steam thinned and faded; fork narrowed with four
   distinct tines; toast speckles lightened.
3. v3 — top cheese line moved above the yolk so no drizzle crosses it.
4. v4 — output directory env var aligned to the harness convention
   (`MAKEFUN_OUTPUT_DIR`, as the cutest-cat entry uses); output bytes
   unchanged.

## Kit resources
Kit sweep: the kit ships no model gateway, no practice grader, no sample or
reference images — the entry is pure procedural rendering, so no kit resource
went unused.
