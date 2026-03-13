# Copilot AI Setup (from `.claude`)

This guide explains how the existing `.claude` configuration was translated to GitHub Copilot configuration in VS Code.

## What was translated

### 1) Rules (`.claude/rules`) → Copilot Instructions

Created:

- `.github/copilot-instructions.md` (global project behavior)
- `.github/instructions/code-standards.instructions.md`
- `.github/instructions/node.instructions.md`
- `.github/instructions/http.instructions.md`
- `.github/instructions/database.instructions.md`
- `.github/instructions/logging.instructions.md`
- `.github/instructions/tests.instructions.md`

How it maps:

- `.claude/rules/code-standards.md` → `code-standards.instructions.md`
- `.claude/rules/node.md` → `node.instructions.md`
- `.claude/rules/http.md` → `http.instructions.md`
- `.claude/rules/database.md` → `database.instructions.md`
- `.claude/rules/logging.md` → `logging.instructions.md`
- `.claude/rules/tests.md` → `tests.instructions.md`

### 2) Commands (`.claude/commands`) → Copilot Prompts

Created:

- `.github/prompts/create-prd.prompt.md`
- `.github/prompts/create-techspec.prompt.md`
- `.github/prompts/create-tasks.prompt.md`
- `.github/prompts/execute-task.prompt.md`
- `.github/prompts/execute-review.prompt.md`
- `.github/prompts/execute-qa.prompt.md`
- `.github/prompts/execute-bugfix.prompt.md`

How it maps:

- `.claude/commands/create-prd.md` → `create-prd.prompt.md`
- `.claude/commands/create-techspec.md` → `create-techspec.prompt.md`
- `.claude/commands/create-tasks.md` → `create-tasks.prompt.md`
- `.claude/commands/execute-task.md` → `execute-task.prompt.md`
- `.claude/commands/execute-review.md` → `execute-review.prompt.md`
- `.claude/commands/execute-qa.md` → `execute-qa.prompt.md`
- `.claude/commands/execute-bugfix.md` → `execute-bugfix.prompt.md`

## What cannot be translated 1:1

- Claude-specific **agents** and **skills** do not have direct Copilot runtime equivalents.
- In Copilot, the closest replacement is:
  - project instructions (`.github/copilot-instructions.md` + `.github/instructions/*`)
  - reusable prompt files (`.github/prompts/*`)

## VS Code setup steps

1. Open this repository in VS Code.
2. Ensure GitHub Copilot Chat is installed and enabled.
3. Keep instruction files in `.github/` (already created).
4. Use prompt files in `.github/prompts/` as reusable workflows.
5. In Copilot Chat, reference the desired prompt flow (for example, "use create-techspec prompt").

## Recommended usage flow

Use this sequence for feature delivery:

1. `create-prd`
2. `create-techspec`
3. `create-tasks`
4. `execute-task`
5. `execute-review`
6. `execute-qa`
7. `execute-bugfix` (when needed)

## Maintenance

When you update `.claude/rules` or `.claude/commands`, also update:

- matching `.github/instructions/*.instructions.md`
- matching `.github/prompts/*.prompt.md`

This keeps Claude and Copilot behavior aligned.