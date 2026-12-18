# Couscous Simulator

Four small games about a very small pasta. Use ↑ and ↓ and Enter on the title screen, or tap a mode. Escape returns to the menu. The bowl also likes attention.

- **Sandbox** (`#/sandbox`) lets you tip a bowl, fling grains, mix ingredients and build contraptions.
- **Cooking** (`#/cooking`) gives you three lives to survive a dinner rush. Stop the marker in the center of the green zone for double points.
- **Couscous Inc.** (`#/idle`) pays out while you're away for up to four hours. Trade in a million grains to increase future earnings.
- **Story Mode** (`#/story`) has ten endings. You are one grain.

## Playing with the sandbox

On a phone, open the HTTPS site, tap **Tilt**, and allow motion access if prompted. Start with the phone face up and lower one edge. The steeper the tilt, the faster the pour. Tap **Tilt** again to return to normal gravity. Sensor readings stay on the device and the listeners are removed when you leave the sandbox.

- Drag the arrow on **Flip** to aim gravity by hand, or tap to reverse it.
- Use the arrows beside the scene name to change setups. Tap the name to refill. Try turning the hourglass over.
- Tap a spout again to cycle through couscous, water and peas. Erase removes devices too. Right-drag is a shortcut for erasing.
- Pause to build. Undo restores up to 16 edits, including clears and scene changes.
- With the playground focused, use the arrow keys to move, hold Space to draw and press Z to undo.

## Development

Use Node 24 and run `npm ci`, then `npm run dev`. Check changes with `npm test`, `npm run lint` and `npm run build`. Use `npm run preview` to try the production build with offline caching enabled.

Vercel serves the static `dist/` build from main. Art, fonts and game code are bundled locally. Sound effects use Web Audio. Scores, endings, factory progress and the sound preference stay in browser storage.
