#!/usr/bin/env node
// Static checks for the plugin itself. Run before every commit: node scripts/lint-plugin.mjs
// Catches the mistakes that make Claude Code silently drop a skill's or agent's settings.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const err = (file, msg) => errors.push(`${path.relative(ROOT, file)}: ${msg}`);

function frontmatter(file) {
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    err(file, "missing frontmatter");
    return { fm: {}, body: text };
  }
  const fm = {};
  let lastKey = null;
  for (const line of m[1].split("\n")) {
    if (/^\s+-\s/.test(line) && lastKey) {
      (fm[lastKey] = Array.isArray(fm[lastKey]) ? fm[lastKey] : []).push(line.replace(/^\s+-\s+/, "").trim());
      continue;
    }
    if (/^\s/.test(line)) continue; // nested mappings (e.g. hooks) are not used in plugin agents
    const k = line.match(/^([A-Za-z-]+):\s?(.*)$/);
    if (!k) {
      err(file, `unparseable frontmatter line: ${line}`);
      continue;
    }
    lastKey = k[1];
    const v = k[2];
    // YAML pitfalls that make the whole frontmatter fail to parse, or turn a string into a list
    if (v && !/^["']/.test(v) && (/: /.test(v) || /^[\[{&*!|>%@`#]/.test(v)))
      err(file, `value of "${k[1]}" must be quoted (contains ": " or starts with a YAML special character)`);
    fm[k[1]] = v.replace(/^"(.*)"$/, "$1");
  }
  return { fm, body: text.slice(m[0].length) };
}

// ---------- JSON files ----------
for (const f of [".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", "hooks/hooks.json"]) {
  try {
    JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  } catch (e) {
    err(path.join(ROOT, f), `invalid JSON: ${e.message}`);
  }
}
const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin/plugin.json"), "utf8"));
const NS = plugin.name;

// ---------- agents ----------
const agents = new Set();
for (const f of fs.readdirSync(path.join(ROOT, "agents")).filter((f) => f.endsWith(".md"))) {
  const file = path.join(ROOT, "agents", f);
  const { fm } = frontmatter(file);
  if (fm.name !== f.replace(/\.md$/, "")) err(file, `name "${fm.name}" must match the file name`);
  if (!fm.description) err(file, "description is required");
  for (const ignored of ["hooks", "mcpServers", "permissionMode"])
    if (ignored in fm) err(file, `"${ignored}" is ignored for plugin agents; use hooks/hooks.json or the skill instead`);
  for (const s of [].concat(fm.skills || [])) if (!s.startsWith(`${NS}:`)) err(file, `preloaded skill "${s}" must be namespaced as ${NS}:<name>`);
  agents.add(fm.name);
}

// ---------- skills ----------
const skills = new Set();
for (const d of fs.readdirSync(path.join(ROOT, "skills"))) {
  const file = path.join(ROOT, "skills", d, "SKILL.md");
  if (!fs.existsSync(file)) {
    err(path.join(ROOT, "skills", d), "missing SKILL.md");
    continue;
  }
  const { fm, body } = frontmatter(file);
  if (fm.name !== d) err(file, `name "${fm.name}" must match the folder name`);
  if (!fm.description) err(file, "description is required");
  if (body.split("\n").length > 500) err(file, "SKILL.md over 500 lines: move detail to a supporting file");
  for (const m of body.matchAll(new RegExp(`\`${NS}:([a-z-]+)\``, "g"))) if (!fs.existsSync(path.join(ROOT, "agents", `${m[1]}.md`))) err(file, `references unknown agent ${NS}:${m[1]}`);
  if (fm.agent && !fs.existsSync(path.join(ROOT, "agents", `${fm.agent.replace(`${NS}:`, "")}.md`))) err(file, `agent "${fm.agent}" does not exist`);
  for (const m of body.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w.-]+)/g)) if (!fs.existsSync(path.join(ROOT, "skills", d, m[1]))) err(file, `references missing file ${m[1]}`);
  skills.add(d);
}
for (const f of fs.readdirSync(path.join(ROOT, "agents"))) {
  const { fm } = frontmatter(path.join(ROOT, "agents", f));
  for (const s of [].concat(fm.skills || [])) if (!skills.has(s.replace(`${NS}:`, ""))) err(path.join(ROOT, "agents", f), `preloaded skill "${s}" does not exist`);
}

// ---------- hooks ----------
const hooks = JSON.parse(fs.readFileSync(path.join(ROOT, "hooks/hooks.json"), "utf8")).hooks || {};
for (const [event, groups] of Object.entries(hooks))
  for (const g of groups)
    for (const h of g.hooks || []) {
      const m = String(h.command).match(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/);
      if (m && !fs.existsSync(path.join(ROOT, m[1]))) err(path.join(ROOT, "hooks/hooks.json"), `${event} runs missing file ${m[1]}`);
      const ag = String(g.matcher || "").match(new RegExp(`${NS}:([a-z-]+)`));
      if (ag && !agents.has(ag[1])) err(path.join(ROOT, "hooks/hooks.json"), `${event} matcher names unknown agent ${ag[1]}`);
    }

if (errors.length) {
  console.error(`Plugin lint: ${errors.length} problem(s)\n` + errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
console.log(`Plugin lint: ok (${agents.size} agents, ${skills.size} skills)`);
