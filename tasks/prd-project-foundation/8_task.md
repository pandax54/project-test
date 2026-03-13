# Task 8.0: Firebase Auth Emulator Setup

## Overview

Configure the Firebase Auth Emulator for local development: create `firebase.json`, add npm scripts for starting the emulator, update `.env.example`, and verify the full auth flow works end-to-end against the emulator.

<vision>
### What are we building?

The local development authentication environment. Developers will run the Firebase Auth Emulator alongside the server so they can test register/login flows without real Firebase credentials.

### Why are we building it?

Without the emulator, developers need real Firebase credentials and a network connection to test any authenticated feature. The emulator enables fully offline, self-contained development and makes automated testing possible.

### How does it connect to everything else?

- The Admin SDK (Task 5.0) auto-detects `FIREBASE_AUTH_EMULATOR_HOST` and routes all auth calls to the emulator
- Auth endpoints (Task 6.0) work identically against real Firebase or the emulator
- Future tests (Task 9.0) can use the emulator for integration testing

### What does success look like?

- `firebase emulators:start --only auth` starts the Auth Emulator on port 9099
- Setting `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` in `.env` makes the backend use the emulator
- The full register/login flow works against the emulator
- The Emulator UI is accessible at `http://127.0.0.1:4000/auth`
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-4.1: When `FIREBASE_AUTH_EMULATOR_HOST` is set, app uses the emulator
- FR-4.2: Register flow works with the emulator
- FR-4.3: Login flow works with the emulator
- FR-4.4: Token verification works with emulator-generated tokens
- FR-4.5: Switching requires only changing the env var
</requirements>

## Implementation Details

See **techspec.md** section: "Integration Points > Firebase Admin SDK" and "Technical Considerations > Known Risks".

<foundation>
### Data Model

No entities.

#### Migrations

None.

#### Seed Data

None.

### Dependencies

#### Requires (inputs)

- Task 5.0: Firebase Admin SDK initialized (auto-detects emulator)
- Task 6.0: Auth endpoints (register/login) working
- Firebase CLI installed: `npm install -g firebase-tools`
- Java 11+ installed (required by the emulator)

#### Provides (outputs)

- `firebase.json` — Firebase project config with Auth Emulator settings
- `.firebaserc` — Firebase project alias config
- Updated `.env.example` with `FIREBASE_AUTH_EMULATOR_HOST`
- npm scripts: `emulator:start`, `dev:full` (starts both emulator and server)
- Documentation in README for emulator setup

#### Third-party integrations

- Firebase CLI (`firebase-tools`)
- Firebase Auth Emulator (bundled with CLI)
</foundation>

<implementation>
## Core Behavior

**`firebase.json`:**
```json
{
  "emulators": {
    "auth": {
      "port": 9099
    },
    "ui": {
      "enabled": true,
      "port": 4000
    }
  }
}
```

**`.firebaserc`:**
```json
{
  "projects": {
    "default": "enhanced-games-gc"
  }
}
```

**`.env.example` updates:**
```
# Firebase Auth Emulator (uncomment for local development)
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
```

**npm scripts to add:**
- `"emulator:start": "firebase emulators:start --only auth"`
- `"dev:full": "npm run emulator:start & npm run dev"` (or use `concurrently`)

**Verification steps (manual):**
1. Start emulator: `npm run emulator:start`
2. Start server: `npm run dev` (with `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`)
3. Create a test user via Emulator UI at `http://127.0.0.1:4000/auth`
4. Use the Firebase Client SDK (or REST API) to sign in and get an ID token
5. Call `POST /auth/register` with the token → should create a local user
6. Call `POST /auth/login` with the token → should return the user

**Emulator REST API (for creating test users programmatically):**
- Create user: `POST http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`
- Sign in: `POST http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`

## Edge Cases

- Java not installed: `firebase emulators:start` fails with clear error — document in README
- Port 9099 already in use: Firebase CLI reports the conflict
- Emulator not started but `FIREBASE_AUTH_EMULATOR_HOST` is set: `verifyIdToken` fails with connection refused → 401
- Forgetting to set `FIREBASE_AUTH_EMULATOR_HOST`: Admin SDK calls real Firebase (may fail without credentials)
</implementation>

<constraints>
## Must Have
- `firebase.json` with Auth Emulator config
- `.firebaserc` with the project ID
- `FIREBASE_AUTH_EMULATOR_HOST` documented in `.env.example`
- npm script to start the emulator

## Must NOT Have
- No custom mock/simulation code — use the official emulator only
- No Firebase credentials committed to git
- No changes to the application code — emulator works via env var only

## Follow Existing Patterns From
- Firebase Emulator docs: https://firebase.google.com/docs/emulator-suite/connect_auth
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] Application code has ZERO changes — emulator is purely config + env var
- [ ] No Firebase credentials in version control

## Ready to Ship

- [ ] `firebase emulators:start --only auth` starts successfully
- [ ] Emulator UI accessible at `http://127.0.0.1:4000/auth`
- [ ] Full register/login flow works against the emulator
- [ ] README documents emulator prerequisites (Java, Firebase CLI)
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should `firebase-tools` be a devDependency or a global install?
- [ ] Should we add `concurrently` to run emulator + dev server in one command?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Firebase Emulator setup: https://firebase.google.com/docs/emulator-suite/install_and_configure
- Connect to Auth Emulator: https://firebase.google.com/docs/emulator-suite/connect_auth

## Codebase Location

- Feature path: `firebase.json`, `.firebaserc` (root)
- Related code: `src/config/firebase.ts` (Task 5.0), `.env.example`
</context>

## Subtasks

- [ ] 8.1 Create `firebase.json` with Auth Emulator configuration
- [ ] 8.2 Create `.firebaserc` with project ID
- [ ] 8.3 Update `.env.example` with `FIREBASE_AUTH_EMULATOR_HOST`
- [ ] 8.4 Add npm scripts for emulator (`emulator:start`, optionally `dev:full`)
- [ ] 8.5 Add `firebase-tools` as a devDependency (or document global install)
- [ ] 8.6 Verify full auth flow against the emulator (manual test)
- [ ] 8.7 Document emulator setup in README (prerequisites, how to start)

## Success Criteria

- Firebase Auth Emulator starts on port 9099
- Emulator UI is accessible
- Register endpoint works with emulator-generated tokens
- Login endpoint works with emulator-generated tokens
- No application code changes were required

## Task Tests

- [ ] Manual test: start emulator, create user via Emulator UI, get ID token, call register → success
- [ ] Manual test: call login with the same token → returns user
- [ ] Manual test: stop emulator, call register → 401 (connection refused)
- [ ] Integration test (optional): use emulator REST API to create user + sign in, then test register/login endpoints programmatically

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `firebase.json`
- `.firebaserc`
- `.env.example`
- `package.json` (new scripts)
- `README.md` (new or updated)
