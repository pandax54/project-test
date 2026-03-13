# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repo Is

This is a **Claude Code workflow template repository** — it contains no application source code. It provides reusable `.claude/` configuration (rules, skills, commands, templates, agents) designed to be copied into real projects.

## Workflow: Architect → Oneshot → Iterate

The intended development workflow when using these templates in a target project:

1. `/create-prd` — Generate a PRD at `.claude/tasks/[feature]/prd.md`
2. `/create-techspec` — Generate a tech spec from the PRD
3. `/create-tasks` — Break the spec into numbered task files
4. `/execute-task` — Implement each task (applies skills automatically)
5. `/execute-review`, `/execute-qa`, `/execute-bugfix` — Iterate

## Directory Structure

```
.claude/
├── commands/       # Slash commands (create-prd, execute-task, etc.)
├── rules/          # Auto-loaded standards (code, HTTP, logging, testing, Node/TS)
├── skills/         # Reference docs invoked by commands (architecture, frameworks, Firebase)
├── templates/      # Document templates (PRD, techspec, task breakdown)
└── agents/         # Agent definitions (task-reviewer)
```

## Tech Stack (defined by rules)

- **Language:** TypeScript (strict mode), npm
- **Backend:** Koa + @koa/router + koa-bodyparser
- **Database:** TypeORM + PostgreSQL
- **Auth:** Firebase Auth
- **Validation:** Zod
- **HTTP Client:** Axios
- **Logging:** Pino (never console.log)
- **Testing:** Vitest (unit/integration), Playwright (E2E)
- **Containerization:** Docker multi-stage builds, node:20-alpine

## Key Conventions (from rules)

- All code in English; `camelCase` functions/vars, `PascalCase` classes, `SCREAMING_SNAKE_CASE` constants, `kebab-case` files
- Functions start with a verb, max 3 params (object for more), max 50 lines
- `const` over `let`, never `any` (use `unknown` + type guards)
- Environment config: centralized Zod-validated config, never raw `process.env`
- REST responses: `{ data: T, meta?: {...} }` envelope, `{ error: { code, message } }` for errors
- Test files co-located: `foo.service.test.ts` next to `foo.service.ts`

## Setup (copying to a target project)

```bash
cp -r .claude/commands/ /path/to/project/.claude/commands/
cp -r .claude/skills/ /path/to/project/.claude/skills/
cp -r .claude/templates/ /path/to/project/.claude/templates/
```

Rules in `.claude/rules/` are auto-loaded and should also be copied.

## Local toolchain lock (this repository)

Before installing dependencies or running scripts, use the pinned runtime versions:

```bash
nvm use
npm ci
```

This repository uses `.nvmrc` (Node 20) and `package.json` `engines` + `.npmrc` `engine-strict=true` to avoid Node/npm inconsistency issues.
