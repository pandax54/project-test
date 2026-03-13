# Task 5.0: Firebase Admin SDK Setup & Auth Middleware

## Overview

Initialize the Firebase Admin SDK, configure it to detect the Firebase Auth Emulator automatically, and create the auth middleware that verifies Firebase ID tokens and populates `ctx.state.user` on protected routes.

<vision>
### What are we building?

Two things: (1) Firebase Admin SDK initialization module, and (2) a Koa middleware that extracts the `Authorization: Bearer <token>` header, verifies the token via Firebase Admin, and makes the authenticated user available to downstream handlers.

### Why are we building it?

The iOS app sends Firebase ID tokens with every request to protected endpoints. The backend must verify these tokens server-side before granting access. This is the security layer for the entire API.

### How does it connect to everything else?

- Imports `config` from Task 1.0 (Firebase project config, emulator host)
- Imports `logger` from Task 1.0
- Used by auth endpoints (Task 6.0) to verify tokens during register/login
- Used as middleware on protected routes: user CRUD (Task 7.0) and all future protected endpoints
- Works with Firebase Auth Emulator (Task 8.0) via `FIREBASE_AUTH_EMULATOR_HOST`

### What does success look like?

- Firebase Admin SDK initializes without errors
- When `FIREBASE_AUTH_EMULATOR_HOST` is set, the SDK routes to the emulator automatically
- Auth middleware verifies valid tokens and sets `ctx.state.user`
- Auth middleware rejects invalid/missing tokens with `401`
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-3.3: Auth middleware verifies Firebase ID tokens on protected routes and populates `ctx.state.user`
- FR-3.4: Invalid or expired tokens return `401 { error: { code: "UNAUTHORIZED", message } }`
- FR-4.1: When `FIREBASE_AUTH_EMULATOR_HOST` is set, the SDK uses the emulator
- FR-4.4: Token verification works with emulator-generated tokens
- FR-4.5: Switching between real and emulated auth requires only changing the env var
</requirements>

## Implementation Details

See **techspec.md** sections: "Integration Points > Firebase Admin SDK" and "Implementation Design > Key Interfaces" (`AuthenticatedState`).

<foundation>
### Data Model

No entities in this task.

#### Migrations

None.

#### Seed Data

None.

### Dependencies

#### Requires (inputs)

- Task 1.0: `config` (Firebase config values, `FIREBASE_AUTH_EMULATOR_HOST`)
- Task 1.0: `logger`
- Task 3.0: `UnauthorizedError` from `src/errors/app-error.ts`
- Task 3.0: `AuthenticatedState` from `src/types/auth.ts`

#### Provides (outputs)

- `src/config/firebase.ts` — Firebase Admin SDK initialization
- `src/middlewares/auth.middleware.ts` — token verification middleware
- Exported `verifyFirebaseToken()` function for direct use in services

#### Third-party integrations

- Firebase Admin SDK (`firebase-admin`)
- Firebase Auth Emulator (auto-detected via `FIREBASE_AUTH_EMULATOR_HOST` env var)
</foundation>

<implementation>
## Core Behavior

**`src/config/firebase.ts`:**
1. Import `firebase-admin`
2. Initialize with `admin.initializeApp({ projectId: config.FIREBASE_PROJECT_ID })`
3. The Admin SDK auto-detects `FIREBASE_AUTH_EMULATOR_HOST` — no conditional code needed
4. Export `admin.auth()` as the auth instance
5. Log `logger.info("Firebase Admin SDK initialized")` on setup
6. If emulator host is set, log `logger.info({ emulatorHost }, "Using Firebase Auth Emulator")`

**`src/middlewares/auth.middleware.ts`:**
1. Extract `Authorization` header from `ctx.request.headers`
2. If missing or doesn't start with `Bearer `: throw `UnauthorizedError("UNAUTHORIZED", "Missing or invalid authorization header")`
3. Extract the token: `header.split(" ")[1]`
4. Call `admin.auth().verifyIdToken(token)`
5. On success: populate `ctx.state.user = { uid: decoded.uid, email: decoded.email || "", userId: "" }` (userId is populated later by looking up the User entity — can be empty here or looked up inline)
6. On failure: throw `UnauthorizedError("UNAUTHORIZED", "Invalid or expired token")`
7. Call `await next()`

**Standalone `verifyFirebaseToken(token: string)` function:**
- Exported from `src/config/firebase.ts` or a helper
- Wraps `admin.auth().verifyIdToken(token)`
- Used by `AuthService` (Task 6.0) for register/login token verification

## Edge Cases

- No `Authorization` header: 401
- Header present but not `Bearer` scheme: 401
- Token is expired: `verifyIdToken` throws, caught → 401
- Token is malformed/tampered: `verifyIdToken` throws, caught → 401
- Firebase SDK not initialized: should never happen (init runs at import time)
- Emulator not running but `FIREBASE_AUTH_EMULATOR_HOST` is set: `verifyIdToken` fails with connection error → 401
</implementation>

<constraints>
## Must Have
- Firebase Admin SDK initialized once at module load, not per request
- `FIREBASE_AUTH_EMULATOR_HOST` is the ONLY mechanism for emulator switching — no custom flags
- Auth middleware throws `UnauthorizedError` (from Task 3.0) so the error handler formats the response
- `ctx.state.user` is typed with `AuthenticatedState`
- Centralized `verifyFirebaseToken()` function per `.claude/rules/node.md`

## Must NOT Have
- No Firebase Client SDK on the backend — Admin SDK only
- No hardcoded Firebase project IDs — always from config
- No `try/catch` that silently swallows auth errors — always throw or re-throw
- No logging of tokens or user emails (redacted fields)

## Follow Existing Patterns From
- `.claude/rules/node.md` — Firebase Auth, centralized `verifyFirebaseToken()`, `AuthenticatedState`
- `.claude/rules/logging.md` — never log tokens
- `.claude/rules/http.md` — 401 for unauthenticated
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] Invalid tokens always return 401, never 500
- [ ] Token content (the actual JWT) is never logged
- [ ] Firebase Admin SDK detects emulator via env var without conditional code

## Ready to Ship

- [ ] Firebase Admin SDK initializes without errors
- [ ] Valid token → `ctx.state.user` populated correctly
- [ ] Missing/invalid/expired token → 401 with error envelope
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should the auth middleware also look up the User record from the DB and populate `ctx.state.user.userId`, or is that the controller's job?
- [ ] Should we use `GOOGLE_APPLICATION_CREDENTIALS` (service account JSON file) or initialize with just `projectId` for local dev?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Firebase Admin SDK: https://firebase.google.com/docs/admin/setup
- Verify ID Tokens: https://firebase.google.com/docs/auth/admin/verify-id-tokens
- Auth Emulator: https://firebase.google.com/docs/emulator-suite/connect_auth

## Codebase Location

- Feature path: `src/config/firebase.ts`, `src/middlewares/auth.middleware.ts`
- Related code: `src/config/env.ts`, `src/errors/app-error.ts`, `src/types/auth.ts`
</context>

## Subtasks

- [ ] 5.1 Create `src/config/firebase.ts` with Admin SDK initialization and `verifyFirebaseToken()`
- [ ] 5.2 Create `src/middlewares/auth.middleware.ts`
- [ ] 5.3 Update `src/config/env.ts` if any new env vars needed (e.g., `GOOGLE_APPLICATION_CREDENTIALS`)
- [ ] 5.4 Register auth middleware in `src/app.ts` (applied only to protected route groups)
- [ ] 5.5 Write and run tests

## Success Criteria

- Firebase Admin SDK initializes and logs confirmation
- With emulator host set, SDK routes to emulator (logged)
- Valid Bearer token → `ctx.state.user` has `uid` and `email`
- Missing header → 401
- Invalid token → 401
- Expired token → 401

## Task Tests

- [ ] Unit test: `verifyFirebaseToken` with valid token returns decoded token (mock `admin.auth().verifyIdToken`)
- [ ] Unit test: `verifyFirebaseToken` with invalid token throws error
- [ ] Unit test: auth middleware sets `ctx.state.user` on valid token
- [ ] Unit test: auth middleware throws `UnauthorizedError` when no Authorization header
- [ ] Unit test: auth middleware throws `UnauthorizedError` when token is not Bearer scheme
- [ ] Unit test: auth middleware throws `UnauthorizedError` when token verification fails
- [ ] Integration test: protected route returns 401 without token
- [ ] Integration test: protected route returns 401 with invalid token

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `src/config/firebase.ts`
- `src/middlewares/auth.middleware.ts`
- `src/middlewares/auth.middleware.test.ts`
- `src/types/auth.ts` (from Task 3.0)
- `src/errors/app-error.ts` (from Task 3.0)
- `src/config/env.ts` (from Task 1.0)
- `src/app.ts` (updated)
