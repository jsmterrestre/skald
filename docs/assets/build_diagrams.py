"""Generates the README diagrams (light and dark) as SVG.

Run: python3 docs/assets/build_diagrams.py
Edit the text here, not the SVG files.
"""

from pathlib import Path

OUT = Path(__file__).parent
FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif"
MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"

THEMES = {
    "light": dict(
        ink="#1f2328", muted="#59636e", line="#d1d9e0", card="#ffffff",
        brain="#8250df", brain_bg="#fbefff", proj="#1a7f37", proj_bg="#dafbe1",
        gate="#9a6700", gate_bg="#fff8c5", agent="#0969da", agent_bg="#ddf4ff",
        shield="#cf222e", shield_bg="#ffebe9", band="#f6f8fa",
    ),
    "dark": dict(
        ink="#e6edf3", muted="#9198a1", line="#3d444d", card="#151b23",
        brain="#d2a8ff", brain_bg="#271d3d", proj="#56d364", proj_bg="#12261e",
        gate="#e3b341", gate_bg="#2e2410", agent="#58a6ff", agent_bg="#0d2240",
        shield="#ff7b72", shield_bg="#3a1416", band="#10151c",
    ),
}


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def text(x, y, s, c, size=14, weight=400, anchor="start", mono=False):
    fam = MONO if mono else FONT
    return (f'<text x="{x}" y="{y}" fill="{c}" font-family="{fam}" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}">{esc(s)}</text>')


def rect(x, y, w, h, fill, stroke, r=10, sw=1.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>'


def arrow_defs(t):
    out = []
    for name, color in [("ink", t["muted"]), ("brain", t["brain"]), ("proj", t["proj"]), ("shield", t["shield"])]:
        out.append(
            f'<marker id="a-{name}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            f'<path d="M1 1L9 5L1 9z" fill="{color}"/></marker>'
        )
    return "<defs>" + "".join(out) + "</defs>"


def line(x1, y1, x2, y2, color, marker, sw=1.6, dash=None, start=False):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    ms = f' marker-start="url(#a-{marker})"' if start else ""
    return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{color}" stroke-width="{sw}" fill="none"{d} marker-end="url(#a-{marker})"{ms}/>'


def path(d, color, marker, sw=1.6, dash=None):
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<path d="{d}" stroke="{color}" stroke-width="{sw}" fill="none"{ds} marker-end="url(#a-{marker})"/>'


def chip(x, y, label, color, bg, mono=True, w=None):
    w = w or int(len(label) * (7.6 if mono else 7.2) + 22)
    return rect(x, y, w, 28, bg, color, r=14, sw=1) + text(x + w / 2, y + 19, label, color, 12.5, 500, "middle", mono), w


# ---------------------------------------------------------------- flow

def flow(t):
    W, H = 1280, 640
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
         f'aria-label="Skald flow: a meeting transcript becomes minutes and decisions in your brain, then stories, a plan, code reviewed by an independent agent, a pull request, and the workstream state is written back to the brain.">',
         arrow_defs(t)]

    # brain band
    o.append(rect(20, 20, W - 40, 128, t["brain_bg"], t["brain"], r=14))
    o.append(text(44, 52, "Your brain", t["brain"], 17, 700))
    o.append(text(44, 74, "local Markdown folder · git with no remote", t["muted"], 13))
    x = 44
    for label in ["decisions/_index.md", "glossary.md", "workstreams/<name>/specs", "meetings", "requests", "people"]:
        s, w = chip(x, 96, label, t["brain"], t["card"])
        o.append(s)
        x += w + 12
    o.append(text(W - 44, 115, "agents read the index, never the whole brain", t["muted"], 13, 400, "end"))

    # project band
    o.append(rect(20, 492, W - 40, 128, t["proj_bg"], t["proj"], r=14))
    o.append(text(44, 524, "Your project", t["proj"], 17, 700))
    o.append(text(44, 546, "any code repository · connected once with /skald:connect", t["muted"], 13))
    x = 44
    for label in ["branch us-007", "code + tests", "docs", "pull request"]:
        s, w = chip(x, 568, label, t["proj"], t["card"])
        o.append(s)
        x += w + 12
    o.append(text(W - 44, 587, "the implementer cannot finish while your check command fails", t["muted"], 13, 400, "end"))

    # steps
    steps = [
        ("1", "/skald:meeting", ["transcript → minutes,", "decisions, requests"], "brain", "you review the diff"),
        ("2", "/skald:intake", ["stories + criteria;", "advisor: which approach"], "brain", "you approve"),
        ("3", "/skald:plan", ["reads your code: reuse,", "steps, a test per criterion"], "both", "you approve"),
        ("4", "/skald:build", ["implementer ⇄ reviewer", "up to 3 rounds"], "proj", None),
        ("5", "pull request", ["drafted with criteria", "and evidence"], "proj", "you say OK"),
        ("6", "/skald:close", ["docs + workstream", "state updated"], "both", "you review the diff"),
    ]
    cw, ch, gap, top = 178, 128, 22, 236
    x0 = (W - (len(steps) * cw + (len(steps) - 1) * gap)) // 2
    centers = []
    for i, (n, cmd, desc, where, gate) in enumerate(steps):
        x = x0 + i * (cw + gap)
        cx = x + cw / 2
        centers.append(cx)
        col = t["brain"] if where == "brain" else t["proj"] if where == "proj" else t["agent"]
        o.append(rect(x, top, cw, ch, t["card"], col, r=12, sw=1.8))
        o.append(f'<circle cx="{x + 24}" cy="{top + 26}" r="13" fill="{col}"/>')
        o.append(text(x + 24, top + 31, n, t["card"], 13, 700, "middle"))
        o.append(text(x + 44, top + 31, cmd, t["ink"], 14, 600, "start", mono=True))
        o.append(text(x + 16, top + 66, desc[0], t["muted"], 13))
        o.append(text(x + 16, top + 86, desc[1], t["muted"], 13))
        if gate:
            gw = int(len(gate) * 7 + 26)
            o.append(rect(cx - gw / 2, top + ch + 14, gw, 26, t["gate_bg"], t["gate"], r=13, sw=1))
            o.append(text(cx, top + ch + 31, gate, t["gate"], 12.5, 600, "middle"))
        if i < len(steps) - 1:
            o.append(line(x + cw + 2, top + ch / 2, x + cw + gap - 3, top + ch / 2, t["muted"], "ink"))
        # writes
        if where in ("brain", "both"):
            ux = cx + 40 if i == 0 else cx
            o.append(line(ux, top - 4, ux, 152, t["brain"], "brain", dash="5 4"))
        if where in ("proj", "both"):
            o.append(line(cx, top + ch + (48 if gate else 6), cx, 488, t["proj"], "proj", dash="5 4"))

    # build loop badge
    bx = centers[3]
    o.append(text(bx, top + 112, "↻ reviewer never saw it written", t["agent"], 11.5, 600, "middle"))

    # input
    o.append(text(x0, top - 54, "meeting transcript", t["muted"], 13, 600, "start"))
    o.append(path(f"M{x0 + 40} {top - 46} L{x0 + 40} {top - 6}", t["muted"], "ink"))

    # legend
    lx, ly = W - 44, top - 40
    items = [("writes to the brain", t["brain"]), ("writes to the project", t["proj"]), ("both", t["agent"])]
    xx = lx
    for label, col in reversed(items):
        w = int(len(label) * 7.4 + 40)
        xx -= w
        o.append(f'<circle cx="{xx + 8}" cy="{ly - 4}" r="6" fill="{col}"/>')
        o.append(text(xx + 20, ly + 1, label, t["muted"], 12.5))
    o.append("</svg>")
    return "\n".join(o)


# ---------------------------------------------------------------- architecture

def architecture(t):
    W, H = 1280, 700
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
         f'aria-label="Skald architecture: the public plugin installs agents, skills and hooks into Claude Code. The session works in your project and reads and writes your private brain. Hooks keep code agents out of people, meetings and requests.">',
         arrow_defs(t)]

    # plugin (left)
    px, py, pw, ph = 20, 20, 450, 660
    o.append(rect(px, py, pw, ph, t["band"], t["line"], r=14))
    o.append(text(px + 24, py + 34, "Skald plugin", t["ink"], 18, 700))
    o.append(text(px + 24, py + 56, "public on GitHub · installed once with /plugin", t["muted"], 13))
    y = py + 92
    o.append(text(px + 24, y, "7 agents", t["agent"], 14, 700))
    agents = [("scribe", "records meetings, writes stories"), ("lookup", "answers from the brain, with sources"),
              ("advisor", "code? prompt? fine-tuning? which disciplines"),
              ("planner", "plan: reuse, steps, tests"), ("implementer", "tests first, then code"),
              ("reviewer", "read-only, tries to fail it"), ("closer", "docs + workstream state")]
    for i, (name, desc) in enumerate(agents):
        yy = y + 14 + i * 34
        s, w = chip(px + 24, yy, name, t["agent"], t["agent_bg"], w=118)
        o.append(s)
        o.append(text(px + 154, yy + 19, desc, t["muted"], 13))
    y = y + 14 + 7 * 34 + 30
    o.append(text(px + 24, y, "19 skills", t["agent"], 14, 700))
    o.append(text(px + 24, y + 24, "/skald:meeting  intake  grill  approach", t["ink"], 13, 400, mono=True))
    o.append(text(px + 24, y + 44, "/skald:plan  build  close  ask  decision", t["ink"], 13, 400, mono=True))
    o.append(text(px + 24, y + 64, "+ data · ML · analysis · architecture · UI", t["muted"], 13))
    y += 104
    o.append(text(px + 24, y, "hooks · enforced, not just asked", t["shield"], 14, 700))
    hooks = [("guard", "code agents can't read people, meetings, requests"),
             ("secrets", "no real keys or passwords written to files"),
             ("pr gate", "no PR for a commit the reviewer didn't pass"),
             ("lint", "every brain write: one state, decisions with status"),
             ("check", "implementer can't finish while tests fail")]
    for i, (name, desc) in enumerate(hooks):
        yy = y + 14 + i * 34
        s, w = chip(px + 24, yy, name, t["shield"], t["shield_bg"], w=88)
        o.append(s)
        o.append(text(px + 124, yy + 19, desc, t["muted"], 13))

    # session (middle)
    sx, sy, sw_, sh = 530, 270, 250, 140
    scx = sx + sw_ / 2
    o.append(rect(sx, sy, sw_, sh, t["card"], t["agent"], r=14, sw=1.8))
    o.append(text(scx, sy + 38, "Claude Code session", t["ink"], 16, 700, "middle"))
    o.append(text(scx, sy + 60, "opened in your project", t["muted"], 13, 400, "middle"))
    o.append(text(scx, sy + 94, "skills orchestrate,", t["muted"], 13, 400, "middle"))
    o.append(text(scx, sy + 114, "agents pass only artifacts", t["muted"], 13, 400, "middle"))
    o.append(line(px + pw + 4, sy + sh / 2, sx - 4, sy + sh / 2, t["muted"], "ink"))
    o.append(text((px + pw + sx) / 2, sy + sh / 2 - 10, "loads", t["muted"], 12.5, 500, "middle"))

    # brain (right top)
    bx, by, bw, bh = 850, 40, 410, 340
    o.append(rect(bx, by, bw, bh, t["brain_bg"], t["brain"], r=14))
    o.append(text(bx + 24, by + 34, "Your brain", t["brain"], 18, 700))
    o.append(text(bx + 24, by + 56, "private · local git, no remote", t["muted"], 13))
    folders = [("decisions/_index.md", "active decisions only", False), ("workstreams/<name>/", "state, specs, plans", False),
               ("glossary.md", "terms and words to avoid", False),
               ("meetings/", "minutes and transcripts", True), ("requests/log.md", "what was asked of you", True),
               ("people/", "how people ask and decide", True)]
    for i, (f, d, sensitive) in enumerate(folders):
        yy = by + 76 + i * 40
        col = t["shield"] if sensitive else t["brain"]
        bg = t["shield_bg"] if sensitive else t["card"]
        s, w = chip(bx + 24, yy, f, col, bg, w=180)
        o.append(s)
        o.append(text(bx + 216, yy + 19, d, t["muted"], 12.5))
    o.append(f'<circle cx="{bx + 30}" cy="{by + bh - 22}" r="5" fill="{t["shield"]}"/>')
    o.append(text(bx + 42, by + bh - 18, "red: the guard hook keeps code agents out", t["shield"], 12.5, 600))

    # project (right bottom)
    rx, ry, rw, rh = 850, 430, 410, 230
    o.append(rect(rx, ry, rw, rh, t["proj_bg"], t["proj"], r=14))
    o.append(text(rx + 24, ry + 34, "Your project", t["proj"], 18, 700))
    o.append(text(rx + 24, ry + 56, "any repository", t["muted"], 13))
    items = [("code · tests · PR", "what the agents build"), (".claude/skald.json", "mode, check"),
             (".claude/settings.local.json", "brain access")]
    for i, (f, d) in enumerate(items):
        yy = ry + 74 + i * 38
        s, w = chip(rx + 24, yy, f, t["proj"], t["card"], w=232)
        o.append(s)
        o.append(text(rx + 268, yy + 19, d, t["muted"], 12.5))
    o.append(text(rx + 24, ry + rh - 14, "both .claude files stay out of git", t["muted"], 12))

    # session to brain
    ay = 170
    o.append(path(f"M{scx} {sy - 4} L{scx} {ay} L{bx - 6} {ay}", t["brain"], "brain"))
    o.append(text(scx + 14, ay - 26, "reads index + workstream", t["brain"], 12.5, 600))
    o.append(text(scx + 14, ay - 9, "writes via scribe, closer", t["brain"], 12.5, 600))
    # session to project
    by2 = 530
    o.append(path(f"M{scx} {sy + sh + 4} L{scx} {by2} L{rx - 6} {by2}", t["proj"], "proj"))
    o.append(text(scx + 14, by2 + 22, "builds, tests, opens the PR", t["proj"], 12.5, 600))
    o.append("</svg>")
    return "\n".join(o)


for theme, t in THEMES.items():
    (OUT / f"flow-{theme}.svg").write_text(flow(t), encoding="utf-8")
    (OUT / f"architecture-{theme}.svg").write_text(architecture(t), encoding="utf-8")
print("ok")
