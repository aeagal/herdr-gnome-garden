# Gnome Garden

A cozy garden layout for the [Herdr](https://herdr.dev) desktop app. Every coding agent becomes a
garden gnome tending its own stone potager bed, and you can tell at a glance what each one is up to.

![The Gnome Garden layout](images/window.png)

![Five gnomes in their gardens](images/garden.png)

- **A gnome per agent.** Each one gets a stable name (Bramble, Thistle, Parsnip…), a hat and tunic
  color of its own, and a random garden tool.
- **Its state shows in the garden:**
  - *Tending* (working): digging, raking, snipping or watering, with a bee buzzing about.
  - *Needs you* (blocked): hops and waves both arms with a polite "'scuse me!" or "yoo-hoo!",
    while a mole pops out of the bed.
  - *Harvest ready* (done): holds up a vegetable from its bed.
  - *Napping* (idle): dozes under a toadstool.
- **Apprentices.** When a Claude Code agent starts subagents, a smaller gnome in its hat color joins
  it at the bed for each one (needs the optional hook below).
- **Huts and signs.** Every gnome has a thatched hut whose door matches its hat, and a hand-painted
  sign naming the space it's working in.
- **The rest of the window joins in:** a wooden sidebar with "Gardens" and "Gnomes", an old-world
  vegetable (cabbage, carrot, turnip, beet, leek, radish) marking each space, a plank tab bar with
  gnome portraits, and a dark, earthy terminal theme.
- **The sky follows the time of day**, and a butterfly drifts by now and then.

## Install

```sh
git clone https://github.com/aeagal/herdr-gnome-garden
cd herdr-gnome-garden
./install.sh            # Windows PowerShell: .\install.ps1
herdr-app do layout.switch --name gnome-garden
```

The scripts copy the layout, theme and the three mods (`gnome-garden`, `gnome-side`, `gnome-tabs`)
into `~/.config/herdr-app` (or `HERDR_APP_HOME`). Run the script again after a `git pull`. The
garden strip can be switched off from the layout's options.

### Apprentices (optional)

Herdr doesn't report subagents, so a small Claude Code hook records them for the garden. It needs Node,
writes `~/.local/state/gnome-garden/<terminal>.json`, answers `{"async": true}` so Claude never waits
on it, and does nothing outside Herdr. Register it in `~/.claude/settings.json` for the
`SubagentStart`, `SubagentStop`, `SessionStart` and `SessionEnd` events, each like this:

```json
{ "hooks": [{ "type": "command", "command": "node \"$HOME/.config/herdr-app/mods/gnome-garden/hooks/gnome-helpers.mjs\"", "timeout": 5 }] }
```

Sessions started after that get apprentices.

The signs, names and headings use the Ink Free handwriting font, which ships with Windows. On other
systems they fall back to another font.

## Changing the art

All the art is SVG drawn in code. `mods/gnome-garden/tools/make-art.mjs` writes every file in
`mods/gnome-garden/art`; edit it and run `node tools/make-art.mjs` from `mods/gnome-garden`.
`tools/make-icon.mjs` draws `art/icon.svg`, a gnome badge you can turn into a taskbar or dock icon.

`gnomes.js` (names, colors, tools and vegetables) is copied into all three mods, because a mod can't
import from another mod's folder. Keep the copies the same.

## What it reads and runs

It reads Herdr's own agent, space and terminal state. The sidebar, like Herdr's built-in one it is
based on, runs `git` in your spaces' folders to show branches. With the optional hook, the garden
also reads `~/.local/state/gnome-garden/`. It makes no network calls.

## Credits and license

Made with [Claude Code](https://claude.com/claude-code). Inspired by Kevin Pardo's
[World of Codecraft](https://github.com/kevinpardo/world-of-codecraft).

MIT licensed; see [LICENSE](LICENSE). `mods/gnome-side` and `mods/gnome-tabs` are adapted from
Herdr's built-in `sheet-side` and `sheet-tabs` mods; the files that came from Herdr say so at the
top and stay under the Apache License 2.0 ([LICENSE-APACHE](LICENSE-APACHE)).

Gnome Garden is a fan-made skin and isn't affiliated with or endorsed by Herdr.
