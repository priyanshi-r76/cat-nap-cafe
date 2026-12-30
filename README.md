# Cat Nap Café

Cat Nap Café is a cozy browser-based logic puzzle. Find a spot for every cat without letting any two cats touch, even diagonally.

**[▶ Play the game](https://your-link.figma.site)**

![Cat Nap Café gameplay](screenshot.png)

## How to play

- Place exactly one cat in each row, each column and each colored room.
- Cats can't occupy neighboring squares, including diagonals.
- Tap to leave a paw mark where no cat can go. Tap again to remove it.
- Double-tap (or right-click) to place a cat. A wrong cat costs one of three hearts.
- If you get stuck, use a hint or undo your last move.

Play through 60 campaign levels across four café areas, or try the daily puzzle. Earn stars as you solve puzzles and use them to decorate your café.

Progress, decorations and sound preferences are saved in your browser. No account or backend is required, and saves don't sync across devices.

## What I designed

I built this with Figma Make and refined it through testing:

- Tap controls that separate marking a square from placing a cat
- Clear feedback when a move breaks a rule
- Patterned rooms so they don't rely on color alone
- A phone layout with a distraction-free puzzle screen

## Run locally

Use Node.js 22.12 or newer and pnpm 10.

```bash
git clone --branch figma/connect https://github.com/priyanshi-r76/cat-nap-cafe.git
cd cat-nap-cafe
pnpm install
pnpm dev
```

Open the local URL printed by Vite.

## Type-check and build

```bash
pnpm exec tsc --noEmit
pnpm build
pnpm preview
```

The production build is written to `dist/`. `pnpm preview` serves that build locally.

## Tech stack

Built with React, TypeScript, Vite and Tailwind CSS. The café artwork uses SVG, and sound effects and ambience use the Web Audio API.
