// Claude Code hook: records the subagents each Herdr terminal's agent is running, so the garden can draw an
// apprentice gnome beside it for each one. Register it for SubagentStart, SubagentStop, SessionStart and SessionEnd.
// Writes ~/.local/state/gnome-garden/<HC_TERMINAL_ID>/<agent_id> per running subagent, and a summary
// <HC_TERMINAL_ID>.json ({ helpers: [{ id, type, since }] }) that garden.js reads. Outside Herdr it does nothing.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const term = process.env.HC_TERMINAL_ID;
if (!term || !/^[\w.-]+$/.test(term)) process.exit(0);
let raw = "";
for await (const chunk of process.stdin) raw += chunk;
let ev;
try { ev = JSON.parse(raw); } catch { process.exit(0); }
process.stdout.write('{"async": true}\n');

const dir = path.join(os.homedir(), ".local", "state", "gnome-garden");
const own = path.join(dir, term);
const id = String(ev.agent_id ?? "").replace(/[^\w.-]/g, "_");
fs.mkdirSync(own, { recursive: true });

switch (ev.hook_event_name) {
  case "SubagentStart":
    if (id) fs.writeFileSync(path.join(own, id), JSON.stringify({ type: ev.agent_type ?? "", since: Date.now() }));
    break;
  case "SubagentStop":
    if (id) fs.rmSync(path.join(own, id), { force: true });
    break;
  case "SessionStart":
  case "SessionEnd":
    // A new or ended session in this terminal: nothing from before is still running.
    if (id) process.exit(0);
    for (const f of fs.readdirSync(own)) fs.rmSync(path.join(own, f), { force: true });
    break;
  default:
    process.exit(0);
}

// Parallel subagents start at once, so another hook may change the folder while this one writes the summary;
// write until the summary matches what is in the folder.
const list = () => fs.readdirSync(own).map(f => {
  try { return { id: f, ...JSON.parse(fs.readFileSync(path.join(own, f), "utf8")) }; } catch { return null; }
}).filter(Boolean).sort((a, b) => a.since - b.since);
for (let n = 0; n < 3; n++) {
  const helpers = list();
  const tmp = path.join(dir, `${term}.json.${process.pid}`);
  fs.writeFileSync(tmp, JSON.stringify({ helpers }));
  fs.renameSync(tmp, path.join(dir, `${term}.json`));
  if (JSON.stringify(list()) === JSON.stringify(helpers)) break;
}
