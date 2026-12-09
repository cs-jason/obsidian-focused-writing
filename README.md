# Focused Writing

**Focused Writing** is a distraction-free writing mode for Obsidian on **desktop and mobile** (iOS, iPadOS, and Android), inspired by **iA Writer**.

## Features

### Desktop & Mobile Profiles
- **Independent Desktop and Mobile configurations:** Tune font sizes, line widths, typewriter offsets, and UI hiding separately for your laptop and phone — synced settings on desktop will never blow up your phone screen.
- **Per-device toggle memory:** Entering Focused Writing on your Mac won't unexpectedly hide your UI when you open Obsidian on iPhone.

### iA Writer-Inspired Focus & Typography
- **Focus scopes (`Sentence` / `Paragraph` / `Off`):** Highlight only your active sentence or paragraph while gently dimming surrounding text with smooth opacity transitions.
- **Smart sentence parsing:** Handles decimals (`3.14`), URLs, wikilinks (`[[Note.md]]`), inline code, numbered lists (`1.`), ellipses, abbreviations (`Mr.`, `e.g.`, `i.e.`), CJK punctuation (`。！？`), and multi-sentence selections.
- **Bundled iA Writer fonts (works offline on iOS & Android):** Includes **iA Writer Mono**, **iA Writer Duo**, and **iA Writer Quattro** out of the box, alongside System Monospace, Serif, Sans, or custom font families.
- **Typographic polish:** Configurable line height, paragraph spacing, responsive readable line width, optional uniform heading sizes, muted Markdown syntax, hanging heading hashes (`#`), and an iA-style accent caret.

### Distraction-Free Chrome & Clutter Removal
- **Desktop:** Hide ribbon, tabs, status bar, file header, inline title, and sidebars — with optional **reveal-on-hover** at the top edge.
- **Mobile:** Hide the top view header, bottom navigation bar, and optionally the keyboard editing toolbar while respecting device safe-area insets (notch / Dynamic Island / gesture bar).
- **Obsidian editor clutter:** Optionally hide YAML Properties, editor gutters, embedded backlinks, and scrollbars while focused, and auto-switch to Source Mode (accurately restoring Reading view or Live Preview when you exit).

### Mobile-First Ergonomics
- **Virtual keyboard-aware typewriter scrolling:** Uses `visualViewport` and toolbar geometry so your active line stays cleanly visible above the mobile keyboard, pauses automatically while touch-scrolling, and avoids per-keystroke jitter.
- **Never get trapped:** Toggle via the ribbon feather icon, Command Palette, Mobile Toolbar shortcut, or the translucent **floating top-right pill** (tap the top edge to reveal it if faded while typing).

### Writing Aids (Opt-In / Non-Intrusive)
- **Whisper-quiet word counter:** Optional corner pill showing words, estimated reading time, and session word delta that fades away while typing.
- **Offline Style Check:** Optional underlines for filler words, clichés, redundancies, and accidental repeated words (`the the`).

## Commands & Hotkeys

Focused Writing ships without hardcoded hotkeys to avoid conflicts with your setup. You can assign a hotkey such as `Cmd/Ctrl + U` in **Settings → Hotkeys**:

- **Focused Writing: Toggle** (`toggle-focused-writing`)
- **Cycle focus scope (sentence / paragraph / off)**
- **Toggle typewriter scrolling**
- **Toggle word counter**
- **Toggle style check**
- **Toggle source mode while focused**

### Mobile Tip
Pin **Focused Writing: Toggle** to Obsidian's **Mobile Toolbar** (Settings → Toolbar) or **Pull-down Quick Action** for instant one-tap focus mode on your phone.

## Installation

### Via BRAT (Recommended for Desktop & Mobile)
1. Install the **BRAT** community plugin in Obsidian.
2. Open BRAT settings → **Add Beta plugin** and enter `cs-jason/obsidian-focused-writing`.
3. Enable **Focused Writing** in Community Plugins.

### Manual Installation
1. Download `manifest.json`, `main.js`, and `styles.css` from the latest GitHub Release (or repo root).
2. Copy them into `<vault>/.obsidian/plugins/focused-writing/`.
3. Reload Obsidian and enable **Focused Writing**.

## Development

```bash
npm install
npm run lint        # Obsidian ESLint rules check
npm run typecheck   # TypeScript strict check
npm test            # Run Vitest unit suite
npm run build       # Build styles.css (with bundled fonts) and minified main.js
npm run dev         # Watch & rebuild during development
```

## Credits & Licenses
- Code adapted from [Zen](https://github.com/Maxymillion/zen) by Max van Essen (MIT)
- Code adapted from [Obsidian Typewriter Mode](https://github.com/davisriedel/obsidian-typewriter-mode) by Davis Riedel (MIT)
- Bundled typefaces: [iA Writer Fonts](https://github.com/iaolo/iA-Fonts) (`iA Writer Mono`, `iA Writer Duo`, `iA Writer Quattro`) licensed under the SIL Open Font License 1.1

See `LICENSE` and `NOTICE` for full licensing details.
