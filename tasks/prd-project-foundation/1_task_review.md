# Task 1.0 Review: Project Scaffolding, Environment Config & Logger

**Reviewer:** Claude Opus 4.6 (automated)
**Date:** 2026-03-12
**Verdict:** MINOR REVISIONS NEEDED

---

## Summary

The task is well-executed overall. TypeScript compiles with zero errors, all 15 tests pass, code follows project naming conventions, and the two core modules (`env.ts`, `logger.ts`) are correctly structured. There is one blocking issue: the `npm run test:coverage` command fails because branch coverage (50%) does not meet the 80% threshold. A handful of minor issues round out the review.

---

## Quality Gate Results

| Gate | Status |
|---|---|
| `npx tsc --noEmit` passes | PASS |
| `npm test` (all tests pass) | PASS |
| `npm run test:coverage` (80% thresholds) | FAIL -- branch coverage 50% |
| Missing env vars cause clear exit | PASS |
| Logger redacts sensitive fields | PASS |
| `.env.example` documents all vars | PASS |
| `.gitignore` correct exclusions | PASS |

---

## Issues

### CRITICAL

None.

### MAJOR

#### 1. Branch coverage below 80% threshold -- `npm run test:coverage` fails

**File:** `src/config/logger.test.ts`
**Details:** `logger.ts` has an untested branch: the production path (line 9, `IS_PRODUCTION ? {} : { transport: ... }`). Branch coverage is 50%, failing the 80% threshold set in `vitest.config.ts`.
**Fix:** Add a test that mocks `config.NODE_ENV` as `"production"` and verifies the logger is created with `level: "info"` and without the `pino-pretty` transport. This requires either:
- Mocking the `./env` import to return `{ NODE_ENV: "production" }` and re-importing `logger.ts`, or
- Extracting a `createLogger(config)` factory function that can be tested with different config values (preferred -- more testable).

### MINOR

#### 2. `console.error` used in `env.ts` instead of Pino

**File:** `src/config/env.ts`, line 30
**Details:** The logging rules state "Pino only; never `console.log` or `console.error`". The code uses `console.error` for config validation failure. The comment acknowledges the circular dependency (logger depends on config), which is a valid justification. However, this should be explicitly documented as an accepted exception.
**Recommendation:** The current approach is pragmatically correct. The comment is sufficient. No change needed -- flagged for awareness only.

#### 3. Missing test: redact paths verification

**File:** `src/config/logger.test.ts`
**Details:** The task spec requires "Unit test: `logger.ts` -- redact paths are configured correctly". The current logger tests check that the logger instance exists and has the right methods/level, but do not verify that `redact` paths are configured. Pino exposes redacted paths internally, or a functional test can log an object with a `password` field and verify it is redacted in the output.
**Recommendation:** Add a test that accesses `logger` internals or captures output to confirm redaction of `req.headers.authorization`, `*.password`, `*.token`, `*.email`.

#### 4. `tsconfig.json` uses `"module": "CommonJS"`

**File:** `tsconfig.json`, line 4
**Details:** The project rules require `import`/`export` only, never `require`/`module.exports`. While the source code correctly uses ES module syntax, compiling to CommonJS means the runtime output uses `require`. This works fine with `tsx` and Node.js, but is worth noting. A modern approach would use `"module": "NodeNext"` with `"type": "module"` in `package.json`. However, TypeORM and `reflect-metadata` historically have compatibility issues with ESM, so CommonJS is a pragmatic choice.
**Recommendation:** No change needed now. Acceptable trade-off for TypeORM compatibility.

#### 5. PRD lists `FIREBASE_AUTH_SIMULATION` but task uses `FIREBASE_AUTH_EMULATOR_HOST`

**File:** `src/config/env.ts`
**Details:** The PRD (FR-6.4) lists `FIREBASE_AUTH_SIMULATION` as a required variable, but the implementation uses `FIREBASE_AUTH_EMULATOR_HOST` instead. The task definition (FR-6.4) also lists `FIREBASE_AUTH_EMULATOR_HOST` as optional. The tech spec describes using the emulator host approach (which is the correct Firebase pattern). This is a PRD-vs-implementation discrepancy but the implementation follows the tech spec and is technically correct.
**Recommendation:** No code change. Flag to product owner that the PRD should be updated to match the tech spec.

---

## Positives

#### POSITIVE: Clean TypeScript compilation
`npx tsc --noEmit` passes with zero errors. `strict: true` is enabled along with additional strictness flags (`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`).

#### POSITIVE: Well-structured Zod schema with sensible defaults
`PORT` coerces from string to number with a default of 3000. `NODE_ENV` defaults to `"development"`. `FIREBASE_AUTH_EMULATOR_HOST` is correctly optional. All other Firebase/DB vars are required with `min(1)`.

#### POSITIVE: Comprehensive env.test.ts
12 tests covering valid parsing, missing required fields, type coercion, invalid values, defaults, and optional fields. Good use of the AAA pattern.

#### POSITIVE: Correct Pino configuration
Logger level, transport, and redact paths all match the tech spec exactly. The conditional `pino-pretty` transport for development is correctly implemented.

#### POSITIVE: All naming conventions followed
Files use `kebab-case`, variables use `camelCase`, types use `PascalCase`, constants use `SCREAMING_SNAKE_CASE`. No abbreviations.

#### POSITIVE: Clean dependency list
All required production and dev dependencies are present. `@types/uuid` was added (not in the task spec but correctly identified as needed). No extraneous packages.

---

## Required Actions Before Approval

1. **Fix branch coverage** (MAJOR #1): Add tests for the production logger path so `npm run test:coverage` passes.
2. **Add redact paths test** (MINOR #3): Verify redaction configuration as specified in the task tests section.

Once these two items are addressed, the task meets all quality gates and is ready to ship.
