#!/usr/bin/env node
// skald: helper CLI for the Skald plugin. Node 18+, no dependencies.
//
//   context                 project + brain context printed into skills before they run
//   next D|R|US             next free ID (decisions, requests, user stories of the current workstream)
//   init [--adopt] [--map k=v,...]   create a brain, or adopt an existing folder and map its folder names
//   connect --full|--restricted [--workstream name] [--check "cmd"]   connect the current repo
//   lint [--all]            brain checks (without --all: PostToolUse hook mode, reads stdin)
//   guard                   PreToolUse hook: keeps code agents out of sensitive brain folders
//   check-hook              SubagentStop hook for the implementer: runs the project's check command
//   mark-reviewed [--manual]  record that the reviewer passed the current commit (unlocks gh pr create)
//   doctor                  setup diagnostics
//
// The brain directory comes from --brain, CLAUDE_PLUGIN_OPTION_BRAIN_DIR or SKALD_BRAIN.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const README_LIMIT = 200; // a workstream README holds the current state only
const HOME_LIMIT = 150; // HOME holds only what matters now
const STATUSES = ["active", "superseded", "proposed"];
const DECISION_FIELDS = ["id", "title", "topic", "status", "date", "source"];
const DEFAULT_DIRS = {
  decisions: "decisions",
  index_file: "decisions/_index.md",
  meetings: "meetings",
  raw: "meetings/raw",
  requests_file: "requests/log.md",
  workstreams: "workstreams",
  people: "people",
  templates: "_templates",
  home: "HOME.md",
  glossary: "glossary.md",
};
const STATE_HEADING = /^#{1,6}\s*(current state|estado (atual|vigente)|estado actual)\b/i;
// Folders each agent must not touch. The main session and the scribe are not restricted here.
const BLOCKED = {
  planner: ["people", "meetings", "requests_file"],
  implementer: ["people", "meetings", "requests_file"],
  reviewer: ["people", "meetings", "requests_file"],
  closer: ["people", "meetings", "requests_file"],
  lookup: ["people", "raw"],
};

// ---------- helpers ----------

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const expand = (p) => String(p).replace(/^~(?=$|[\/\\])/, os.homedir());
const slash = (p) => String(p).replace(/\\/g, "/");
const norm = (p) => {
  const s = slash(p).replace(/\/+$/, "");
  return process.platform === "win32" ? s.toLowerCase() : s;
};
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

function brainDir() {
  const b = opt("--brain") || process.env.CLAUDE_PLUGIN_OPTION_BRAIN_DIR || process.env.SKALD_BRAIN;
  return b ? path.resolve(expand(b)) : null;
}

function brainConfig(brain) {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(brain, ".skald.json"), "utf8"));
    return { ...DEFAULT_DIRS, ...(cfg.dirs || {}) };
  } catch {
    return { ...DEFAULT_DIRS };
  }
}

const abs = (brain, dirs, key) => path.join(brain, dirs[key]);

function readStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

function frontmatter(text) {
  const m = String(text).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const k = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (k) fm[k[1]] = k[2].trim().replace(/^"(.*)"$/, "$1");
  }
  return fm;
}

function repoRoot(start) {
  let d = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(d, ".git"))) return d;
    const up = path.dirname(d);
    if (up === d) return null;
    d = up;
  }
}

function projectConfig(cwd) {
  const root = repoRoot(cwd);
  if (!root) return { root: null };
  try {
    return { root, ...JSON.parse(fs.readFileSync(path.join(root, ".claude", "skald.json"), "utf8")) };
  } catch {
    return { root };
  }
}

function sh(cmd, cwd) {
  try {
    return execSync(cmd, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const inside = (child, parent) => norm(child) === norm(parent) || norm(child).startsWith(norm(parent) + "/");

// ---------- next ID ----------

function maxNumber(texts, prefix) {
  let max = 0;
  const re = new RegExp(`\\b${prefix}-(\\d+)\\b`, "g");
  for (const t of texts) for (const m of String(t).matchAll(re)) max = Math.max(max, Number(m[1]));
  return max;
}

function nextId(brain, dirs, kind, workstream) {
  const fmt = (p, n) => `${p}-${String(n + 1).padStart(3, "0")}`;
  const list = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
  if (kind === "D") return fmt("D", maxNumber(list(abs(brain, dirs, "decisions")), "D"));
  if (kind === "R") {
    let t = "";
    try {
      t = fs.readFileSync(abs(brain, dirs, "requests_file"), "utf8");
    } catch {}
    // accept legacy prefixes too (e.g. P-012) so an adopted log keeps its numbering
    return fmt(dirs.request_prefix || "R", maxNumber([t], dirs.request_prefix || "R"));
  }
  if (kind === "US") {
    if (!workstream) return "(no workstream)";
    return fmt("US", maxNumber(list(path.join(abs(brain, dirs, "workstreams"), workstream, "specs", "stories")), "US"));
  }
  return "(unknown kind: use D, R or US)";
}

// ---------- lint ----------

function lintReadme(rel, text) {
  const errs = [];
  const blocks = text.split(/\r?\n/).filter((l) => STATE_HEADING.test(l));
  if (blocks.length > 1)
    errs.push(`${rel}: ${blocks.length} "Current state" sections. Keep one: rewrite it and move the old one to history.md.`);
  const n = text.split(/\r?\n/).length;
  if (n > README_LIMIT) errs.push(`${rel}: ${n} lines (limit ${README_LIMIT}). The README holds the current state only; move the rest to history.md.`);
  return errs;
}

function lintDecision(rel, text) {
  const fm = frontmatter(text);
  if (!fm) return [`${rel}: no frontmatter. Use the decision template.`];
  const errs = [];
  for (const f of DECISION_FIELDS) if (!fm[f]) errs.push(`${rel}: field "${f}" is empty or missing.`);
  if (fm.status && !STATUSES.includes(fm.status)) errs.push(`${rel}: status "${fm.status}" is invalid. Use: ${STATUSES.join(", ")}.`);
  if (fm.status === "superseded" && !fm.superseded_by) errs.push(`${rel}: status "superseded" requires "superseded_by".`);
  const id = path.basename(rel).match(/^(D-\d+)/);
  if (id && fm.id && fm.id !== id[1]) errs.push(`${rel}: id "${fm.id}" does not match the file name (${id[1]}).`);
  return errs;
}

function lintIndex(brain, dirs) {
  const dir = abs(brain, dirs, "decisions");
  if (!fs.existsSync(dir)) return [];
  const decisions = fs
    .readdirSync(dir)
    .filter((f) => /^D-\d+.*\.md$/.test(f))
    .map((f) => ({ id: f.match(/^(D-\d+)/)[1], status: (frontmatter(fs.readFileSync(path.join(dir, f), "utf8")) || {}).status }));
  if (!decisions.length) return [];
  let index;
  try {
    index = fs.readFileSync(abs(brain, dirs, "index_file"), "utf8");
  } catch {
    return [`${dirs.index_file} does not exist. Create it from the index template.`];
  }
  const listed = new Set([...index.matchAll(/\b(D-\d+)\b/g)].map((m) => m[1]));
  const errs = [];
  for (const d of decisions) {
    if (d.status === "active" && !listed.has(d.id)) errs.push(`${dirs.index_file}: ${d.id} is active but missing from the index.`);
    if (d.status !== "active" && listed.has(d.id)) errs.push(`${dirs.index_file}: ${d.id} is "${d.status || "no status"}" and must not be in the index.`);
  }
  for (const id of listed) if (!decisions.some((d) => d.id === id)) errs.push(`${dirs.index_file}: lists ${id}, but the file does not exist.`);
  return errs;
}

function lintFile(brain, dirs, file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return [];
  }
  const rel = slash(path.relative(brain, file));
  const ws = abs(brain, dirs, "workstreams");
  const dec = abs(brain, dirs, "decisions");
  if (norm(path.dirname(path.dirname(file))) === norm(ws) && /^readme\.md$/i.test(path.basename(file)) && !/^_template/i.test(path.basename(path.dirname(file))))
    return lintReadme(rel, text);
  if (norm(path.dirname(file)) === norm(dec) && /^D-\d+.*\.md$/i.test(path.basename(file))) return [...lintDecision(rel, text), ...lintIndex(brain, dirs)];
  if (norm(file) === norm(abs(brain, dirs, "index_file"))) return lintIndex(brain, dirs);
  if (norm(file) === norm(abs(brain, dirs, "home"))) {
    const n = text.split(/\r?\n/).length;
    return n > HOME_LIMIT ? [`${rel}: ${n} lines (limit ${HOME_LIMIT}). Keep only what matters now.`] : [];
  }
  return [];
}

function lintAll(brain, dirs) {
  const errs = [];
  const ws = abs(brain, dirs, "workstreams");
  if (fs.existsSync(ws))
    for (const w of fs.readdirSync(ws)) {
      const f = path.join(ws, w, "README.md");
      if (fs.existsSync(f)) errs.push(...lintFile(brain, dirs, f));
    }
  const dec = abs(brain, dirs, "decisions");
  if (fs.existsSync(dec))
    for (const f of fs.readdirSync(dec))
      if (/^D-\d+.*\.md$/.test(f)) errs.push(...lintDecision(`${dirs.decisions}/${f}`, fs.readFileSync(path.join(dec, f), "utf8")));
  errs.push(...lintIndex(brain, dirs));
  errs.push(...lintFile(brain, dirs, abs(brain, dirs, "home")));
  return [...new Set(errs)];
}

// ---------- commands ----------

function cmdContext() {
  const brain = brainDir();
  const lines = [];
  if (!brain || !fs.existsSync(brain)) {
    console.log(`Brain: not configured or not found (${brain || "empty"}). Set brain_dir in /plugin → skald → configure, then run /skald:init.`);
    return;
  }
  const dirs = brainConfig(brain);
  const cwd = process.cwd();
  const cfg = projectConfig(cwd);
  lines.push(`Brain: ${slash(brain)}`, `Today: ${today()}`);
  lines.push(
    `Paths: decisions=${dirs.decisions} · index=${dirs.index_file} · meetings=${dirs.meetings} · raw=${dirs.raw} · requests=${dirs.requests_file} · workstreams=${dirs.workstreams} · people=${dirs.people} · templates=${dirs.templates} · home=${dirs.home} · glossary=${dirs.glossary}`
  );
  if (inside(cwd, brain)) lines.push("Location: inside the brain");
  else if (!cfg.root) lines.push("Location: not in a git repository");
  else if (!cfg.mode) lines.push(`Project: ${path.basename(cfg.root)} (not connected; run /skald:connect)`);
  else {
    const wsPath = path.join(abs(brain, dirs, "workstreams"), cfg.workstream);
    lines.push(`Project: ${path.basename(cfg.root)} · mode ${cfg.mode}`);
    lines.push(`Workstream: ${cfg.workstream} (${slash(wsPath)}) · exists: ${fs.existsSync(wsPath) ? "yes" : "no"}`);
    lines.push(`Check command: ${cfg.check || "not set"}`);
    lines.push(`Branch: ${sh("git rev-parse --abbrev-ref HEAD", cfg.root) || "?"} · uncommitted changes: ${(sh("git status --short", cfg.root) || "").split("\n").filter(Boolean).length}`);
  }
  lines.push(`Next IDs: ${nextId(brain, dirs, "D")} · ${nextId(brain, dirs, "R")}${cfg.workstream ? " · " + nextId(brain, dirs, "US", cfg.workstream) : ""}`);
  console.log(lines.join("\n"));
}

function cmdNext() {
  const brain = brainDir() || fail("No brain configured.");
  const cfg = projectConfig(process.cwd());
  console.log(nextId(brain, brainConfig(brain), args[1], args[2] && !args[2].startsWith("--") ? args[2] : cfg.workstream));
}

function cmdInit() {
  const brain = brainDir() || fail("No brain configured. Set brain_dir in the plugin options or pass --brain.");
  fs.mkdirSync(brain, { recursive: true });
  const cfgFile = path.join(brain, ".skald.json");
  const cfg = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {};
  cfg.dirs ||= {};
  for (const pair of (opt("--map") || "").split(",").filter(Boolean)) {
    const [k, v] = pair.split("=");
    if (!(k in DEFAULT_DIRS) && k !== "request_prefix") fail(`Unknown key "${k}". Keys: ${Object.keys(DEFAULT_DIRS).join(", ")}, request_prefix`);
    cfg.dirs[k] = v;
  }
  fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + "\n");
  const dirs = brainConfig(brain);
  const done = [];
  for (const key of ["decisions", "meetings", "raw", "workstreams", "people", "templates"]) {
    const d = abs(brain, dirs, key);
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
      done.push(`created ${dirs[key]}/`);
    }
  }
  const tplSrc = path.join(PLUGIN_ROOT, "templates");
  for (const f of fs.readdirSync(tplSrc)) {
    const to = path.join(abs(brain, dirs, "templates"), f);
    if (!fs.existsSync(to)) {
      fs.copyFileSync(path.join(tplSrc, f), to);
      done.push(`added ${dirs.templates}/${f}`);
    }
  }
  const seed = [
    ["index_file", "_index.md"],
    ["home", "HOME.md"],
    ["requests_file", "requests-log.md"],
    ["glossary", "glossary.md"],
  ];
  if (!flag("--adopt"))
    for (const [key, tpl] of seed) {
      const to = abs(brain, dirs, key);
      if (!fs.existsSync(to)) {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(path.join(tplSrc, tpl), to);
        done.push(`created ${dirs[key]}`);
      }
    }
  const claudeMd = path.join(brain, "CLAUDE.md");
  if (!fs.existsSync(claudeMd)) {
    fs.copyFileSync(path.join(tplSrc, "brain-CLAUDE.md"), claudeMd);
    done.push("created CLAUDE.md");
  } else done.push("CLAUDE.md exists: compare it with _templates/brain-CLAUDE.md and merge the sections you want");
  const gi = path.join(brain, ".gitignore");
  if (!fs.existsSync(gi)) {
    fs.writeFileSync(gi, "**/local/\n*.log\n*.pid\n.DS_Store\n");
    done.push("created .gitignore");
  }
  if (!fs.existsSync(path.join(brain, ".git"))) {
    if (sh("git init", brain) !== "" || fs.existsSync(path.join(brain, ".git"))) done.push("git init (local only; do not add a remote)");
  }
  console.log(`Brain: ${slash(brain)}\n` + done.map((d) => `- ${d}`).join("\n"));
  const lint = lintAll(brain, dirs);
  if (lint.length) console.log(`\nLint found ${lint.length} issue(s); run /skald:weekly-review to see them.`);
}

function cmdConnect() {
  const brain = brainDir() || fail("No brain configured. Set brain_dir in the plugin options.");
  const mode = flag("--full") ? "full" : flag("--restricted") ? "restricted" : null;
  if (!mode) fail("Choose a mode: --full (your own projects) or --restricted (shared/company repositories).");
  const root = repoRoot(process.cwd()) || fail("Run this inside a git repository.");
  const dirs = brainConfig(brain);
  const home = slash(os.homedir());
  const b = slash(brain);
  const rule = (rel) => {
    const t = `${b}/${rel}`;
    if (t.toLowerCase().startsWith(home.toLowerCase() + "/")) return `~/${t.slice(home.length + 1)}`;
    if (/^[A-Za-z]:\//.test(t)) return `//${t[0].toLowerCase()}${t.slice(2)}`;
    return `/${t}`;
  };
  const readJson = (f) => {
    if (!fs.existsSync(f)) return {};
    try {
      return JSON.parse(fs.readFileSync(f, "utf8"));
    } catch {
      fail(`${f} is not valid JSON. Fix it and run again.`);
    }
  };
  const SETTINGS = path.join(root, ".claude", "settings.local.json");
  const s = readJson(SETTINGS);
  s.permissions ||= {};
  const denyRules = sensitive(dirs, ["people", "meetings", "requests_file"]).map((d) => `Read(${rule(d)}/**)`);
  const sensitiveSet = new Set(denyRules);
  s.permissions.additionalDirectories = (s.permissions.additionalDirectories || []).filter((d) => !inside(d, brain));
  s.permissions.deny = (s.permissions.deny || []).filter((r) => !sensitiveSet.has(r));
  if (mode === "full") s.permissions.additionalDirectories.push(b);
  else {
    s.permissions.additionalDirectories.push(...[dirs.decisions, dirs.workstreams, dirs.templates].map((d) => `${b}/${d}`));
    s.permissions.deny.push(...denyRules);
  }
  if (!s.permissions.deny.length) delete s.permissions.deny;
  const PROJECT = path.join(root, ".claude", "skald.json");
  const prev = readJson(PROJECT);
  const cfg = { mode, workstream: opt("--workstream") || prev.workstream || path.basename(root), check: opt("--check") ?? prev.check ?? "" };
  fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
  fs.writeFileSync(SETTINGS, JSON.stringify(s, null, 2) + "\n");
  fs.writeFileSync(PROJECT, JSON.stringify(cfg, null, 2) + "\n");
  const exclude = path.join(root, ".git", "info", "exclude");
  fs.mkdirSync(path.dirname(exclude), { recursive: true });
  let ex = fs.existsSync(exclude) ? fs.readFileSync(exclude, "utf8") : "";
  for (const line of [".claude/settings.local.json", ".claude/skald.json"])
    if (!ex.split(/\r?\n/).includes(line)) ex += (ex && !ex.endsWith("\n") ? "\n" : "") + line + "\n";
  fs.writeFileSync(exclude, ex);
  const wsExists = fs.existsSync(path.join(abs(brain, dirs, "workstreams"), cfg.workstream));
  console.log(
    [
      `Connected: ${slash(root)}`,
      `- mode: ${mode}`,
      `- workstream: ${cfg.workstream}${wsExists ? "" : " (does not exist yet; /skald:intake creates it)"}`,
      `- check: ${cfg.check || "not set (the implementer finishes without an automatic check)"}`,
      mode === "restricted" ? `- denied for the whole session: ${denyRules.join(", ")}` : "- code agents are kept out of people, meetings and requests by the guard hook",
      "Nothing was committed: both files are in .git/info/exclude. Restart Claude Code so the new permissions load.",
    ].join("\n")
  );
}

function cmdLint() {
  const brain = brainDir();
  if (!brain || !fs.existsSync(brain)) process.exit(0);
  const dirs = brainConfig(brain);
  if (flag("--all")) {
    const errs = lintAll(brain, dirs);
    console.log(errs.length ? `Brain lint: ${errs.length} issue(s):\n` + errs.map((e) => `- ${e}`).join("\n") : "Brain lint: no issues.");
    process.exit(errs.length ? 1 : 0);
  }
  const file = readStdin()?.tool_input?.file_path;
  if (!file || !inside(path.resolve(file), brain)) process.exit(0);
  const errs = lintFile(brain, dirs, path.resolve(file));
  if (!errs.length) process.exit(0);
  console.error("Brain lint (if you are still completing this change in another file, finish and it will be checked again):\n" + errs.map((e) => `- ${e}`).join("\n"));
  process.exit(2);
}

// Relative brain paths behind each key. The requests log also blocks its folder when it has one.
function sensitive(dirs, keys) {
  const out = [];
  for (const k of keys) {
    if (k === "requests_file") {
      const folder = path.dirname(dirs.requests_file);
      out.push(folder !== "." ? folder : dirs.requests_file);
    } else out.push(dirs[k]);
  }
  return [...new Set(out.map(slash))];
}

// Patterns that look like real credentials. Placeholders and env lookups are ignored.
const SECRET_PATTERNS = [
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["private key", /-----BEGIN (RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["Anthropic API key", /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ["API key (sk-)", /\bsk-(proj-)?[A-Za-z0-9_-]{32,}/],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["hardcoded credential", /\b(password|passwd|secret|api[_-]?key|access[_-]?token)\b["']?\s*[:=]\s*["']([^"'\s]{8,})["']/i],
];
const PLACEHOLDER = /example|changeme|change-me|placeholder|your[_-]|xxx|\*\*\*|<[^>]*>|\$\{|process\.env|os\.environ|getenv|dummy|fake|test/i;

function findSecret(file, content) {
  if (!content) return null;
  const base = path.basename(String(file || ""));
  if (/^\.env/.test(base) || /\.(example|sample|template)$/i.test(base)) return null;
  for (const [kind, re] of SECRET_PATTERNS) {
    const m = String(content).match(re);
    if (m && !PLACEHOLDER.test(m[2] || m[0])) return kind;
  }
  return null;
}

function gitDir(cwd) {
  const d = sh("git rev-parse --git-dir", cwd);
  return d ? path.resolve(cwd, d) : null;
}

function deny(reason) {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
  process.exit(0);
}

function cmdGuard() {
  const input = readStdin();
  const cwd = input.cwd || process.cwd();
  const ti = input.tool_input || {};
  const tool = input.tool_name || "";

  // 1. secrets, for every agent and the main session
  if (/^(Write|Edit|NotebookEdit)$/.test(tool) || ti.content || ti.new_string) {
    const kind = findSecret(ti.file_path || ti.notebook_path, ti.content ?? ti.new_string ?? ti.new_source);
    if (kind) deny(`This looks like a real ${kind} written into ${ti.file_path || "a file"}. Read it from an environment variable or a .env file that is not committed.`);
  }

  // 2. pull requests only for commits the reviewer passed, in connected repositories
  if (typeof ti.command === "string" && /\b(gh\s+pr\s+create|glab\s+mr\s+create)\b/.test(ti.command)) {
    const cfg = projectConfig(cwd);
    if (cfg.mode) {
      const head = sh("git rev-parse HEAD", cfg.root);
      const gd = gitDir(cfg.root);
      let reviewed = "";
      try {
        reviewed = fs.readFileSync(path.join(gd, "skald-reviewed"), "utf8");
      } catch {}
      if (head && !reviewed.split(/\r?\n/).some((l) => l.startsWith(head)))
        deny(`The reviewer has not passed commit ${head.slice(0, 7)}. Run /skald:build so the skald:reviewer checks it. If you reviewed it yourself, record that with: node "${slash(path.join(PLUGIN_ROOT, "scripts", "skald.mjs"))}" mark-reviewed --manual`);
    }
  }

  // 3. code agents stay out of sensitive brain folders
  const agent = String(input.agent_type || "").replace(/^.*:/, "");
  const keys = BLOCKED[agent];
  const brain = brainDir();
  if (!keys || !brain) process.exit(0);
  const dirs = brainConfig(brain);
  const forbidden = sensitive(dirs, keys).map((r) => path.join(brain, r));
  const targets = [ti.file_path, ti.path, ti.notebook_path].filter(Boolean).map((p) => path.resolve(cwd, expand(p)));
  if (ti.pattern && /[\\/]/.test(ti.pattern)) targets.push(path.resolve(ti.path ? path.resolve(cwd, expand(ti.path)) : cwd, expand(ti.pattern)));
  let hit = targets.some((t) => forbidden.some((f) => inside(t, f)));
  if (!hit && typeof ti.command === "string") {
    const cmd = norm(ti.command.replace(/~(?=\/)/g, slash(os.homedir())));
    hit = forbidden.some((f) => cmd.includes(norm(f)));
  }
  if (hit) deny(`The ${agent} agent has no access to ${sensitive(dirs, keys).join(", ")} in the brain. Use what came in the task or ask the user.`);
  process.exit(0);
}

function cmdMarkReviewed() {
  const cfg = projectConfig(process.cwd());
  if (!cfg.root) fail("Run this inside a git repository.");
  const head = sh("git rev-parse HEAD", cfg.root) || fail("No commit to mark.");
  const file = path.join(gitDir(cfg.root), "skald-reviewed");
  fs.appendFileSync(file, `${head} ${new Date().toISOString()} ${flag("--manual") ? "manual" : "reviewer"}\n`);
  console.log(`Recorded: ${head.slice(0, 7)} ${flag("--manual") ? "(manual review)" : "passed the reviewer"}.`);
}

function cmdDoctor() {
  const rows = [];
  const add = (status, what, detail = "") => rows.push(`${status.padEnd(4)}  ${what}${detail ? " · " + detail : ""}`);
  const major = Number(process.versions.node.split(".")[0]);
  add(major >= 18 ? "OK" : "FAIL", `Node ${process.versions.node}`, major >= 18 ? "" : "Skald needs Node 18 or newer");
  const brain = brainDir();
  if (!brain) add("FAIL", "Brain folder", "not set: /plugin → skald → configure → Brain folder");
  else if (!fs.existsSync(brain)) add("FAIL", "Brain folder", `${slash(brain)} does not exist: run /skald:init`);
  else {
    add("OK", "Brain folder", slash(brain));
    const dirs = brainConfig(brain);
    add(fs.existsSync(path.join(brain, ".skald.json")) ? "OK" : "WARN", ".skald.json", fs.existsSync(path.join(brain, ".skald.json")) ? "" : "missing: run /skald:init (or --adopt)");
    for (const k of ["decisions", "meetings", "workstreams", "templates"])
      add(fs.existsSync(abs(brain, dirs, k)) ? "OK" : "WARN", `folder ${dirs[k]}`, fs.existsSync(abs(brain, dirs, k)) ? "" : "missing");
    for (const k of ["index_file", "glossary", "requests_file"])
      add(fs.existsSync(abs(brain, dirs, k)) ? "OK" : "WARN", `file ${dirs[k]}`, fs.existsSync(abs(brain, dirs, k)) ? "" : "missing; agents will create it when needed");
    if (!fs.existsSync(path.join(brain, ".git"))) add("WARN", "brain git", "not a git repository: run git init in the brain (no remote)");
    else {
      const remotes = sh("git remote", brain);
      add(remotes ? "FAIL" : "OK", "brain git", remotes ? `has a remote (${remotes.split("\n").join(", ")}): the brain must stay local` : "local only");
    }
    const lint = lintAll(brain, dirs);
    add(lint.length ? "WARN" : "OK", "brain lint", lint.length ? `${lint.length} issue(s): run /skald:weekly-review` : "");
  }
  const cfg = projectConfig(process.cwd());
  if (cfg.root) {
    add(cfg.mode ? "OK" : "WARN", `project ${path.basename(cfg.root)}`, cfg.mode ? `mode ${cfg.mode}, workstream ${cfg.workstream}` : "not connected: /skald:connect");
    if (cfg.mode) add(cfg.check ? "OK" : "WARN", "check command", cfg.check || "not set: /skald:connect --check \"...\"");
  } else add("INFO", "project", "not in a git repository");
  const ghv = sh("gh --version", process.cwd());
  if (!ghv) add("WARN", "GitHub CLI", "not installed: /skald:build cannot open pull requests");
  else {
    let authed = true;
    try {
      execSync("gh auth status", { stdio: "ignore" });
    } catch {
      authed = false;
    }
    add(authed ? "OK" : "WARN", "GitHub CLI", authed ? ghv.split("\n")[0] : "not logged in: run gh auth login");
  }
  add("INFO", "plugin", slash(PLUGIN_ROOT));
  console.log(rows.join("\n"));
}

function cmdCheckHook() {
  const input = readStdin();
  const cfg = projectConfig(input.cwd || process.cwd());
  if (!cfg.check) process.exit(0);
  try {
    execSync(cfg.check, { cwd: cfg.root, stdio: ["ignore", "pipe", "pipe"], timeout: 9 * 60 * 1000 });
    process.exit(0);
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim().split(/\r?\n/).slice(-60).join("\n");
    console.error(`The project check failed (${cfg.check}). Fix it before finishing.\n${out}`);
    process.exit(2);
  }
}

const commands = { context: cmdContext, next: cmdNext, init: cmdInit, connect: cmdConnect, lint: cmdLint, guard: cmdGuard, "check-hook": cmdCheckHook, "mark-reviewed": cmdMarkReviewed, doctor: cmdDoctor };
const run = commands[args[0]];
if (!run) fail("Usage: skald.mjs context | next D|R|US [workstream] | init [--adopt] [--map k=v,...] | connect --full|--restricted [--workstream w] [--check cmd] | lint [--all] | guard | check-hook | mark-reviewed [--manual] | doctor  (all accept --brain <dir>)");
run();
