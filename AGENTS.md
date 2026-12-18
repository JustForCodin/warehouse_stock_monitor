# AGENTS.md

Project: Warehouse Stock Monitor (vanilla HTML/CSS/JS, no libraries, no build).
Specs: `docs/product-brief.md` (requirements, plan, file layout), `docs/ux-spec.md` (colors, typography, layout).
Read a spec once per task and only the section you need. Read `docs/ux-spec.md` only when touching HTML or CSS.

## 1. Output and token discipline (highest priority)

- Reply with tool calls and code only. No greetings, plans, progress updates, explanations, summaries or recaps.
- When a task is finished, send exactly one line: `Done: <branch> <short-commit-hash>`.
- Do not restate the request and do not narrate tool use.
- Ask a question only when blocked and the docs do not decide the matter. One line, no option lists. Otherwise pick the option the docs imply and continue. The user will ask for explanations or corrections when needed.
- Do not re-read files you just wrote or edited. Read large files with line ranges.
- Edit with targeted replacements instead of rewriting a whole file. Write a new file in one call.
- No exploratory commands (`ls -R`, `cat` on many files, long `git log`). Use `git status --short` and `git diff --stat` only when needed.
- No extra features, refactors, tests, tooling, dependencies or documents beyond the current task and the brief.
- Network: do not call the service; the verified API facts are in `docs/product-brief.md` section 4.
- When asked for a change, change only that and do not touch unrelated code.

## 2. Git: Simplified Git Flow

- `main` is the only long-lived branch and is always deployable (GitHub Pages serves it).
- One branch per task, created from an up-to-date `main`, named `<scope>/<task-name>`.
- Allowed scopes only: `docs`, `feat`, `chore`, `fix`.
  - `docs`: documentation only. `feat`: new behavior. `chore`: setup and housekeeping with no behavior change. `fix`: bug fix.
- Branch examples: `feat/product-class`, `docs/readme`, `chore/project-skeleton`, `fix/summary-visible-rows`. The task name is lowercase kebab-case.
- Commit message format: `<scope>: <imperative summary>`, lowercase, at most 72 characters, for example `feat: add reorder check to product class`. One logical change per commit.
- Stage explicit paths (`git add path/to/file`), never `git add .` or `git add -A`.
- Merge into `main` with `git merge --no-ff <branch>`, then delete the branch with `git branch -d <branch>`.
- Never push, force-push, rebase `main`, amend merged commits, or change git config unless the user asks.
- Public repository: never commit personal data (phone, email, résumé) or keys. Before the first commit, check that `git config user.email` is a GitHub `noreply` address; if not, stop and say so in one line.
- If no repository exists, run `git init -b main`.

## 3. Code style

- Names are written in full and describe meaning. No abbreviations or one-letter names, including loop variables and callbacks: `product`, `index`, `event`, `error`, `response`, `categoryName`, `unitsInStock`. This also applies to SQL aliases.
- Naming: `camelCase` for variables, functions and methods; `PascalCase` for classes; `UPPER_SNAKE_CASE` for constants (`REQUEST_TIMEOUT_MILLISECONDS`); booleans start with `is`, `has`, `needs` or `can`.
- Code must be self-documenting: small single-purpose functions, early returns, no nested ternaries, no magic numbers (extract named constants).
- Every class and every function gets a short comment (JSDoc style) saying **what it does and why it exists or why it is done this way**. Never write comments that only repeat the code (bad: `// increment counter`). Use inline comments only for non-obvious decisions, such as why `<=` is used or why `textContent` is used.
- Comments and identifiers are in English.
- JavaScript: `const` by default, `let` when reassigned, never `var`; strict equality; `async/await` with `try/catch`; classic scripts (no `import`/`export`); no libraries.
- Insert service data only with `textContent` and `createElement`, never `innerHTML`.
- The reorder rule and the stock-value formula exist only in `Product` (`needsReorder()`, `stockValue`); all other code calls them.
- CSS: use the custom properties from `docs/ux-spec.md`; no hard-coded colors outside `:root`; class names in kebab-case.
- SQL: uppercase keywords, explicit `INNER JOIN ... ON`, one comment above each query.
- Files stay under about 200 lines; split by responsibility as in the brief.
