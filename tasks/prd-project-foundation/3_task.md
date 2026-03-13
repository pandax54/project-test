# Task 3.0: Koa Server, Middlewares & Health Check

## Overview

Create the Koa application with the middleware stack (error handler, request logging, body parser), shared types, custom error classes, and the `GET /health` endpoint that checks database connectivity.

<vision>
### What are we building?

The HTTP server layer: a Koa app with a well-ordered middleware chain and the first endpoint (`/health`). Also the custom error classes and shared response types that every future controller will use.

### Why are we building it?

This is the first runnable server. It proves the full request/response cycle works: middleware → router → controller → response. The health check endpoint validates that both the server and database are operational.

### How does it connect to everything else?

- Imports `config` and `logger` from Task 1.0
- Imports `AppDataSource` from Task 2.0 (for health check DB verification)
- All future routes (Tasks 5–7) mount on this Koa app
- Error classes and response types are used by every controller

### What does success look like?

- `npm run dev` starts the server on the configured port
- `GET /health` returns `200 { data: { status: "ok" } }` when DB is connected
- `GET /health` returns `503` when DB is down
- Unhandled errors return `{ error: { code, message } }` with correct status codes
- Every request is logged with method, path, status, and duration
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-1.1: Server starts on a configurable port
- FR-1.2: `GET /health` returns `200 { data: { status: "ok" } }` when DB reachable
- FR-1.3: `GET /health` returns `503` when DB unavailable
- FR-1.4: Global error handler catches unhandled errors, logs them, returns `{ error: { code, message } }`
- FR-1.5: Request logging via `koa-pino-logger` with method, path, status, duration
- FR-5.3: HTTP request logging is automatic
- FR-5.4: Errors include `err` object and descriptive message
</requirements>

## Implementation Details

See **techspec.md** sections: "System Architecture > Component Overview" (middleware order), "Implementation Design > Error Handling", and "Implementation Design > Key Interfaces" (response types).

<foundation>
### Data Model

No entities in this task.

#### Migrations

None.

#### Seed Data

None.

### Dependencies

#### Requires (inputs)

- Task 1.0: `config`, `logger`
- Task 2.0: `AppDataSource` (for health check)

#### Provides (outputs)

- `src/app.ts` — Koa application with middleware stack (importable for testing)
- `src/index.ts` — entry point that starts the server
- `src/types/response.ts` — `ApiResponse<T>` and `ApiError` interfaces
- `src/types/auth.ts` — `AuthenticatedState` interface
- `src/errors/app-error.ts` — `AppError`, `NotFoundError`, `BusinessRuleError`, `UnauthorizedError`
- `src/middlewares/error-handler.middleware.ts` — global error handler
- `src/controllers/health.controller.ts` — health check logic
- `src/routes/health.routes.ts` — `GET /health` route
- `GET /health` endpoint

#### Third-party integrations

None.
</foundation>

<implementation>
## Core Behavior

**Middleware order in `src/app.ts`:**
1. Error handler middleware (try/catch around `await next()`)
2. `koa-pino-logger` (automatic request logging)
3. `koa-bodyparser` (JSON parsing)
4. Health routes (public)
5. Auth routes (public — Task 6.0)
6. Auth middleware (Task 5.0 — for protected routes only)
7. User routes (protected — Task 7.0)

**Error handler middleware (`src/middlewares/error-handler.middleware.ts`):**
1. Wrap `await next()` in try/catch
2. If error is an `AppError`: set `ctx.status = error.statusCode`, respond with `{ error: { code: error.code, message: error.message } }`
3. If error is unknown: log full error with `ctx.log.error({ err })`, respond with `500 { error: { code: "INTERNAL_ERROR", message: "Internal server error" } }`

**Health check (`src/controllers/health.controller.ts`):**
1. Try to run `AppDataSource.query("SELECT 1")`
2. If success: `ctx.status = 200; ctx.body = { data: { status: "ok" } }`
3. If failure: `ctx.status = 503; ctx.body = { error: { code: "SERVICE_UNAVAILABLE", message: "Database unreachable" } }`

**`src/app.ts` vs `src/index.ts` separation:**
- `app.ts` creates and configures the Koa app (exportable for test use with `app.callback()`)
- `index.ts` imports app, initializes DB, and calls `app.listen(config.PORT)`

## Edge Cases

- Unknown route: Koa returns 404 by default; error handler can optionally catch this
- Body parser with non-JSON content-type: `koa-bodyparser` returns 400
- Thrown error without `statusCode`: error handler defaults to 500
- DB down during health check: returns 503, not 500
</implementation>

<constraints>
## Must Have
- `app.ts` separated from `index.ts` so the app is testable via `app.callback()`
- Error handler is the FIRST middleware in the stack
- All responses use the `{ data: T }` or `{ error: { code, message } }` envelope
- `koa-pino-logger` uses the Pino instance from `config/logger.ts`

## Must NOT Have
- No `console.log` — all logging via `ctx.log` (from koa-pino-logger)
- No business logic in controllers — they only call services and format responses
- No hardcoded port — always from config

## Follow Existing Patterns From
- `.claude/rules/http.md` — Koa middleware, status codes, response format
- `.claude/rules/code-standards.md` — function naming (verb-first), max 50 lines
- `.claude/rules/logging.md` — data-first, err property
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] Error handler catches all unhandled errors and never exposes stack traces to clients
- [ ] Health check correctly differentiates between server up (200) and DB down (503)
- [ ] Response envelopes are consistent across all endpoints

## Ready to Ship

- [ ] Server starts on configured port and logs the port number
- [ ] `GET /health` returns correct status and body
- [ ] Every request is logged with method, path, status, duration
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should unknown routes return 404 with the standard error envelope, or just Koa's default?
- [ ] Should `app.ts` register placeholder comments for future middleware (auth, user routes)?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Koa docs: https://koajs.com
- koa-pino-logger: https://github.com/pinojs/koa-pino-logger

## Codebase Location

- Feature path: `src/app.ts`, `src/index.ts`, `src/middlewares/`, `src/controllers/`, `src/routes/`, `src/errors/`, `src/types/`
- Related code: `src/config/env.ts`, `src/config/logger.ts`, `src/config/database.ts`
</context>

## Subtasks

- [ ] 3.1 Create `src/types/response.ts` with `ApiResponse<T>` and `ApiError` interfaces
- [ ] 3.2 Create `src/types/auth.ts` with `AuthenticatedState` interface
- [ ] 3.3 Create `src/errors/app-error.ts` with `AppError`, `NotFoundError`, `BusinessRuleError`, `UnauthorizedError`
- [ ] 3.4 Create `src/middlewares/error-handler.middleware.ts`
- [ ] 3.5 Create `src/controllers/health.controller.ts`
- [ ] 3.6 Create `src/routes/health.routes.ts`
- [ ] 3.7 Create `src/app.ts` with full middleware stack
- [ ] 3.8 Update `src/index.ts` to initialize DB then start the server
- [ ] 3.9 Write and run tests

## Success Criteria

- `npm run dev` starts the server and logs the port
- `GET /health` returns `200 { data: { status: "ok" } }` with DB running
- `GET /health` returns `503` with DB stopped
- Throwing an `AppError` returns the correct status code and error envelope
- Throwing an unknown error returns `500 { error: { code: "INTERNAL_ERROR", message: "Internal server error" } }`
- All requests are logged

## Task Tests

- [ ] Unit test: error handler returns correct envelope for `AppError` subclasses (404, 422, 401)
- [ ] Unit test: error handler returns 500 for unknown errors and does not expose stack
- [ ] Unit test: error classes set correct `code`, `message`, `statusCode`
- [ ] Integration test: `GET /health` returns 200 with `{ data: { status: "ok" } }` when DB connected
- [ ] Integration test: `GET /health` returns 503 when DB is unavailable
- [ ] Integration test: requests are logged with method, path, status

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `src/app.ts`
- `src/index.ts`
- `src/types/response.ts`
- `src/types/auth.ts`
- `src/errors/app-error.ts`
- `src/middlewares/error-handler.middleware.ts`
- `src/controllers/health.controller.ts`
- `src/routes/health.routes.ts`
