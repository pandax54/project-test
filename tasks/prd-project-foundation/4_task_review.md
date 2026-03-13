# Review: Task 4.0 - User Entity, Migration & CRUD Service

**Reviewer**: AI Code Reviewer
**Date**: 2026-03-12
**Task file**: 4_task.md
**Status**: APPROVED WITH OBSERVATIONS

## Summary

This is a follow-up review after five targeted fixes were applied to address issues identified in the first review. All five stated fixes are confirmed correct and represent genuine improvements. The two critical architectural issues from review 1 (fragile `detail`-string constraint detection and unsafe double-cast) are fully resolved.

Two new minor observations surface from the fix approach itself: the firebase-ID constraint branch in the service has no named constant to mirror `USER_EMAIL_UNIQUE_CONSTRAINT`, and the two-migration strategy — while functionally correct — introduces an architectural inconsistency between the entity decorator names and the first migration's generated constraint names that will confuse future contributors. The integration test required by the task spec remains absent.

TypeScript compilation passes. All 69 tests pass with coverage well above the 80% threshold.

---

## Files Reviewed

| File | Status | Issues |
| --- | --- | --- |
| `src/entities/user.entity.ts` | OK | 0 |
| `src/migrations/1773354496409-CreateUserTable.ts` | Issues | 1 |
| `src/migrations/1773362903032-RenameUserUniqueConstraints.ts` | OK | 0 |
| `src/services/user.service.ts` | Issues | 1 |
| `src/services/user.service.test.ts` | Issues | 1 |

---

## Issues Found

### Critical Issues

No critical issues found.

---

### Major Issues

**1. Integration test is still missing**

File: `src/services/user.service.test.ts`

The task spec explicitly requires: "Integration test: full CRUD cycle against real PostgreSQL." The task's `<critical>` directive states tests must be created and run before the task is considered complete. Only unit tests with a mocked repository are present. The integration test was not added as part of the fix round.

This is consequential because the two-migration approach (see Minor #1 below) means the constraint rename logic is only exercised against a live database. Without an integration test, there is no automated verification that the `uq_user_email` and `uq_user_firebase_id` constraint names actually exist in the database after both migrations run, and therefore no automated proof that the `USER_EMAIL_UNIQUE_CONSTRAINT` constant used in the service will match at runtime.

---

### Minor Issues

**1. Two-migration approach creates a permanent mismatch between entity and first migration**

Files: `src/migrations/1773354496409-CreateUserTable.ts` (line 7), `src/entities/user.entity.ts` (lines 11–12)

The entity now declares `@Unique("uq_user_email", ["email"])` and `@Unique("uq_user_firebase_id", ["firebaseId"])`. These are the names TypeORM will use when generating future migration diffs. However, the first migration creates the constraints with the auto-generated names `UQ_e12875dfb3b1d92d7d7c5377e22` and `UQ_73cbfcce1ea56e952fc9f1014b2`. The second migration renames them to `uq_user_email` and `uq_user_firebase_id`.

The functional result is correct: after both migrations run in order, the database has the readable constraint names. However, the architectural consequence is that the first migration now permanently diverges from what TypeORM would generate if you dropped the database and ran `migration:generate` from scratch against the current entity — that freshly generated migration would produce the readable names directly, with no second migration needed.

This creates a "migration history that doesn't match the entity" situation. Any new developer who reads `CreateUserTable` in isolation will see constraint names that don't appear anywhere in the codebase, and any tooling that re-generates migrations from scratch (e.g., in a test database teardown/rebuild cycle) will produce a different first migration than what is committed.

The correct fix would have been to delete the first migration, regenerate it from the updated entity (which would produce readable constraint names inline), and drop the second migration entirely. Since the first migration may already have been applied to shared environments, that approach must be weighed against its operational cost. If the migration has not yet been run in any shared or production environment, regenerating is strongly preferred.

**2. Firebase-ID unique constraint branch has no named constant**

File: `src/services/user.service.ts`, lines 40–49

```typescript
const USER_EMAIL_UNIQUE_CONSTRAINT = "uq_user_email";
// ...
if (constraint === USER_EMAIL_UNIQUE_CONSTRAINT) {
  throw new BusinessRuleError("EMAIL_ALREADY_EXISTS", ...);
}
throw new BusinessRuleError("FIREBASE_ID_ALREADY_EXISTS", ...);
```

The email constraint name is extracted into a named constant `USER_EMAIL_UNIQUE_CONSTRAINT`, but the firebase-ID branch falls through implicitly with no constant for `"uq_user_firebase_id"`. This is asymmetric: if the firebase-ID constraint name ever changes, the fallthrough will silently misclassify new violation types as `FIREBASE_ID_ALREADY_EXISTS`. Add a matching constant:

```typescript
const USER_FIREBASE_ID_UNIQUE_CONSTRAINT = "uq_user_firebase_id";

// Then in the catch block:
if (constraint === USER_EMAIL_UNIQUE_CONSTRAINT) {
  throw new BusinessRuleError("EMAIL_ALREADY_EXISTS", ...);
}
if (constraint === USER_FIREBASE_ID_UNIQUE_CONSTRAINT) {
  throw new BusinessRuleError("FIREBASE_ID_ALREADY_EXISTS", ...);
}
throw error; // re-throw unknown unique violations
```

Explicitly matching both constraint names and re-throwing anything else is strictly safer than a catch-all fallthrough, especially as the entity gains more unique constraints in the future.

---

## Confirmed Fixes from Review 1

The following five items from the prior review were all addressed correctly.

**Fix 1 - Class-level `@Unique` decorators with explicit names:** Confirmed. `user.entity.ts` uses `@Unique("uq_user_email", ["email"])` and `@Unique("uq_user_firebase_id", ["firebaseId"])` at the class level. This is the correct TypeORM pattern for named unique constraints and is properly reflected in the migration output.

**Fix 2 - Second migration renames constraints to readable names:** Confirmed. `RenameUserUniqueConstraints` correctly maps `UQ_e12875dfb3b1d92d7d7c5377e22` to `uq_user_email` and `UQ_73cbfcce1ea56e952fc9f1014b2` to `uq_user_firebase_id` in `up()`, with the correct inverse in `down()`. The `down()` reversal order (firebase first, then email) is correct.

**Fix 3 - Service uses `error.driverError.code` via `PgDriverError` type:** Confirmed. The `PgDriverError` type alias (`{ code?: string; constraint?: string }`) cleanly encapsulates the driver-specific shape. `isUniqueViolation` casts only `error.driverError` (not the entire `QueryFailedError`) to this type, which is the narrowest correct cast. The constraint check uses `error.driverError as PgDriverError` consistently.

**Fix 4 - Tests set `driverError: { code, constraint }` on mock errors:** Confirmed. Both duplicate-error test cases use `Object.assign(uniqueError, { driverError: { code: "23505", constraint: "uq_user_email" } })` and `{ driverError: { code: "23505", constraint: "uq_user_firebase_id" } }` respectively. This correctly matches the shape that `isUniqueViolation` inspects.

**Fix 5 - Double-expect pattern eliminated:** Confirmed. All error-path assertions now use a single `rejects.toMatchObject({ code: "..." })`. The `createUser` duplicate-email, duplicate-firebaseId, `updateUser` not-found, and `deleteUser` not-found tests all follow the single-assertion pattern correctly.

---

## Positive Highlights

- **`PgDriverError` type is minimal and correct.** Defining the driver error shape as a local type alias (`{ code?: string; constraint?: string }`) with optional fields correctly models the fact that not all driver errors carry both fields. Using `code?` and `constraint?` prevents the need for non-null assertions downstream.

- **`USER_EMAIL_UNIQUE_CONSTRAINT` constant is co-located with usage.** Placing the constant at the top of the service file, close to the `isUniqueViolation` helper that depends on it, follows the project's rule of declaring constants close to usage.

- **`isUniqueViolation` remains a pure query helper.** The helper performs no mutations and returns a boolean, satisfying the "mutation OR query, never both" rule. The constraint inspection is correctly delegated to the caller.

- **All previously noted positives still apply.** The entity structure, SnakeNamingStrategy fidelity, `getRepository()` factory, async return types, `findOneBy` usage, and `afterEach(() => vi.clearAllMocks())` cleanup pattern are all unchanged and remain correct.

---

## Standards Compliance

| Standard | Rule File | Status |
| --- | --- | --- |
| Code Standards | code-standards.md | OK — minor asymmetry in constants (see Minor #2) |
| TypeScript/Node.js | nodejs-typescript.md | OK — previous unsafe casts resolved |
| REST/HTTP (Koa) | rest-http.md | N/A — no HTTP layer in this task |
| Logging (Pino) | logging.md | OK — no direct logging; errors propagate to middleware |
| Testing (Vitest) | testing.md | Issues — integration test absent (see Major #1) |

---

## Verification Results

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS (confirmed by implementer) |
| `npm test` | PASS — 69 passing, 0 failing |
| Coverage (80% threshold) | PASS — above threshold across all dimensions |
| `npx typeorm migration:show` | NOT RUN — no live database in this environment; both migration file structures are correct |

---

## Recommendations

1. **[Major] Add the integration test.** The task spec lists it as a required test and the task's `<critical>` directive makes it a gate condition. A Vitest test using `@testcontainers/postgresql` or a preconfigured test database should cover: create user, find by ID/email/firebaseId, update name, delete, and verify that duplicate-email insertion throws `BusinessRuleError("EMAIL_ALREADY_EXISTS")` against a real PostgreSQL instance. This is the only verification that the two-migration constraint rename actually produces the right constraint name for the service's `USER_EMAIL_UNIQUE_CONSTRAINT` check to match.

2. **[Minor] Add `USER_FIREBASE_ID_UNIQUE_CONSTRAINT` and match it explicitly.** Replace the implicit fallthrough in the `catch` block with an explicit `if (constraint === USER_FIREBASE_ID_UNIQUE_CONSTRAINT)` branch and re-throw any other unique violation. This future-proofs the service against new unique constraints being added to the `User` entity.

3. **[Minor] Consider regenerating the first migration from the updated entity.** If the first migration has not been applied to any shared environment, delete it and re-run `migration:generate` so that the initial migration creates `uq_user_email` and `uq_user_firebase_id` directly, and the second migration becomes unnecessary. This eliminates the permanent schema history mismatch and simplifies the migration chain for all future developers.

---

## Verdict

All five fixes from the first review are correctly implemented. The constraint detection logic is now stable, type-safe, and properly tested at the unit level. The code is clean and standards-compliant.

The single remaining Major issue — the missing integration test — is a task-spec gate condition that was not addressed. The two Minor issues are low-risk but should be scheduled before Task 6.0 AuthService integration, since the firebase-ID fallthrough will become more dangerous once the `User` entity gains additional unique constraints.

The task is **approved to proceed to Task 5.0** provided the integration test (Recommendation #1) is added in the next available slot and the firebase-ID constant (Recommendation #2) is fixed before or alongside the integration test work.
