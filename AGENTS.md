# Habitat OS agent collaboration rules

These rules apply to every human or AI agent working in this repository.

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
- Before handoff, run the relevant checks and report the branch, commit, verification, and remaining work.

## Safety

- Preserve the supplied source PDFs unless the user explicitly requests changes.
- Confirm targets before destructive operations.
- Resolve conflicts with another agent's work deliberately; never choose a side automatically.
