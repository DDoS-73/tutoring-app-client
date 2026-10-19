---
name: code-review-excellence
description: |
  Multi-axis code review for Angular / TypeScript / SCSS code: correctness and hidden bugs, SOLID and architecture,
  code simplification, project consistency, readability, security, performance. Produces a verdict,
  a TL;DR table, a detailed block per issue (ISSUE / WHAT A PROBLEM / SUGGESTED FIX / OPENED QUESTION) and standalone
  open questions.
  Use before merging any change; when reviewing a diff, branch, commit, pull request or pasted code written by you,
  another agent or a human; for architecture reviews, simplification checks, security or performance audits,
  finding bugs, or checking code quality.
disable-model-invocation: true
allowed-tools:
  - Read
  - Grep
  - Glob
  - Bash
  - LSP
  - Agent
  - WebFetch
---

# Code Review Excellence

Review a change in seven passes and report only findings you can prove. The output is a decision document: verdict, TL;DR table, then one detailed block per issue.

**Approval standard:** approve when the change clearly improves overall code health and follows the project's conventions, even if it isn't how you would have written it. Block only on what makes the codebase worse.

## Ground rules

- **Review, don't edit.** Change no files during a review. Offer fixes after the report.
- **Project conventions beat generic advice.** `CLAUDE.md` files, memory notes and existing code patterns override anything in `reference/`. Generic thresholds (file size, method count) apply only where the project sets none.
- **Prove every finding.** A finding needs a `file:line` and either a concrete failure scenario (input/state → wrong result) or a concrete cost (what gets harder, for whom, because of this change). If you can't produce one, drop the finding or move it to **Open questions**.
- **Be direct.** State problems plainly; never soften a real bug into "might be a minor concern". Ask only when the answer is genuinely unknowable from the code — that is what an issue's OPENED QUESTION and the report's Open questions section are for.
- **No rubber stamps, no padding.** A few high-conviction findings beat a long list. If there is one structural problem and ten nits, the structural problem _is_ the review.
- **Don't do the linter's job.** Skip formatting, import order and anything Prettier/ESLint enforce, unless the diff shows those tools weren't run.
- **Judge the resulting code, not the diff size.** A three-line change can still bolt a branch onto an unrelated flow or push a file past a healthy size.

## Step 1 — Scope and context

1. **Identify the target** and get the diff:

   | Target              | Command                                                              |
   | ------------------- | -------------------------------------------------------------------- |
   | Uncommitted work    | `git diff HEAD` plus `git status` for untracked files                |
   | Current branch      | `git diff <base>...HEAD` (base = main branch from CLAUDE.md or git)  |
   | Commit(s)           | `git show <sha>`                                                     |
   | Pull request        | `gh pr view <n>` and `gh pr diff <n>`                                |
   | Path or pasted code | Review as given; the surrounding repo is still context               |

   If the user didn't name a target: uncommitted changes if any, otherwise the current branch against its base. Say which in the report.

2. **Understand intent** from the PR description, commit messages, linked task or spec. If intent is unclear, ask instead of guessing: in the issue's OPENED QUESTION when a finding depends on it, otherwise under Open questions.
3. **Measure size** with `git diff --stat`. Over ~400 changed lines → [large-diff mode](#large-diff-mode). Around 1000 → also report "split this change". A change that mixes a refactor with new behavior is two changes.
4. **Collect project rules.** Read every `CLAUDE.md` from the repo root down to the changed folders, any loaded memory notes, and lint/format configs. Write yourself a short rule list; Passes C and D check the diff against it.
5. **Load stack references** for the file types in the diff ([references](#references)). Always load `reference/common-bugs-checklist.md`.

## Step 2 — Read before judging

- Read each changed file **in full**, not only the hunks; hunks hide the invariants around them.
- For every changed or new exported symbol (function, class, input/output, type, route, query key, endpoint constant), list its usages with LSP `findReferences`, falling back to Grep. These callers are the hidden-bug surface for Pass A.
- If tests exist, read them first: they show what the author believes the code does.

## Step 3 — Review passes

Run every pass. A pass with nothing to report is fine; a skipped pass is not.

### Pass A — Correctness and hidden bugs

**Visible bugs** in the changed lines:

- Does it do what the intent says? Edge inputs: null/undefined, empty, one, many, boundary values, duplicates.
- Error paths, not only the happy path. Off-by-one, wrong operator, inverted condition, wrong default.
- Language and framework traps from `common-bugs-checklist.md` and the stack reference.

**Hidden bugs** — what the diff breaks _outside_ itself. Work through each deliberately:

1. **Blast radius.** For every caller found in Step 2: does it still get what it expects? Check changed return shapes, nullability, defaults, ordering, units, time zones, sync → async.
2. **Broken invariants.** What did the old code guarantee that the new code silently drops (sort order, end-of-day boundaries, idempotency, uniqueness, an always-set field)?
3. **Missing counterparts.** What should have changed alongside and didn't: cache invalidation after a mutation, cleanup for a new subscription, the sibling path (create vs edit, add vs remove, single vs batch), the duplicated copy of the same logic elsewhere, a new route without its guard, an endpoint inlined instead of added to the constants.
4. **State and timing.** Double submit, out-of-order responses, concurrent requests, stale closures, signals read after `await`, effects that write what they read, in-place mutation under OnPush, a reused route component that ignores param changes, init/destroy order.
5. **Data boundaries.** API fields that may be null or missing, empty and very large collections, dates around midnight/DST/week boundaries, locale formatting, number parsing, money in floating point.
6. **Failure and interruption.** HTTP errors, partial failure in batch operations, the user closing a modal or navigating away mid-request, retries that repeat side effects.
7. **Simulate.** Pick two or three concrete inputs (typical, empty/absent, extreme) and trace each through the changed path end to end. Most hidden bugs surface here.

**Tests.** If a suite exists: do tests check behavior rather than implementation, and cover edge and error cases? Prove it by experiment — copy the file, invert one condition the change adds, run the suite, restore the copy. A mutation that stays green is a Test gap finding naming the missing case. No suite → say so under "Not verified".

### Pass B — SOLID and architecture

Check each principle against the changed code. Deep guide: `reference/architecture-review-guide.md`.

| Principle                   | Signal in the diff                                                                                                                         | Typical remedy                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| **S** Single responsibility | A component that fetches, maps, formats and renders; a service with unrelated methods; `And`/`Manager`/`Utils` names; file past the limit | Split by reason to change: data service, model/mapper, presentational component  |
| **O** Open/closed           | `switch`/`if` chains on a type, status or kind that every new variant must edit; adding one case touches N files                           | Typed map or dispatcher, strategy, polymorphic model                             |
| **L** Liskov substitution   | Subclass or implementation that throws, no-ops or narrows the base contract; consumers doing `instanceof` or type checks                   | Fix the hierarchy or replace inheritance with composition                        |
| **I** Interface segregation | A fat service injected for one method; a component with many optional inputs used in disjoint subsets; a type whose optionals serve 2 shapes | Smaller service or interface, discriminated union, separate components          |
| **D** Dependency inversion  | UI calling `HttpClient` or storage directly; hardcoded URLs/config; one feature importing another feature's internals                      | Go through the owning service; constants/config; move shared code to shared layer |

**YAGNI guard.** Report a SOLID violation only when it costs something concrete _in this change_: a duplicated edit, an untestable unit, a contract callers must work around. Never propose a remedy that Pass C would flag — a wrapper that adds no value, or a strategy with one strategy to satisfy OCP.

**Architecture checks:**

- Does the change **reduce complexity or only relocate it**? Count the concepts a reader must hold before and after. Prefer the version where branches, modes or layers disappear; prefer deleting an abstraction to polishing it.
- Feature-specific logic leaking into a shared or core module; dependencies pointing the wrong way; circular imports.
- A near-duplicate of an existing canonical helper.
- Type boundaries: gratuitous `any`, casts, non-null `!`, optionals and silent `?? fallback` that paper over an unclear invariant.
- A conditional bolted onto an unrelated flow; the same conditional repeated on the same shape (a missing model or dispatcher).

**Name the move in SUGGESTED FIX**, not just the problem. Prefer the remedy that removes moving parts: replace a conditional chain with a typed model or dispatcher; collapse duplicate branches into one flow; separate orchestration from business logic; move feature logic to the layer that owns it; reuse the canonical helper; make a type boundary explicit so downstream branching disappears; delete a pass-through wrapper; extract a helper or split a large file.

### Pass C — Simplification and readability

Judge whether the changed code is as easy to read, understand, modify and debug as it can be without changing what it does. The test for every finding: would a new team member understand the simpler version faster than the code in the diff? Fewer lines is not the goal. Examples, Chesterton's Fence questions and rationalizations: `reference/code-simplification.md`.

**Principles:**

1. **Behavior is preserved exactly.** A refactor — or the refactor part of a change — keeps inputs, outputs, side effects and their ordering, error behavior and edge cases identical. The same holds for every simplification you suggest: if you're not sure it preserves behavior, don't suggest it.
2. **Project conventions.** Simpler means more consistent with the codebase (the Step 1 rules, neighbouring code), not closer to an outside preference. A "simplification" that breaks project consistency is churn.
3. **Clarity over cleverness.** Explicit code beats compact code that needs a mental pause to parse.
4. **Balance.** Don't push toward over-simplification: inlining a helper that gave a concept a name, merging unrelated logic into one complex function, removing an abstraction that exists for extensibility or testability, optimizing for line count.
5. **Scope to what changed.** Review the code the diff touches; don't suggest drive-by simplification of untouched code. Flag drive-by refactors inside the diff that the task didn't need.

**Chesterton's Fence.** Before flagging code for removal or rewrite, know why it exists: its responsibility, what calls it and what it calls, its edge cases and error paths, the tests that pin it, and its `git blame` context. If you can't answer, read more; if the code can't tell you, ask under Open questions instead of flagging.

**Signals** — each is concrete; the third column is the SUGGESTED FIX.

| Structural complexity       | Signal                                      | Simplification                                                        |
| --------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| Deep nesting (3+ levels)    | Hard-to-follow control flow                 | Guard clauses, or extract conditions into well-named methods          |
| Long functions (50+ lines)  | Multiple responsibilities                   | Split into focused, descriptively named methods                       |
| Nested ternaries            | Needs a mental stack to parse               | `if`/`else` chain, `switch` or a lookup map                           |
| Boolean parameter flags     | `doThing(true, false, true)`                | Options object or separate methods                                    |
| Repeated conditionals       | The same `if` check in several places       | A well-named predicate (a getter or static method)                    |

| Naming and readability     | Signal                                                         | Simplification                                                                                       |
| -------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Generic names              | `data`, `result`, `temp`, `val`, `item`                        | Name the content: `userProfile`, `validationErrors`                                                  |
| Abbreviated names          | `usr`, `cfg`, `btn`, `evt`                                     | Full words, unless the abbreviation is universal (`id`, `url`, `api`)                                |
| Misleading names           | A `get…` that also mutates state                               | Rename to the actual behavior                                                                        |
| Magic numbers or strings   | A bare value where a named constant, enum or existing default exists | Use the constant                                                                               |
| Comments explaining "what" | `// increment counter` above `count++`                         | Delete the comment — the code is clear enough                                                        |
| Comments explaining "why"  | `// Retry because the API is flaky under load`                 | CLAUDE.md allows no comments in code: carry the intent in a name (`retryFlakyUpload`) or the commit message |

| Redundancy                 | Signal                                                                                                 | Simplification                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Duplicated logic           | The same 5+ lines in several places                                                                    | Extract to a shared method (a static util class, per the project's rules)          |
| Dead code                  | Unreachable branches, unused symbols, commented-out blocks, `console.log`, `TODO`, compatibility shims | Remove after confirming it's truly dead; list everything now unused in one finding |
| Unnecessary abstractions   | A wrapper that adds no value                                                                           | Inline it and call the underlying code directly                                    |
| Over-engineered patterns   | Factory-for-a-factory, strategy-with-one-strategy                                                      | Replace with the simple direct approach                                            |
| Redundant type assertions  | Casting to a type that's already inferred                                                              | Remove the assertion                                                               |

**Refactors in the change** — hold the refactor parts of the diff to these checks:

- Refactoring lands separately from feature or bug-fix work, one reviewable simplification at a time rather than a large batch. A mix is a Pass G finding (Step 1).
- Existing tests weren't modified to make a refactor pass — that usually means behavior changed.
- No error handling was removed or weakened "to make it cleaner".
- The "simplified" version isn't longer or harder to follow than what it replaced.
- Renames follow project conventions, not personal preference.
- Nothing is left behind: unused imports, unreachable branches.
- **Rule of 500:** a refactor touching 500+ lines by hand should have used automation (a codemod, scripted replace or AST transform). Flag it; manual edits at that scale are error-prone, so review them closely.

**Don't flag:**

- Code that is already clean and readable — don't simplify for the sake of it.
- Code you don't understand yet — comprehend it first (Chesterton's Fence).
- Performance-critical code where the simpler version would be measurably slower.
- Code the change is about to replace entirely.

**Severity:** 🟡 Suggestion by default. 🟠 Required when the change actively makes structure worse (see [presumptive blockers](#severity-and-verdict)), or a "simplifying" refactor changes behavior or removes or weakens error handling. Category: **Simplification** for structure, redundancy and refactor findings; **Readability** for names, magic values and comments.

### Pass D — Project consistency

1. **Rules.** Check the diff against every rule from Step 1. Each violation cites its source (`CLAUDE.md:line` or the memory note).
2. **Precedent.** For every new pattern in the diff (service, component, state handling, HTTP call, error handling, modal, form, styling), find the closest existing code that solves the same kind of problem and compare folder placement, naming, DI scope, state approach, error handling, styling mixins and template idioms. Unjustified divergence → finding citing the precedent `file:line`.
3. **Reuse.** Before accepting any new helper, component, constant, mixin or type, search for an existing one by name and by a distinctive line of its logic.
4. **Better than the convention?** If the new way is genuinely better, don't block it: make it a Suggestion with the OPENED QUESTION "adopt project-wide and update CLAUDE.md?".

### Pass E — Security

Treat everything from the network, URL, storage and user input as untrusted. Deep guide: `reference/security-review-guide.md`.

- HTML injection: `[innerHTML]`, `bypassSecurityTrust*`, direct DOM writes, components that render string inputs as HTML.
- Tokens and secrets: nothing secret in source or environment files (they ship to the browser); tokens never logged, put in URLs or sent to third-party origins.
- Guards and hidden buttons are UX, not authorization; the server must enforce access.
- Open redirects from query params; route IDs used without validation.
- Dependency changes: trusted source, `npm audit`, lockfile diff reviewed.

### Pass F — Performance

Quantify where possible ("one request per row → 50 requests for 50 rows"). Deep guide: `reference/performance-review-guide.md`.

- Requests in loops (client-side N+1), duplicate requests from repeated subscriptions, sequential awaits that could run in parallel, over-broad cache invalidation causing refetch storms.
- Unbounded rendering: large lists without pagination or virtualization; `@for` without a stable `track`.
- Change detection: work in template expressions, effects used for derived state, mutation-driven re-renders.
- Bundle: new dependencies, imports that defeat lazy loading, whole-library imports.
- Leaks: subscriptions, listeners, timers and observers without cleanup.

### Pass G — Change hygiene

Only where applicable:

- **Size:** see Step 1. Also flag a change that materially grows an already large file instead of decomposing it first.
- **Dependencies** (`package.json` or lockfile changed): one dependency per change; changelog read for the version jump (a "patch" can change behavior); lockfile diff reviewed and never hand-edited; build verified before and after.
- **Commit / PR message:** an imperative summary that stands alone and a body that explains _why_. "Fix bug", "update" or "WIP" on a branch about to merge is a Nit.

## Step 4 — Verify findings

Before writing the report, re-check every candidate:

1. Re-read the cited lines and their callers. Is the problem real, or handled elsewhere (a guard, interceptor, validator, caller-side check)?
2. Write the failure scenario or concrete cost in one or two sentences. If you can't, drop the finding or move it to Open questions.
3. Merge findings that share a root cause.
4. Assign severity. Order by severity, then leverage: correctness and security first, then structural regressions, then the rest.
5. When cheap, confirm with tooling — the project's build, lint or test commands from CLAUDE.md, scoped to the changed files. Record what you ran.

## Large-diff mode

For diffs over ~400 changed lines, fan out with the Agent tool: three parallel subagents, each given the diff command, the Step 1 rule list, the relevant reference paths and this skill's finding format (`file:line`, failure scenario or cost, suggested fix). Each returns its Open-question candidates separately from its findings.

1. Pass A — correctness and hidden bugs.
2. Passes B + C — SOLID, architecture, simplification and readability. They stay together because they pull in opposite directions.
3. Passes D + E + F + G — consistency, security, performance, hygiene.

You own Step 4: verify every returned finding yourself and drop what you can't confirm, then write the report. Below ~400 lines, review alone.

## Severity and verdict

| Level              | Meaning                     | Typical cases                                                                                                                                                                   |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴 **Critical**    | Blocks merge                | Security hole, data loss or corruption, crash or broken main flow                                                                                                               |
| 🟠 **Required**    | Fix before merge            | Bug on an edge or failure path, missing invalidation or cleanup, breaking change to a route, stored data or API contract without migration, project-rule violation, SOLID/architecture problem with a concrete cost, a "simplifying" refactor that changes behavior or removes error handling, bug fix without a test (when a suite exists) |
| 🟡 **Suggestion**  | Worth doing, not blocking   | Simplification, better structure, minor performance, convention improvement                                                                                                    |
| ⚪ **Nit**         | Cosmetic, author may ignore | Naming polish, small readability tweaks                                                                                                                                         |

**Presumptive blockers** — always surface them with the simpler design. They are Required when the change actively makes structure worse, otherwise Suggestion: a refactor that relocates complexity instead of reducing it; a file pushed past the size limit with no decomposition; feature logic in a shared module; a near-duplicate of an existing helper; a silent fallback hiding an unclear invariant.

**Verdict:** any 🔴 or 🟠 → **Request changes**. Only 🟡/⚪ → **Approve with suggestions**. None → **Approve**.

## Output format

Use exactly this structure. Issue numbers match between the table and the details.

```markdown
## Code Review: <target, e.g. branch feature/x vs main>

**Verdict:** 🟠 Request changes — <one sentence: the main reason>
**Scope:** <N files, +A/−D lines> · **Mode:** single | large-diff

### TL;DR

| #   | Severity      | Category       | Location                      | Issue                                                  |
| --- | ------------- | -------------- | ----------------------------- | ------------------------------------------------------ |
| 1   | 🔴 Critical   | Hidden bug     | `src/app/x/y.service.ts:42`   | <one line: what breaks, and when>                      |
| 2   | 🟠 Required   | SOLID (S)      | `src/app/x/z.component.ts:10` | <one line>                                             |
| 3   | 🟡 Suggestion | Simplification | `src/app/x/x.facade.ts:8`     | <one line, e.g. "Wrapper that adds no value — inline it"> |

### Strengths

- <2–3 specific things done well; no generic praise>

### Issues

#### 1. 🔴 <Short title> — `src/app/x/y.service.ts:42`

**ISSUE:** <what the code does; a snippet of up to 5 lines if it helps>

**WHAT A PROBLEM:** <why it matters: the concrete failure scenario (input/state → wrong result) or concrete cost>

**SUGGESTED FIX:** <the structural move, with a short code sketch when useful>

**OPENED QUESTION:** <only when the right fix depends on something the code can't tell you; otherwise omit the line>

### Open questions

- **Q1** — `src/app/x/legacy.guard.ts:5` — <question about intent, scope or why the code exists> **If not:** <what the answer changes, e.g. "nothing links /legacy any more → the guard is dead code; remove it">

### Not verified

- <what this review could not check: no test suite, build not run, runtime/browser behavior not exercised, backend contract assumed, …>
```

Rules:

- **Category** is one of: Bug, Hidden bug, Test gap, SOLID (S/O/L/I/D), Architecture, Simplification, Consistency, Readability, Security, Performance, Hygiene.
- **Open questions** holds questions that belong to no issue: intent or scope questions whose answer would create or remove a finding, and Chesterton's Fence questions ("why does this exist?") the code can't answer. Each names a location and what the answer changes. A question about how to fix a specific issue stays in that issue's OPENED QUESTION. Omit the section when it's empty.
- No findings → keep the verdict, write "No issues found." instead of the table, still give Strengths, Open questions (if any) and Not verified.
- More than ~15 findings → keep every 🔴/🟠 as its own issue and fold the ⚪ Nits into one "Nits" issue with a bullet list.
- End with one line offering to fix the Critical and Required issues. Don't fix anything until asked.

## References

| When the diff touches                                            | Read                                         |
| ---------------------------------------------------------------- | -------------------------------------------- |
| Anything                                                         | `reference/common-bugs-checklist.md`         |
| `*.ts`                                                           | `reference/typescript.md`                    |
| Angular components, services, templates, routes                 | `reference/angular.md`                       |
| `*.scss`, `*.css`, `*.less`                                      | `reference/css-less-sass.md`                 |
| New modules or services, layering, cross-feature code            | `reference/architecture-review-guide.md`     |
| Refactors, dense or duplicated logic, new helpers or abstractions | `reference/code-simplification.md`          |
| Auth, tokens, HTML rendering, URLs, user input, dependencies     | `reference/security-review-guide.md`         |
| Lists, rendering hot paths, HTTP and caching, bundles            | `reference/performance-review-guide.md`      |

## Rationalizations to reject

| Rationalization                              | Reality                                                                                                    |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| "It works, that's good enough"               | Working code that is unreadable, insecure or architecturally wrong creates debt that compounds.            |
| "I wrote it / an AI wrote it, so it's fine"  | Authors are blind to their own assumptions; AI code is confident and plausible even when wrong.            |
| "The tests pass and the build is green"      | Necessary, not sufficient: they miss architecture, security and broken contracts outside the diff.         |
| "The refactor makes it cleaner"              | If the reader still holds the same number of concepts, the code only moved.                                |
| "It's only a small addition"                 | Judge the resulting structure, not the diff size.                                                          |
| "We'll clean it up later"                    | Later rarely comes. Require it now, or record it as a Required finding with a follow-up.                   |
| "It's just a version bump"                   | A bump is behavior you didn't write. Read the changelog.                                                   |

## Before sending the report

- [ ] Every pass A–G ran or is explicitly not applicable.
- [ ] Every finding has a `file:line` and a failure scenario or concrete cost.
- [ ] TL;DR rows and detailed issues match one to one, ordered by severity.
- [ ] Questions that belong to no issue are under Open questions, each with what the answer changes.
- [ ] The verdict follows from the severities.
- [ ] "Not verified" lists what you couldn't check.
