# Code Simplification Review Guide

Examples and background for `SKILL.md` → Pass C (Simplification and readability). The principles, signal tables, refactor checks and severity in `SKILL.md` are authoritative; this file illustrates them for Angular / TypeScript code under this project's rules (classes, static methods and getters instead of loose `export function` helpers; no comments in code).

Simplifying means reducing complexity while preserving exact behavior. The goal is not fewer lines — it's code that is easier to read, understand, modify and debug. Every suggested simplification must pass one test: _would a new team member understand this faster than the original?_

---

## 1. Behavior Preserved Exactly

Check every refactor in the diff — and every simplification you suggest — against:

```
→ Does it produce the same output for every input?
→ Does it keep the same error behavior?
→ Does it preserve the same side effects and ordering?
→ Do the existing tests still pass without modification?
```

If you're not sure a simplification preserves behavior, don't suggest it.

## 2. Project Conventions

Before calling something simpler, check:

```
1. CLAUDE.md and the project rules collected in Step 1
2. How neighbouring code handles the same pattern
3. The project's style for:
   - import ordering and module system
   - declaration style (here: classes, static methods, getters on rich models)
   - naming conventions
   - error handling patterns
   - type annotation depth
```

A simplification that breaks project consistency is not simplification — it's churn.

## 3. Clarity Over Cleverness

Explicit code beats compact code when the compact version needs a mental pause to parse.

```typescript
// UNCLEAR: dense ternary chain
const label = row.isNew ? 'New' : row.isUpdated ? 'Updated' : row.isArchived ? 'Archived' : 'Active';

// CLEAR: a getter on the model
export class ItemRow {
  constructor(private readonly dto: ItemDto) {}

  public get statusLabel(): string {
    if (this.dto.isNew) return 'New';
    if (this.dto.isUpdated) return 'Updated';
    if (this.dto.isArchived) return 'Archived';
    return 'Active';
  }
}
```

```typescript
// UNCLEAR: chained reduce with inline logic
const result = items.reduce(
  (acc, item) => ({
    ...acc,
    [item.id]: { ...acc[item.id], count: (acc[item.id]?.count ?? 0) + 1 },
  }),
  {}
);

// CLEAR: a named intermediate step
const countById = new Map<string, number>();
for (const item of items) {
  countById.set(item.id, (countById.get(item.id) ?? 0) + 1);
}
```

## 4. Balance

Simplification has a failure mode: over-simplification. Don't suggest:

- **Inlining too aggressively** — removing a helper that gave a concept a name makes the call site harder to read.
- **Combining unrelated logic** — two simple methods merged into one complex method is not simpler.
- **Removing "unnecessary" abstraction** — some abstractions exist for extensibility or testability, not complexity.
- **Optimizing for line count** — fewer lines is not the goal; easier comprehension is.

## 5. Scope to What Changed

Review the code the diff touches. Don't suggest drive-by refactors of unrelated code; they create noisy diffs and risk regressions in code nobody meant to change. When the diff itself contains drive-by refactors the task didn't need, flag them.

---

## Chesterton's Fence

If you see a fence across a road and don't understand why it's there, don't tear it down. Before flagging code for removal or rewrite, answer:

```
- What is this code's responsibility?
- What calls it? What does it call?
- What are the edge cases and error paths?
- Are there tests that define the expected behavior?
- Why might it have been written this way? (Performance? Platform constraint? Historical reason?)
- What was the original context? (git blame)
```

```bash
git blame -L 40,60 src/app/x/y.service.ts
```

```bash
git log -L 40,60:src/app/x/y.service.ts
```

If you can't answer, read more context first. If the code can't tell you, ask under the report's Open questions instead of flagging.

---

## Refactors in the Change

- **Separate refactoring from feature work.** A change that refactors and adds a feature is two changes; mixed changes are harder to review, revert and understand in history.
- **One simplification at a time.** A batch of simplifications in one untested change hides which one broke something.
- **Rule of 500.** A refactor touching more than 500 lines should use automation (codemods, scripted replace, AST transforms). Manual edits at that scale are error-prone and exhausting to review — review them closely.
- **Tests modified to pass** usually mean behavior changed.
- **Compare before and after:** is the simplified version genuinely easier to understand, consistent with the codebase, cleanly reviewable, and something a teammate would approve? If not, the "simplification" is a finding.

---

## TypeScript Examples

```typescript
// SIMPLIFY: unnecessary async wrapper
// Before
public async getUser(id: string): Promise<User> {
  return await this.userApi.findById(id);
}

// After
public getUser(id: string): Promise<User> {
  return this.userApi.findById(id);
}
```

```typescript
// SIMPLIFY: verbose conditional assignment
// Before
let displayName: string;
if (user.nickname) {
  displayName = user.nickname;
} else {
  displayName = user.fullName;
}

// After
const displayName = user.nickname || user.fullName;
```

```typescript
// SIMPLIFY: manual array building
// Before
const activeUsers: User[] = [];
for (const user of users) {
  if (user.isActive) {
    activeUsers.push(user);
  }
}

// After
const activeUsers = users.filter((user) => user.isActive);
```

```typescript
// SIMPLIFY: redundant boolean return
// Before
export class InputValidators {
  public static isValid(input: string): boolean {
    if (input.length > 0 && input.length < 100) {
      return true;
    }
    return false;
  }
}

// After
export class InputValidators {
  public static isValid(input: string): boolean {
    return input.length > 0 && input.length < 100;
  }
}
```

---

## Rationalizations to Reject

From the author, or from yourself while reviewing:

| Rationalization                                       | Reality                                                                                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "It's working, no need to touch it"                   | Working code that's hard to read will be hard to fix when it breaks. Simplifying now saves time on every future change.                                       |
| "Fewer lines is always simpler"                       | A 1-line nested ternary is not simpler than a 5-line `if`/`else`. Simplicity is about comprehension speed, not line count.                                     |
| "I'll just quickly simplify this unrelated code too"  | Unscoped simplification creates noisy diffs and risks regressions in code you didn't intend to change. Stay focused.                                          |
| "The types make it self-documenting"                  | Types document structure, not intent. A well-named method explains _why_ better than a type signature explains _what_.                                        |
| "This abstraction might be useful later"              | Don't preserve speculative abstractions. If it's not used now, it's complexity without value. Remove it and re-add when needed.                               |
| "The original author must have had a reason"          | Maybe. Check git blame — apply Chesterton's Fence. But accumulated complexity often has no reason; it's just the residue of iteration under pressure.        |
| "I'll refactor while adding this feature"             | Separate refactoring from feature work. Mixed changes are harder to review, revert and understand in history.                                                 |
