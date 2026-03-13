# Task 1.0: Project Scaffolding, Environment Config & Logger

## Overview

Initialize the project from scratch: `package.json`, `tsconfig.json`, all npm dependencies, `.env.example`, Zod-validated environment configuration, and Pino logger setup. This is the very first task — every other task depends on it.

<vision>
### What are we building?

The project skeleton and two foundational modules: a centralized environment config validated by Zod, and a structured Pino logger. These are the two lowest-level building blocks that every other module will import.

### Why are we building it?

Without validated config, any module that reads an env var could crash at runtime with unclear errors. Without a logger, we have no observability. Both must exist before anything else can be built.

### How does it connect to everything else?

- `src/config/env.ts` is imported by database config (Task 2.0), Firebase config (Task 5.0), and the server entry point (Task 3.0)
- `src/config/logger.ts` is imported by every module that logs (middlewares, services, controllers)

### What does success look like?

- Running `npm install` succeeds with zero errors
- Running `npx tsc --noEmit` compiles with zero errors
- Importing `config` from `src/config/env.ts` returns a fully typed object
- Importing `logger` from `src/config/logger.ts` returns a working Pino instance
- If a required env var is missing, the process exits with a clear Zod validation error
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-6.1: All environment variables loaded from `.env` via `dotenv`
- FR-6.2: Zod schema validates all required variables on startup; missing/invalid values exit the process with a clear error
- FR-6.3: Application code accesses config through a typed object — never raw `process.env`
- FR-6.4: Required variables: `PORT`, `DATABASE_URL`, `FIREBASE_AUTH_EMULATOR_HOST` (optional), `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `NODE_ENV`
- FR-5.1: All logs use Pino (never `console.log`)
- FR-5.2: Development mode uses `pino-pretty`
- FR-5.5: Pino `redact` configured for sensitive fields
</requirements>

## Implementation Details

See **techspec.md** sections: "Integration Points > TypeORM + PostgreSQL" (for `DATABASE_URL`), "Monitoring and Observability > Logging Strategy" (for Pino config), and "Relevant and Dependent Files" (for file list).

<foundation>
### Data Model

#### Entities

No entities in this task.

#### Migrations

No migrations in this task.

#### Seed Data

No seed data in this task.

### Dependencies

#### Requires (inputs)

- Node.js 20+
- npm
- No prior tasks — this is the first task

#### Provides (outputs)

- `package.json` with all project dependencies installed
- `tsconfig.json` with `strict: true`
- `.env.example` with all env var placeholders
- `.gitignore`
- `src/config/env.ts` — typed, validated config object
- `src/config/logger.ts` — configured Pino logger instance

#### Third-party integrations

None in this task.
</foundation>

<implementation>
## Core Behavior

**`src/config/env.ts`:**
1. Import `dotenv/config` to load `.env` file
2. Define a Zod schema with all required environment variables (see FR-6.4)
3. Parse `process.env` through the schema
4. If validation fails, log the Zod error and call `process.exit(1)`
5. Export the parsed, typed config object as the default export

**`src/config/logger.ts`:**
1. Import `pino`
2. Create a logger instance with:
   - `level`: `"debug"` in development, `"info"` in production (based on `config.NODE_ENV`)
   - `transport`: `{ target: "pino-pretty" }` in development only
   - `redact`: `["req.headers.authorization", "*.password", "*.token", "*.email"]`
3. Export the logger instance as the default export

**`package.json` scripts:**
- `"dev": "tsx watch src/index.ts"`
- `"build": "tsc"`
- `"start": "node dist/index.js"`
- `"test": "vitest run"`
- `"test:watch": "vitest"`
- `"test:coverage": "vitest run --coverage"`

**Dependencies to install:**
- Production: `koa`, `@koa/router`, `koa-bodyparser`, `koa-pino-logger`, `typeorm`, `reflect-metadata`, `pg`, `firebase-admin`, `pino`, `pino-pretty`, `zod`, `dotenv`, `uuid`
- Dev: `typescript`, `tsx`, `@types/koa`, `@types/koa__router`, `@types/koa-bodyparser`, `@types/koa-pino-logger`, `vitest`, `@vitest/coverage-v8`, `supertest`, `@types/supertest`

## Edge Cases

- Missing `.env` file: `dotenv` silently skips, Zod catches missing vars
- Invalid `PORT` value (non-numeric): Zod schema should coerce or reject with a clear message
- `NODE_ENV` not set: default to `"development"` in the Zod schema
</implementation>

<constraints>
## Must Have
- `strict: true` in `tsconfig.json`
- Never `any` type — use `unknown` with type guards
- `const` over `let`; never `var`
- All file names in `kebab-case`
- `import`/`export` only; never `require`/`module.exports`

## Must NOT Have
- No `console.log` anywhere — only Pino
- No raw `process.env` access outside of `src/config/env.ts`
- No optional dependencies guessing — install everything explicitly

## Follow Existing Patterns From
- `.claude/rules/code-standards.md` — naming, formatting
- `.claude/rules/node.md` — TypeScript strict, npm only, env config pattern
- `.claude/rules/logging.md` — Pino setup, redact, levels
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] Missing env vars cause a clear exit message, not a cryptic crash
- [ ] Logger redacts sensitive fields (authorization, password, token, email)

## Ready to Ship

- [ ] All npm dependencies install without errors
- [ ] `tsconfig.json` has `strict: true` and correct paths
- [ ] `.env.example` documents every required variable with placeholders
- [ ] `.gitignore` excludes `node_modules/`, `dist/`, `.env`, `*.js` in src
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Are all dependencies listed above correct and complete?
- [ ] Should `NODE_ENV` default to `"development"` or be required?
- [ ] Should `FIREBASE_AUTH_EMULATOR_HOST` be optional (only set in dev)?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Pino docs: https://github.com/pinojs/pino
- Zod docs: https://zod.dev

## Codebase Location

- Feature path: project root for config files, `src/config/` for modules
- Related code: none yet (greenfield)
</context>

## Subtasks

- [ ] 1.1 Create `package.json` with all dependencies and scripts
- [ ] 1.2 Create `tsconfig.json` with strict TypeScript config
- [ ] 1.3 Create `.gitignore` and `.env.example`
- [ ] 1.4 Create `src/config/env.ts` with Zod validation schema
- [ ] 1.5 Create `src/config/logger.ts` with Pino configuration
- [ ] 1.6 Create a minimal `src/index.ts` entry point that imports config and logger
- [ ] 1.7 Run `npm install` and verify `npx tsc --noEmit` passes
- [ ] 1.8 Write and run tests

## Success Criteria

- `npm install` completes without errors
- `npx tsc --noEmit` passes with zero errors
- Importing config with a valid `.env` returns a typed object
- Importing config with a missing required var exits with a Zod error message
- Logger outputs pretty-printed logs in development mode
- Logger redacts sensitive fields

## Task Tests

- [ ] Unit test: `env.ts` — valid env vars produce correct typed config
- [ ] Unit test: `env.ts` — missing `PORT` causes process exit with error message
- [ ] Unit test: `env.ts` — invalid `PORT` (non-numeric) causes validation error
- [ ] Unit test: `env.ts` — `NODE_ENV` defaults to `"development"` when not set
- [ ] Unit test: `logger.ts` — logger instance is created and can log at all levels
- [ ] Unit test: `logger.ts` — redact paths are configured correctly

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `package.json`
- `tsconfig.json`
- `.env.example`
- `.gitignore`
- `src/config/env.ts`
- `src/config/logger.ts`
- `src/index.ts`
