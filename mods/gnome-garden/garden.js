// The garden strip: one gnome per agent, tending its own raised bed.
// working: works with its tool over sprouts. blocked: waves a red flag over wilting plants.
// done: holds up a carrot over a ripe bed. idle: naps against a mushroom among flowers.
// Click a gnome to focus its agent.

import { div, image } from "gpui-kit";
import { agents, home, props, readTextFile, run, shared, theme } from "herdr";
import { ART, lookOf, gnomeName, vegetableOf, STATE_WORDS } from "./gnomes.js";

// Needs you: the gnome hops while waving both arms (two poses swapped), calls out politely,
// and a mole pops in and out of its bed.
const HOP = 520, WAVE = 640;
// Working: the gnome swings its tool between two frames, once per WORK ms.
const WORK = 900;
const CALLS = ["psst!", "'scuse me!", "yoo-hoo!", "pardon me!", "um, hello?", "over here!",
  "beg pardon!", "a moment?", "hullo!", "if you please!", "ahem!", "got a sec?"];
const PLOT = 250, TILE = 400, HEIGHT = 176, MARGIN = 12;
// Sprites are drawn at 64×80 and beds at 120×40 (tools/make-art.mjs), shown larger here.
const GNOME = 1.5, BED = 1.25, GNOME_TOP = 28;
// Apprentices: one smaller gnome per running subagent (hooks/gnome-helpers.mjs), in front of the bed's right side.
const HELPER = 1.05, HELPER_LEFT = 112, HELPER_TOP = 70, HELPER_GAP = 42, HELPERS_SHOWN = 2, HELPER_POLL = 2000;

// Sky by the clock: night, dawn, day, dusk.
function sky(hour) {
  if (hour < 5 || hour >= 21) return { color: "#16203a", night: 0.42, phase: "night" };
  if (hour < 7) return { color: "#e8b48a", night: 0.12, phase: "dawn" };
  if (hour < 18) return { color: "#a8d4ea", night: 0, phase: "day" };
  return { color: "#d98c6a", night: 0.18, phase: "dusk" };
}

// props.demo: one gnome in each state, for screenshots that show nobody's real work.
const DEMO = ["working", "blocked", "done", "idle", "working", "working"]
  .map((status, i) => ({ address: `demo${i + 3}`, status, since: i, focused: i === 0,
    space_name: ["herb garden", "turnip patch", "website", "api", "the very long space name", "docs"][i],
    vegetable: ["carrot", "beet", "turnip", "leek", "radish", "cabbage"][i],
    helpers: [[{ id: "x1" }, { id: "x2" }], [], [], [], [{ id: "y1" }, { id: "y2" }, { id: "y3" }], [{ id: "z1" }]][i] }));

// Letters shrink to fit longer names on the board, down to 10 px; longer still is cut short.
const signSize = (text) => Math.max(10, Math.min(15, 80 / (text.length * 0.58)));

// The gnome's hut (door and trim in its hat color), set back by the hedge behind its garden (the bed and sign stand in front),
// with smoke curling up from the chimney.
const HUT = 1.5, HUT_LEFT = 156, HUT_TOP = 15;
function hut(id, hat) {
  const chimney = [HUT_LEFT + 16.3 * HUT, HUT_TOP + 11 * HUT];
  return [
    abs(image(ART(`hut-${hat}.svg`)).w(64 * HUT).h(72 * HUT), HUT_LEFT, HUT_TOP),
    ...[0, 1, 2].map(n => abs(div().id(`${id}-smoke${n}`).size(6 + n * 2).rounded_full().bg("#e8e4dc"), chimney[0] - 3 + n * 2, chimney[1] - 6)
      .loop("top", { from: chimney[1] - 4, to: chimney[1] - 30 - n * 6, period: 2600 + n * 500, easing: "ease-out" })
      .loop("opacity", { from: 0.7, to: 0, period: 2600 + n * 500, easing: "ease-in" })),
  ];
}

// The space's sign, standing behind the bed to the right of the gnome.
function sign(space) {
  return abs(div().w(92).h(58), 92, 56)
    .child(abs(image(ART("sign.svg")).w(92).h(58), 0, 0))
    .child(abs(div().w(80).h(26).flex().items_center().justify_center(), 6, 3)
      .child(div().max_w(80).truncate().font_family("Ink Free").text_size(signSize(space)).font_bold()
        .text_color("#3b2a1c").child(space)));
}

// Which layers a gnome is drawn from (tools/make-art.mjs), back to front.
const POSE = { working: "workA", blocked: "alarm", done: "cheer", idle: "nap" };
// States drawn as two poses swapped back and forth: [first, second, period].
const SWAPS = { working: ["workA", "workB", WORK], blocked: ["alarm", "alarm2", WAVE] };
function layers(look, pose, vegetable) {
  return [
    pose === "cheer" ? `back-cheer-${vegetable}.svg` : pose.startsWith("alarm") ? null : `back-${pose}.svg`,
    `body-${look.tunic}-${pose}.svg`,
    pose === "nap" ? `hat-${look.hat}-nap.svg` : `hat-${look.hat}.svg`,
    pose === "workA" ? `front-${look.tool}-a.svg` : pose === "workB" ? `front-${look.tool}-b.svg` : pose === "nap" ? null
      : pose === "alarm" ? "front-wave-a.svg" : pose === "alarm2" ? "front-wave-b.svg" : "front-up.svg",
  ].filter(Boolean);
}

function abs(el, left, top) {
  return el.absolute().left(left).top(top);
}

export class Garden {
  init(_props, cx) {
    this.width = 800;
    this.hour = new Date().getHours();
    cx.timer.every(60_000, (cx) => {
      const hour = new Date().getHours();
      if (hour !== this.hour) { this.hour = hour; cx.notify(); }
    });
    this.helpers = new Map();
    cx.timer.every(HELPER_POLL, (cx) => this.pollHelpers(cx));
  }

  // Reads each agent's running subagents from the hook's summary file; redraws only when they change.
  async pollHelpers(cx) {
    if (this.polling) return;
    this.polling = true;
    try {
      const next = new Map();
      for (const a of agents()) {
        let list = [];
        try { list = JSON.parse((await readTextFile(`${home()}/.local/state/gnome-garden/${a.address}.json`)) ?? "{}").helpers ?? []; } catch { list = []; }
        if (list.length) next.set(a.address, list);
      }
      const key = JSON.stringify([...next]);
      if (key !== this.helpersKey) { this.helpersKey = key; this.helpers = next; cx.notify(); }
    } finally { this.polling = false; }
  }

  // An apprentice: smaller, in its gnome's hat color, always working with a tool of its own.
  apprentice(a, h, k, hat) {
    const look = { ...lookOf(`${a.address}:${h.id}`, 0), hat };
    const w = 64 * HELPER, ht = 80 * HELPER;
    const stack = (pose) => layers(look, pose).map(file => abs(image(ART(file)).w(w).h(ht), 0, 0));
    return abs(div().id(`helper-${a.address}-${h.id}`).w(w).h(ht)
      .children([["workA", 1000, -999], ["workB", -999, 1000]].map(([pose, from, to]) =>
        abs(div().id(`helper-${pose}-${a.address}-${h.id}`).w(w).h(ht).children(stack(pose)), 0, 0)
          .loop("opacity", { from, to, period: WORK, easing: "linear" }))), HELPER_LEFT + k * HELPER_GAP, HELPER_TOP);
  }

  // A bumblebee looping lazily over a working gnome's bed.
  bee(id) {
    return [abs(image(ART("bee.svg")).id(id("bee")).w(14).h(12), 60, 80)
      .loop("left", { from: 64, to: 168, period: 3400 })
      .loop("top", { from: 70, to: 94, period: 1300 })];
  }

  effects(tool, status, i) {
    const id = (s) => `fx-${s}-${i}`;
    if (status === "working") {
      if (tool === "can") {
        // Water falling from the tipped can's spout onto the bed.
        return [...this.bee(id), ...[0, 1, 2].map(n => abs(image(ART("drop.svg")).id(id(`drop${n}`)).w(8).h(12), 92 + n * 4, 102)
          .loop("top", { from: 100 + n * 3, to: 116, period: 600 + n * 120, easing: "ease-in" })
          .loop("opacity", { from: 1, to: 0, period: 600 + n * 120, easing: "ease-in" }))];
      }
      // Dirt kicked up by each stroke.
      return [...this.bee(id), abs(image(ART("dirt.svg")).id(id("dirt")).w(22).h(11), 50, 136)
        .loop("top", { from: 138, to: 124, period: WORK, easing: "ease-out" })
        .loop("opacity", { from: 1, to: 0.1, period: WORK })];
    }
    if (status === "idle") {
      return [abs(div().id(id("zzz")).text_size(15).font_bold().text_color("#e6dfca"), 2, 50)
        .frames(["z", "z Z", "z Z z", ""], 650)
        .loop("top", { from: 54, to: 40, period: 2600 })];
    }
    if (status === "blocked") {
      // Each gnome starts at a different phrase, so neighbours don't say the same thing at once.
      const calls = [...CALLS.slice(i * 5 % CALLS.length), ...CALLS.slice(0, i * 5 % CALLS.length)];
      return [abs(div().id(id("call")).h(22).px(8).rounded(11).bg("#f6efe0").border_2().border_color("#d9534f")
        .flex().items_center().text_size(12).font_bold().text_color("#c8433f").whitespace_nowrap(), 58, 8)
        .frames(calls, 1500)
        .loop("top", { from: 8, to: 3, period: HOP })];
    }
    if (status === "done") {
      return [[52, 46, 900, 17], [86, 58, 1300, 12], [56, 88, 1100, 15]].map(([l, t, p, s], n) =>
        abs(image(ART("sparkle.svg")).id(id(`spark${n}`)).size(s), l, t)
          .loop("opacity", { from: 0.1, to: 1, period: p }));
    }
    return [];
  }

  plot(a, i, t) {
    const status = a.status in STATE_WORDS ? a.status : "idle";
    const look = lookOf(a.address, a.since);
    const name = gnomeName(a.address);
    const left = MARGIN + i * PLOT;
    const where = [a.space_name, a.tab_name].filter(Boolean).join(" / ");
    const vegetable = a.vegetable ?? vegetableOf(a.space, shared("space.colors"));
    const stack = (pose) => layers(look, pose, vegetable).map(file => abs(image(ART(file)).w(64 * GNOME).h(80 * GNOME), 0, 0));
    // Working and waving swap two whole poses with opposed, extremely steep opacity ramps; the clamped values flip
    // in well under a millisecond, so a ~30fps sample essentially never lands mid-fade and shows both half-faded.
    const swap = SWAPS[status];
    const sprite = swap
      ? [[swap[0], 1000, -999], [swap[1], -999, 1000]].map(([pose, from, to]) =>
        abs(div().id(`${pose}-${a.address}`).w(64 * GNOME).h(80 * GNOME).children(stack(pose)), 0, 0)
          .loop("opacity", { from, to, period: swap[2], easing: "linear" }))
      : stack(POSE[status]);
    const hop = status === "blocked";
    const helpers = a.helpers ?? this.helpers.get(a.address) ?? [];
    const extra = helpers.length - HELPERS_SHOWN;
    const tip = [name, where, helpers.length ? `${helpers.length} apprentice${helpers.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ");
    return div()
      .id(`plot-${a.address}`)
      .absolute().left(left).top(0).w(PLOT).h(HEIGHT)
      .cursor_pointer()
      .tooltip(tip)
      .on_click(() => run("agent.focus", { terminal: a.address }))
      .children(hut(`hut-${a.address}`, look.hat))
      .when(Boolean(a.space_name), el => el.child(sign(a.space_name)))
      // The mole comes up behind the bed's stone wall, clipped at the soil so it never shows below.
      .when(hop, el => el.child(abs(div().w(32).h(36).overflow_hidden(), 148, 80)
        .child(abs(image(ART("mole.svg")).id(`mole-${a.address}`).w(32).h(30), 0, 38)
          .loop("top", { from: 40, to: 6, period: 1900 }))))
      .child(abs(image(ART(`bed-${status}.svg`)).w(120 * BED).h(40 * BED), 38, 96))
      .when(a.focused, el => el.child(abs(div().w(72).h(14).rounded(7).border_2().border_color(t.accent).bg(t.accent + "33"), 10, 134)))
      .when(status === "idle", el => el.child(abs(image(ART("mushroom.svg")).w(124).h(142), 0, 2)))
      .when(hop, el => el.child(abs(div().id(`shadow-${a.address}`).h(8).rounded(4).bg("#0000004d"), 20, 137)
        .loop("width", { from: 50, to: 34, period: HOP }).loop("left", { from: 20, to: 28, period: HOP })))
      .child(abs(div().id(`gnome-${a.address}`).w(64 * GNOME).h(80 * GNOME).children(sprite), 0, GNOME_TOP)
        .when(hop, el => el.loop("top", { from: GNOME_TOP, to: GNOME_TOP - 11, period: HOP })))
      .children(helpers.slice(0, HELPERS_SHOWN).map((h, k) => this.apprentice(a, h, k, look.hat)))
      .when(extra > 0, el => el.child(abs(div().h(18).px(6).rounded(9).bg("#1b1d16cc").flex().items_center()
        .text_size(11).font_bold().text_color("#f3efe6").child(`+${extra}`), HELPER_LEFT + HELPERS_SHOWN * HELPER_GAP + 26, HELPER_TOP + 50)))
      .children(this.effects(look.tool, status, i))
      .child(abs(div().w(182).flex().justify_center(), 0, 152)
        .child(div().px(7).h(20).flex().items_center().gap(5).rounded(6).bg("#1b1d16cc")
          .text_size(11.5).whitespace_nowrap()
          .child(div().font_bold().text_color("#f3efe6").child(name))
          .child(div().text_color(t[status] ?? "#cfc8b8").child(STATE_WORDS[status]))));
  }

  render() {
    const t = theme();
    const list = props()?.demo ? DEMO : agents();
    const s = sky(this.hour);
    const inner = Math.max(this.width, MARGIN * 2 + list.length * PLOT);
    const tiles = Math.ceil(inner / TILE) + 1;

    const world = div().relative().h(HEIGHT).w(inner).flex_none()
      .children(Array.from({ length: tiles }, (_, n) => abs(image(ART("backdrop.svg")).w(TILE).h(HEIGHT), n * TILE, 0)))
      .when(s.night > 0, el => el.child(abs(div().w(inner).h(HEIGHT).bg("#0b1030").opacity(s.night), 0, 0)))
      .when(s.phase === "day", el => el.child(abs(image(ART("butterfly.svg")).id("butterfly").w(14).h(10), 0, 30)
        .loop("left", { from: 40, to: Math.max(200, inner - 60), period: 24000 })
        .loop("top", { from: 22, to: 44, period: 1800 })))
      .children(list.map((a, i) => this.plot(a, i, t)))
      .when(list.length === 0, el => el.child(abs(div().w(this.width).flex().justify_center(), 0, 142)
        .child(div().px(10).h(24).flex().items_center().rounded(6).bg("#1b1d16cc").text_size(12).text_color("#e6dfca")
          .child("The garden is quiet. Start an agent and a gnome will come to tend a bed."))));

    return div()
      .id("garden-root")
      .relative().size_full().overflow_hidden().bg(s.color)
      .on_size_change((size, cx) => { if (size.width !== this.width) { this.width = size.width; cx.notify(); } })
      .child(s.phase === "night"
        ? abs(div().size(22).rounded(11).bg("#f3efe6").opacity(0.9), 0, 12).left(Math.max(40, this.width - 60))
        : abs(div().size(26).rounded(13).bg(s.phase === "day" ? "#f6d86a" : "#f6a86a").opacity(0.95), 0, 10).left(Math.max(40, this.width - 64)))
      .child(div().id("garden-scroll").absolute().left(0).top(0).size_full().overflow_x_scroll().child(world));
  }
}
