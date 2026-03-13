# Task 7.0: User CRUD Endpoints (Protected)

## Overview

Create the `UserController`, Zod validation for updates, and routes for `GET /users/:id`, `PUT /users/:id`, and `DELETE /users/:id`. All routes are protected by the auth middleware from Task 5.0.

<vision>
### What are we building?

Three protected REST endpoints for user management. These allow authenticated users to view, update, and delete user records.

### Why are we building it?

The iOS app needs to read and update user profiles. These endpoints also serve as the reference implementation for how protected CRUD routes work in this project.

### How does it connect to everything else?

- Uses `UserService` from Task 4.0 for all database operations
- Protected by auth middleware from Task 5.0 (`ctx.state.user` is populated)
- Mounted in `src/app.ts` AFTER auth middleware
- Uses error classes from Task 3.0 and response types from Task 3.0

### What does success look like?

- Authenticated requests to `/users/:id` return/update/delete user data
- Unauthenticated requests return 401
- Non-existent users return 404
- Invalid update payloads return 400
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- Tech spec endpoints: `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id` — all require auth
- Zod validation for update payload
- Standard response envelopes
- Proper status codes: 200, 400, 401, 404
</requirements>

## Implementation Details

See **techspec.md** sections: "Implementation Design > API Endpoints" and "Implementation Design > Request Validation" (`updateUserSchema`).

<foundation>
### Data Model

No new entities — uses User entity from Task 4.0.

#### Migrations

None.

#### Seed Data

None.

### Dependencies

#### Requires (inputs)

- Task 4.0: `UserService` (findUserById, updateUser, deleteUser)
- Task 5.0: Auth middleware (routes are protected)
- Task 3.0: Error classes, response types, app.ts

#### Provides (outputs)

- `src/controllers/user.controller.ts` — request handlers
- `src/routes/user.routes.ts` — protected CRUD routes
- Zod schema for update validation

#### Third-party integrations

None.
</foundation>

<implementation>
## Core Behavior

**Zod schema:**

```typescript
const updateUserSchema = z.object({
  name: z.string().min(1).max(255).optional(),
});
```

**`src/controllers/user.controller.ts`:**

`handleGetUser(ctx)`:
1. Extract `id` from `ctx.params.id`
2. Call `userService.findUserById(id)`
3. If not found: throw `NotFoundError("USER_NOT_FOUND", "User not found")`
4. `ctx.status = 200; ctx.body = { data: user }`

`handleUpdateUser(ctx)`:
1. Extract `id` from `ctx.params.id`
2. Validate `ctx.request.body` with `updateUserSchema`
3. If invalid: 400 with field errors
4. Call `userService.updateUser(id, body)`
5. `ctx.status = 200; ctx.body = { data: updatedUser }`

`handleDeleteUser(ctx)`:
1. Extract `id` from `ctx.params.id`
2. Call `userService.deleteUser(id)`
3. `ctx.status = 200; ctx.body = { data: { deleted: true } }`

**`src/routes/user.routes.ts`:**
- `GET /users/:id` → `handleGetUser`
- `PUT /users/:id` → `handleUpdateUser`
- `DELETE /users/:id` → `handleDeleteUser`

**Registration in `app.ts`:**
- User routes are mounted AFTER auth middleware so all routes are protected

## Edge Cases

- Non-UUID format for `:id` param: TypeORM may throw — catch and return 400
- User deleted between auth check and request: 404
- Empty update body (no fields): Zod allows (all optional) — update is a no-op, return current user
- Updating another user's profile: currently allowed (no ownership check) — flag for future task
</implementation>

<constraints>
## Must Have
- All routes require authentication (behind auth middleware)
- `PUT` for full/partial update with Zod validation
- Standard error envelope for all error responses
- Controllers only call UserService — no direct DB access

## Must NOT Have
- No direct database queries in controllers
- No public access to these routes
- No logging of user emails or personal data

## Follow Existing Patterns From
- `.claude/rules/http.md` — REST naming, PUT for replacement, status codes
- `.claude/rules/code-standards.md` — verb-first functions
- Auth controller from Task 6.0 — same pattern for validation and response
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] All routes require authentication
- [ ] Non-existent user returns 404, not 500
- [ ] Validation errors return 400 with field errors

## Ready to Ship

- [ ] GET returns user data for valid ID
- [ ] PUT updates and returns updated user
- [ ] DELETE removes user and confirms
- [ ] All error cases return correct status codes
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should users only be able to update/delete their own profile (ownership check via `ctx.state.user.uid`)?
- [ ] Should DELETE return 200 with a body or 204 with no body?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`

## Codebase Location

- Feature path: `src/controllers/user.controller.ts`, `src/routes/user.routes.ts`
- Related code: `src/services/user.service.ts` (Task 4.0), `src/controllers/auth.controller.ts` (Task 6.0)
</context>

## Subtasks

- [ ] 7.1 Create Zod schema for update user validation
- [ ] 7.2 Create `src/controllers/user.controller.ts` with GET, PUT, DELETE handlers
- [ ] 7.3 Create `src/routes/user.routes.ts`
- [ ] 7.4 Register user routes in `src/app.ts` after auth middleware
- [ ] 7.5 Write and run tests

## Success Criteria

- `GET /users/:id` with valid auth returns user data
- `PUT /users/:id` with valid auth and body updates the user
- `DELETE /users/:id` with valid auth removes the user
- All routes return 401 without authentication
- Non-existent user returns 404
- Invalid update body returns 400

## Task Tests

- [ ] Unit test: `handleGetUser` returns user for valid ID
- [ ] Unit test: `handleGetUser` throws `NotFoundError` for non-existent ID
- [ ] Unit test: `handleUpdateUser` validates body and updates user
- [ ] Unit test: `handleUpdateUser` returns 400 for invalid body
- [ ] Unit test: `handleDeleteUser` deletes user
- [ ] Integration test: `GET /users/:id` → 200 with user data (authenticated)
- [ ] Integration test: `GET /users/:id` → 401 without auth token
- [ ] Integration test: `GET /users/:id` → 404 for non-existent user
- [ ] Integration test: `PUT /users/:id` → 200 with updated data
- [ ] Integration test: `DELETE /users/:id` → 200 with confirmation

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `src/controllers/user.controller.ts`
- `src/controllers/user.controller.test.ts`
- `src/routes/user.routes.ts`
- `src/services/user.service.ts` (from Task 4.0)
- `src/middlewares/auth.middleware.ts` (from Task 5.0)
- `src/app.ts` (updated)
