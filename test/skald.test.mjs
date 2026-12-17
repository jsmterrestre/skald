// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "scripts", "skald.mjs");

function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `skald-${prefix}-`));
}

function run(args, { brain, cwd, input } = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd: cwd || ROOT,
    input: input === undefined ? "" : typeof input === "string" ? input : JSON.stringify(input),
    env: { ...process.env, SKALD_BRAIN: brain || "", CLAUDE_PLUGIN_OPTION_BRAIN_DIR: "" },
    encoding: "utf8",
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

function exampleBrain() {
  const dir = tmp("brain");
  fs.cpSync(path.join(ROOT, "example", "brain"), dir, { recursive: true });
  return dir;
}

function gitRepo(name) {
  const dir = path.join(tmp("repo"), name);
  fs.mkdirSync(dir, { recursive: true });
  execSync("git init -q", { cwd: dir });
  return dir;
}

const denied = (r) => r.out.includes('"permissionDecision":"deny"');

test("the example brain passes the lint", () => {
  const r = run(["lint", "--all"], { brain: exampleBrain() });
  assert.equal(r.code, 0, r.out);
});

test("next IDs follow what is already in the brain", () => {
  const brain = exampleBrain();
  assert.equal(run(["next", "D"], { brain }).out.trim(), "D-003");
  assert.equal(run(["next", "R"], { brain }).out.trim(), "R-003");
  assert.equal(run(["next", "US", "online-orders"], { brain }).out.trim(), "US-002");
});

test("init creates a new brain and is idempotent", () => {
  const brain = path.join(tmp("new"), "brain");
  const first = run(["init"], { brain });
  assert.equal(first.code, 0, first.err);
  for (const f of ["decisions/_index.md", "HOME.md", "requests/log.md", "CLAUDE.md", "_templates/decision.md", ".skald.json"])
    assert.ok(fs.existsSync(path.join(brain, f)), `missing ${f}`);
  const second = run(["init"], { brain });
  assert.equal(second.code, 0);
  assert.doesNotMatch(second.out, /created decisions/);
});

test("init --adopt maps existing folders and creates no seed files", () => {
  const brain = tmp("adopt");
  fs.mkdirSync(path.join(brain, "topicos"));
  fs.mkdirSync(path.join(brain, "pedidos"));
  fs.writeFileSync(path.join(brain, "pedidos", "registro.md"), "### P-110 · x\n");
  fs.writeFileSync(path.join(brain, "CLAUDE.md"), "mine\n");
  const r = run(["init", "--adopt", "--map", "workstreams=topicos,requests_file=pedidos/registro.md,raw=meetings/brutas,request_prefix=P"], { brain });
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(path.join(brain, "CLAUDE.md"), "utf8"), "mine\n");
  assert.ok(!fs.existsSync(path.join(brain, "HOME.md")));
  assert.equal(run(["next", "R"], { brain }).out.trim(), "P-111");
});

test("lint hook blocks a README with two state sections", () => {
  const brain = exampleBrain();
  const file = path.join(brain, "workstreams", "online-orders", "README.md");
  fs.appendFileSync(file, "\n## Current state\nagain\n");
  const r = run(["lint"], { brain, input: { tool_input: { file_path: file } } });
  assert.equal(r.code, 2);
  assert.match(r.err, /2 "Current state" sections/);
});

test("lint hook catches an index out of sync and a superseded decision without a pointer", () => {
  const brain = exampleBrain();
  const d1 = path.join(brain, "decisions", "D-001-pickup-slots-30-min.md");
  fs.writeFileSync(d1, fs.readFileSync(d1, "utf8").replace("superseded_by: D-002", "superseded_by:"));
  fs.appendFileSync(path.join(brain, "decisions", "_index.md"), "- [D-001](D-001-pickup-slots-30-min.md)\n");
  const r = run(["lint"], { brain, input: { tool_input: { file_path: d1 } } });
  assert.equal(r.code, 2);
  assert.match(r.err, /requires "superseded_by"/);
  assert.match(r.err, /D-001 is "superseded" and must not be in the index/);
});

test("lint hook ignores files outside the brain", () => {
  const r = run(["lint"], { brain: exampleBrain(), input: { tool_input: { file_path: "/tmp/elsewhere/README.md" } } });
  assert.equal(r.code, 0);
});

test("guard keeps code agents out of sensitive folders, by agent", () => {
  const brain = exampleBrain();
  const ask = (agent_type, tool_input) => run(["guard"], { brain, input: { agent_type, cwd: ROOT, tool_input } });
  assert.ok(denied(ask("skald:implementer", { file_path: path.join(brain, "people", "dana.md") })));
  assert.ok(denied(ask("skald:reviewer", { pattern: "x", path: path.join(brain, "meetings") })));
  assert.ok(denied(ask("skald:closer", { command: `cat ${path.join(brain, "requests", "log.md")}` })));
  assert.ok(denied(ask("skald:planner", { pattern: `${brain}/people/**` })));
  assert.ok(denied(ask("skald:lookup", { file_path: path.join(brain, "meetings", "raw", "a.txt") })));
  assert.ok(!denied(ask("skald:lookup", { file_path: path.join(brain, "requests", "log.md") })));
  assert.ok(!denied(ask("skald:implementer", { file_path: path.join(brain, "decisions", "_index.md") })));
  assert.ok(!denied(ask("skald:scribe", { file_path: path.join(brain, "people", "dana.md") })));
  assert.ok(!denied(ask(undefined, { file_path: path.join(brain, "people", "dana.md") })));
});

test("guard follows an adopted folder map", () => {
  const brain = tmp("adopt-guard");
  fs.mkdirSync(path.join(brain, "pedidos"));
  run(["init", "--adopt", "--map", "requests_file=pedidos/registro.md"], { brain });
  const r = run(["guard"], { brain, input: { agent_type: "skald:implementer", cwd: ROOT, tool_input: { file_path: path.join(brain, "pedidos", "registro.md") } } });
  assert.ok(denied(r));
});

test("connect writes local-only config and switches modes cleanly", () => {
  const brain = exampleBrain();
  const repo = gitRepo("bakery-app");
  assert.equal(run(["connect"], { brain, cwd: repo }).code, 1);
  let r = run(["connect", "--restricted", "--check", "exit 0"], { brain, cwd: repo });
  assert.equal(r.code, 0, r.err);
  let s = JSON.parse(fs.readFileSync(path.join(repo, ".claude", "settings.local.json"), "utf8"));
  assert.equal(s.permissions.deny.length, 3);
  assert.equal(s.permissions.additionalDirectories.length, 3);
  r = run(["connect", "--full", "--workstream", "online-orders"], { brain, cwd: repo });
  s = JSON.parse(fs.readFileSync(path.join(repo, ".claude", "settings.local.json"), "utf8"));
  assert.equal(s.permissions.deny, undefined);
  assert.deepEqual(s.permissions.additionalDirectories, [brain.replace(/\\/g, "/")]);
  const cfg = JSON.parse(fs.readFileSync(path.join(repo, ".claude", "skald.json"), "utf8"));
  assert.deepEqual(cfg, { mode: "full", workstream: "online-orders", check: "exit 0" });
  const exclude = fs.readFileSync(path.join(repo, ".git", "info", "exclude"), "utf8");
  assert.match(exclude, /\.claude\/settings\.local\.json/);
  assert.match(exclude, /\.claude\/skald\.json/);
  assert.match(run(["context"], { brain, cwd: repo }).out, /Workstream: online-orders .* exists: yes/);
});

test("check-hook passes, fails with output, and ignores unconnected repos", () => {
  const brain = exampleBrain();
  const repo = gitRepo("checked");
  run(["connect", "--full", "--check", "exit 0"], { brain, cwd: repo });
  assert.equal(run(["check-hook"], { brain, input: { cwd: repo } }).code, 0);
  run(["connect", "--full", "--check", `node -e "console.error('broken test'); process.exit(1)"`], { brain, cwd: repo });
  const r = run(["check-hook"], { brain, input: { cwd: repo } });
  assert.equal(r.code, 2);
  assert.match(r.err, /broken test/);
  assert.equal(run(["check-hook"], { brain, input: { cwd: os.tmpdir() } }).code, 0);
});

test("guard blocks real-looking secrets for everyone, but not placeholders or .env files", () => {
  const brain = exampleBrain();
  const w = (file_path, content) => run(["guard"], { brain, input: { tool_name: "Write", cwd: ROOT, tool_input: { file_path, content } } });
  const aws = "AKIA" + "ABCDEFGHIJKLMNOP";
  assert.ok(denied(w("src/config.ts", `const key = "${aws}";`)));
  assert.ok(denied(w("src/db.ts", 'const password = "S3cr3tPassw0rd!";')));
  assert.ok(!denied(w("src/db.ts", "const password = process.env.DB_PASSWORD;")));
  assert.ok(!denied(w("src/db.ts", 'const password = "changeme-in-production";')));
  assert.ok(!denied(w(".env", `AWS_KEY=${aws}`)));
  const edit = run(["guard"], { brain, input: { tool_name: "Edit", cwd: ROOT, tool_input: { file_path: "a.py", new_string: "token = 'ghp_" + "a".repeat(36) + "'" } } });
  assert.ok(denied(edit));
});

test("pull requests are blocked until the reviewer passed HEAD, only in connected repos", () => {
  const brain = exampleBrain();
  const repo = gitRepo("pr-gate");
  execSync('git -c user.email=t@t -c user.name=t commit -q --allow-empty -m init', { cwd: repo });
  const pr = () => run(["guard"], { brain, input: { tool_name: "Bash", cwd: repo, tool_input: { command: 'gh pr create --title "x" --body "y"' } } });
  assert.ok(!denied(pr()), "not connected yet: no gate");
  run(["connect", "--full"], { brain, cwd: repo });
  const blocked = pr();
  assert.ok(denied(blocked));
  assert.match(blocked.out, /mark-reviewed --manual/);
  assert.equal(run(["mark-reviewed"], { brain, cwd: repo }).code, 0);
  assert.ok(!denied(pr()));
  execSync('git -c user.email=t@t -c user.name=t commit -q --allow-empty -m next', { cwd: repo });
  assert.ok(denied(pr()), "a new commit needs a new review");
});

test("init seeds a glossary and doctor reports the setup", () => {
  const brain = path.join(tmp("doc"), "brain");
  run(["init"], { brain });
  assert.ok(fs.existsSync(path.join(brain, "glossary.md")));
  const r = run(["doctor"], { brain, cwd: brain });
  assert.match(r.out, /OK\s+Brain folder/);
  assert.match(r.out, /OK\s+brain git · local only/);
  execSync("git remote add origin https://example.com/x.git", { cwd: brain });
  assert.match(run(["doctor"], { brain, cwd: brain }).out, /FAIL\s+brain git · has a remote/);
});
