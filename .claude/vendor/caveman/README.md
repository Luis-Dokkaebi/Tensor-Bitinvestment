# Caveman (project-local install)

Vendored from [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman)
v5.1.0 (commit `e222b8eb6a0781fb81d66f64aeb68e3de64c341d`), Apache-2.0.
See `LICENSE`, `NOTICE` and `LICENSE-MIT` in this folder.

## What is installed

| Path | Contents |
|---|---|
| `.claude/skills/` | 22 Caveman skills: `caveman`, `ultracave`, `megacave`, `caveman-commit`, `caveman-review`, `caveman-help`, `caveman-stats`, `caveman-compress`, `cavecrew`, `caveman-setup`, `caveman-discover`, `caveman-learn`, `caveman-manage`, `caveman-optimize`, `caveman-explore`, `caveman-evidence-review`, `investigate-first`, `lean-build`, `surgical-patch`, `safe-refactor`, `migration`, `verify-and-stop` |
| `.claude/agents/` | `cavecrew-investigator`, `cavecrew-builder`, `cavecrew-reviewer` subagents |
| `.claude/commands/caveman-init.md` | `/caveman-init` (writes per-repo rule files for Cursor, Windsurf, Cline, Copilot, AGENTS.md) |
| `.claude/hooks/caveman/` | Claude Code hooks: SessionStart / SubagentStart (activate), UserPromptSubmit (mode tracker), SessionEnd (stats), statusline badge |
| `.claude/tools/caveman/caveman-init.js` | Script behind `/caveman-init` |

Hooks are wired in `.claude/settings.json` through `$CLAUDE_PROJECT_DIR` and
exit silently when `node` is missing.

## Usage

- Caveman mode starts on by default in every session. Switch with `/caveman`,
  `/ultracave`, `/megacave`; turn off with "stop caveman" or "normal mode".
- To change the default for this project, add `.caveman.json` at the repo root,
  e.g. `{"defaultMode": "off"}`.
- `/caveman-help` prints the quick reference.

## Updating

Copy the same paths again from a newer Caveman checkout (`skills/*/` with a
`SKILL.md`, `agents/cavecrew-*.md`, `src/hooks/*.js|sh|package.json`,
`src/tools/caveman-init.js`, `commands/caveman-init.md`).
