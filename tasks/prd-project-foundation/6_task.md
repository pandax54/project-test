# Task 6.0: Auth Endpoints (Register & Login)

## Overview

Create the `AuthService`, `AuthController`, Zod validation schemas, and routes for `POST /auth/register` and `POST /auth/login`. These endpoints verify Firebase ID tokens and create/find local User records.

<vision>
### What are we building?

Two public API endpoints that the iOS app calls after signing in with Firebase Client SDK. Register verifies the ID token and creates a local User record. Login verifies the token and returns the existing User.

### Why are we building it?

The iOS app needs to register new users and log in existing ones. The backend must maintain a local User record linked to the Firebase UID so it can associate application data with authenticated users.

### How does it connect to everything else?

- Uses `verifyFirebaseToken()` from Task 5.0
- Uses `UserService` from Task 4.0 (createUser, findByFirebaseId)
- Routes are registered in `src/app.ts` (Task 3.0) as public routes (no auth middleware)
- Responses follow the envelope format from `src/types/response.ts` (Task 3.0)

### What does success look like?

- `POST /auth/register` with a valid Firebase ID token creates a User and returns `{ data: { id, name, email, createdAt } }`
- `POST /auth/login` with a valid token returns the existing User
- Invalid tokens return 401
- Duplicate email returns 422
- Invalid request body returns 400 with field errors
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-3.1: `POST /auth/register` accepts `{ idToken, name }`, verifies token, creates local User, returns user data
- FR-3.2: `POST /auth/login` accepts `{ idToken }`, verifies token, returns existing User
- FR-3.5: Registration with already-existing email returns `422 { error: { code: "EMAIL_ALREADY_EXISTS", message } }`
</requirements>

## Implementation Details

See **techspec.md** sections: "Implementation Design > API Endpoints", "Implementation Design > Request Validation" (Zod schemas), and "Implementation Design > Key Interfaces" (AuthService).

<foundation>
### Data Model

No new entities — uses User entity from Task 4.0.

#### Migrations

None.

#### Seed Data

None.

### Dependencies

#### Requires (inputs)

- Task 4.0: `UserService` (createUser, findUserByFirebaseId)
- Task 5.0: `verifyFirebaseToken()`
- Task 3.0: error classes, response types, Koa app

#### Provides (outputs)

- `src/services/auth.service.ts` — AuthService with register/login logic
- `src/controllers/auth.controller.ts` — request handling
- `src/routes/auth.routes.ts` — `POST /auth/register`, `POST /auth/login`
- Zod schemas for register and login request bodies

#### Third-party integrations

- Firebase Admin SDK (via `verifyFirebaseToken` from Task 5.0)
</foundation>

<implementation>
## Core Behavior

**Auth flow (Admin SDK only — per tech spec):**

```
iOS App → Firebase signIn() → gets ID token → POST /auth/register { idToken, name }
Backend → verifyIdToken(idToken) → extract uid, email → createUser(db) → response
```

**Zod schemas:**

```typescript
const registerSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().min(1).max(255),
});

const loginSchema = z.object({
  idToken: z.string().min(1),
});
```

**`src/services/auth.service.ts`:**

`registerUser(idToken, name)`:
1. Call `verifyFirebaseToken(idToken)` → get `decodedToken` with `uid` and `email`
2. Check if user already exists: `userService.findUserByFirebaseId(uid)`
3. If exists: throw `BusinessRuleError("EMAIL_ALREADY_EXISTS", "User already registered")`
4. Call `userService.createUser({ name, email: decodedToken.email, firebaseId: uid })`
5. Return user data (id, name, email, createdAt)

`loginUser(idToken)`:
1. Call `verifyFirebaseToken(idToken)` → get `decodedToken` with `uid`
2. Call `userService.findUserByFirebaseId(uid)`
3. If not found: throw `NotFoundError("USER_NOT_FOUND", "User not registered")`
4. Return user data

**`src/controllers/auth.controller.ts`:**

`handleRegister(ctx)`:
1. Validate `ctx.request.body` with `registerSchema`
2. If invalid: `ctx.status = 400; ctx.body = { error: { code: "VALIDATION_ERROR", message: result.error.flatten().fieldErrors } }`
3. Call `authService.registerUser(body.idToken, body.name)`
4. `ctx.status = 200; ctx.body = { data: user }`

`handleLogin(ctx)`:
1. Validate `ctx.request.body` with `loginSchema`
2. If invalid: 400 with field errors
3. Call `authService.loginUser(body.idToken)`
4. `ctx.status = 200; ctx.body = { data: user }`

**`src/routes/auth.routes.ts`:**
- `POST /auth/register` → `handleRegister`
- `POST /auth/login` → `handleLogin`
- Registered in `app.ts` BEFORE auth middleware (these are public routes)

## Edge Cases

- Invalid `idToken` (expired, malformed): `verifyFirebaseToken` throws → caught by error handler → 401
- Register with already-registered firebaseId: 422 `EMAIL_ALREADY_EXISTS`
- Login with unregistered firebaseId: 404 `USER_NOT_FOUND`
- Missing request body fields: Zod returns 400 with field-level errors
- Firebase token has no email claim: handle gracefully (some sign-in methods don't provide email)
</implementation>

<constraints>
## Must Have
- Zod validation on all request bodies
- Validation errors return 400 with `fieldErrors`
- Auth service uses `verifyFirebaseToken()` — never calls Firebase directly
- Response uses `{ data: T }` envelope
- No passwords stored or handled on the backend

## Must NOT Have
- No Firebase Client SDK usage — Admin SDK only
- No direct `admin.auth()` calls in controllers — go through AuthService
- No logging of tokens or email addresses

## Follow Existing Patterns From
- `.claude/rules/http.md` — POST for actions, Zod validation, status codes (400, 401, 422)
- `.claude/rules/code-standards.md` — verb-first function names, max 3 params
- `.claude/rules/node.md` — centralized `verifyFirebaseToken()`
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] Token verification errors always return 401, not 500
- [ ] Duplicate registration returns 422, not a raw DB error
- [ ] Validation errors return 400 with structured field errors
- [ ] No passwords stored anywhere

## Ready to Ship

- [ ] `POST /auth/register` creates user and returns data
- [ ] `POST /auth/login` returns existing user data
- [ ] Invalid tokens → 401
- [ ] Duplicate user → 422
- [ ] Missing fields → 400
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should register return `201` (created) or `200` (success)?
- [ ] What if the Firebase token doesn't have an `email` claim (e.g., phone auth)? Reject or allow?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Firebase Admin verify ID token: https://firebase.google.com/docs/auth/admin/verify-id-tokens

## Codebase Location

- Feature path: `src/services/auth.service.ts`, `src/controllers/auth.controller.ts`, `src/routes/auth.routes.ts`
- Related code: `src/services/user.service.ts` (Task 4.0), `src/config/firebase.ts` (Task 5.0)
</context>

## Subtasks

- [ ] 6.1 Create Zod schemas for register and login requests
- [ ] 6.2 Create `src/services/auth.service.ts` with `registerUser` and `loginUser`
- [ ] 6.3 Create `src/controllers/auth.controller.ts` with `handleRegister` and `handleLogin`
- [ ] 6.4 Create `src/routes/auth.routes.ts` with POST routes
- [ ] 6.5 Register auth routes in `src/app.ts` (before auth middleware)
- [ ] 6.6 Write and run tests

## Success Criteria

- Register with valid token and name creates a user and returns `{ data: user }`
- Login with valid token returns `{ data: user }`
- Register with duplicate firebaseId returns 422
- Login with unregistered user returns 404
- Invalid token returns 401
- Missing body fields return 400 with field errors

## Task Tests

- [ ] Unit test: `registerUser` — creates user on valid token (mock Firebase + UserService)
- [ ] Unit test: `registerUser` — throws `BusinessRuleError` on duplicate registration
- [ ] Unit test: `loginUser` — returns user on valid token
- [ ] Unit test: `loginUser` — throws `NotFoundError` when user not registered
- [ ] Unit test: Zod schemas reject invalid payloads
- [ ] Integration test: `POST /auth/register` with valid payload → 200 + user data
- [ ] Integration test: `POST /auth/register` with missing name → 400 + field errors
- [ ] Integration test: `POST /auth/login` with valid payload → 200 + user data
- [ ] Integration test: `POST /auth/login` with unregistered user → 404

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `src/services/auth.service.ts`
- `src/services/auth.service.test.ts`
- `src/controllers/auth.controller.ts`
- `src/routes/auth.routes.ts`
- `src/services/user.service.ts` (from Task 4.0)
- `src/config/firebase.ts` (from Task 5.0)
