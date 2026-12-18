# Couscous Simulator

Four small games about a very small pasta. Use ↑ and ↓ and Enter on the title screen, or tap a mode. Escape returns to the menu. The bowl also likes attention.

- **Sandbox** (`#/sandbox`) lets you pour, build walls, erase, scatter the grains and reverse gravity.
- **Cooking** (`#/cooking`) gives you three lives to survive a dinner rush. Stop the marker in the center of the green zone for double points.
- **Couscous Inc.** (`#/idle`) pays out while you're away for up to four hours. Trade in a million grains to increase future earnings.
- **Story Mode** (`#/story`) has ten endings. You are one grain.

## Development

Use Node 24 and run `npm ci`, then `npm run dev`. Check changes with `npm test`, `npm run lint` and `npm run build`. Use `npm run preview` to try the production build with offline caching enabled.

Vercel serves the static `dist/` build from main. Art, fonts and game code are bundled locally. Sound effects use Web Audio. Scores, endings, factory progress and the sound preference stay in browser storage.
