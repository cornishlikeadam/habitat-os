# Habitat OS agent collaboration rules

These rules apply to every human or AI agent working in this repository.

## Mandatory first step

- Read `PROJECT_BRIEF.md` in full before planning, prompting, designing, or editing anything.
- Treat `PROJECT_BRIEF.md` as the product and spatial source of truth. If implementation and brief conflict, stop and resolve the conflict explicitly.
- Begin every delegated agent prompt or subtask with: **"Read `PROJECT_BRIEF.md` first and treat it as the source of truth."**
- Re-read the brief after pulling changes that modify it.

## Source of truth

- Treat GitHub and the `main` branch as the durable project record.
- Begin by checking the current branch and repository status.
- Fetch recent remote changes before starting when network access is available.
- Never discard, overwrite, or reformat unrelated user or agent work.

## Parallel work

- Use one short-lived branch per task or agent, named `agent/<short-task-name>`.
- Scope work so agents do not edit the same files unless they coordinate first.
- Make small commits with clear, imperative messages.
- Push completed commits and use a pull request for substantial changes.
- Do not force-push shared branches or rewrite published history.

## Keep the project current

- Commit relevant source, configuration, documentation, and reproducible assets.
- Never commit secrets, credentials, access tokens, private keys, dependency caches, or machine-specific files.
- Add generated output only when it is an intentional deliverable or needed for review.
- Update `README.md` when setup, structure, or major behavior changes.
- Update `PROJECT_BRIEF.md` when verified dimensions, layout decisions, or accessibility assumptions change.
- Before handoff, run the relevant checks and report the branch, commit, verification, and remaining work.

## Safety

- Preserve the supplied source PDFs unless the user explicitly requests changes.
- Confirm targets before destructive operations.
- Resolve conflicts with another agent's work deliberately; never choose a side automatically.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
