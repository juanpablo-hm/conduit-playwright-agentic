---
name: pw-refactor-out-of-pom
description: Refactor Playwright tests out of a Page Object Model into plain specs with native locators inline, so each test can be reviewed in one file. Inlines page-object methods, keeps every goal assertion, extracts a helper only for long repeated flows, removes unused POM infrastructure, and reports review and maintenance cost before and after. Use when the user asks to remove, revert, undo or flatten the POM, or to convert `pom.*` calls to direct Playwright code. It is the inverse of `pw-refactor-into-pom`.
---

Refactor existing Playwright tests from a Page Object Model to plain specs. Test titles, structure and coverage stay identical — only the bodies change from `pom` calls to native Playwright calls.

**Never skip `AskUserQuestion` steps in this skill, even if told to work autonomously.**

## Why (and when not to)

POM lowers the cost of **editing** tests: a UI change is fixed in one place. Plain specs lower the cost of **reviewing** them: everything a test does and checks is in one file. When an agent writes and repairs the tests and a human reviews them, review is usually the bottleneck.

This is a trade-off, not a free win. Tell the user if any of these apply, and let them decide:

- **People maintain the tests by hand** — repeated locators cost them real time
- **Locators are opaque** (generated ids, long CSS or XPath) — inlining them makes specs harder to read, not easier
- **The UI text changes often** — each change produces a larger diff to review
- **Flows are long and shared by many tests** (checkout, onboarding) — these need helpers, see step 4

Do not claim token savings: total code size may barely change. Report only what step 8 measures.

## Instructions

### 1. Ask which tests to refactor

Use the `AskUserQuestion` tool:

- Question: "Which tests should I move out of the POM?"
- Header: "Refactor scope"
- Option 1: label "All tests", description "Convert every spec and remove the POM infrastructure"
- Option 2: label "Specific test", description "I'll name the file or test title; the POM stays for the rest"

If the user picks "Specific test", ask for the file path or `test()` title. If their request already names the scope, use it and skip the question.

### 2. Record the starting point

1. Run `git status`. If there are uncommitted changes in `tests/` or `playwright-utils/`, stop and ask the user how to proceed.
2. If on the main branch, create a feature branch.
3. Run the tests in scope and note the result. A test that already fails must be reported, not silently "fixed" by the refactor.
4. Note the "before" numbers described in step 8.

### 3. Build the inlining map

Read every spec in scope, every page object method they call, `page-manager.ts`, the fixtures and the helpers. For each `pom` call, list the statements it executes **with this test's arguments** and classify them:

| Statement                                                         | What to do                                 |
| ----------------------------------------------------------------- | ------------------------------------------ |
| User action                                                       | Inline it                                  |
| Goal assertion (`expect*` methods)                                | Inline it, always                          |
| Stabilizing check that verifies something no later line does      | Inline it                                  |
| Stabilizing check already implied by the next auto-waiting line   | Drop it and list it in the final report    |
| Guard before `innerText`, `count`, `all`, `inputValue`            | Inline it — these methods do not auto-wait |
| Branch for an argument this test does not pass (`if (x !== ...)`) | Drop it — it never runs for this test      |

**Do not `git revert` the commit that introduced the POM.** Later commits usually improved locators and assertions inside the page objects, and a revert loses them. The pre-POM specs (`git log --follow -- <spec>`) are useful as a style reference only; the current page objects are the source of truth.

### 4. Decide what deserves a helper

Inline is the default. Propose a helper only when **all** of these hold:

- The flow has several steps and is repeated across 3 or more tests
- In those tests it is a **precondition**, not the behavior being tested
- Its name and arguments tell the reviewer everything they need, without opening it

Helpers are plain functions in `playwright-utils/helpers/` that take `page` first. They never contain the test's goal assertions, and they are never grouped into a class — that is a POM again.

```typescript
// GOOD — long repeated precondition, data visible in the call
export async function purchaseProduct(page: Page, { product, card }: Purchase) { ... }

// BAD — hides one readable line
export async function clickPublish(page: Page) { ... }

// BAD — hides what the test verifies
export async function publishAndCheckArticle(page: Page, article: Article) { ... }
```

If there are candidates, use `AskUserQuestion` to name them, with the number of tests that repeat each one, and offer "Keep everything inline" and "Extract these helpers". If there are none, continue without asking.

### 5. Rewrite the specs

**Do not split tests, regroup describes, rename titles, move steps between tests, or change the `beforeEach` structure.**

```typescript
// Before
test("User can add a comment", async ({ pom }) => {
  await pom.articlePage.addComment(commentText);
  await pom.articlePage.expectCommentVisible(commentText);
});

// After
test("User can add a comment", async ({ page }) => {
  await page.getByRole("textbox", { name: "Write a comment..." }).fill(commentText);
  await page.getByRole("button", { name: "Post Comment" }).click();
  await expect(page.locator("app-article-comment", { hasText: commentText })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Write a comment..." })).toHaveValue("");
});
```

- Follow `playwright-scripting.md`: locator priority, scoping, constants, waiting, naming
- Copy locators exactly as they are in the page objects, including their scope. Do not change application source code
- One statement per line
- Import `test` and `expect` from the project's fixtures, not from `@playwright/test`. Automatic fixtures such as data cleanup only run that way

**Never make an assertion stricter or looser to make it shorter.** Common traps:

- `toHaveCount(n)` plus a loop over the items accepts any order; `toHaveText([...])` requires that exact order
- `toHaveText("x")` matches the full text; `toContainText("x")` and `filter({ hasText: "x" })` match a part of it
- `getByText(x, { exact: true })` is not `getByText(x)`

### 6. Remove the unused infrastructure

Delete a page object, its `PageManager` entry, or the `pom` fixture only when nothing uses it anymore:

```bash
grep -rnE "\bpom\b|PageManager|/pages/" tests playwright-utils
```

Keep every other fixture (auth, cleanup) and all helpers. With a "Specific test" scope, the POM normally stays.

### 7. Verify

1. Run the project's formatter in check mode and type-check the specs. Then re-read the specs to confirm each statement is still on one line.
2. Run the same tests as in step 2, with `--retries 0`. The number of tests must match.
3. Compare each test with its map from step 3: every goal assertion must be present. Passing tests do not prove this — a deleted assertion also passes.

If a test fails, debug it from its trace, as in `pw-debug-test`. Do not add timeouts or weaken assertions. If the application is at fault, explain it to the user and stop.

### 8. Report

Show the numbers, including the unfavorable ones:

- **Review cost** — files and lines a reviewer opens to fully understand one spec: with POM, the spec plus every page object it uses; without it, the spec plus its helpers
- **Total size** — lines and characters in `tests/` and `playwright-utils/`
- **Maintenance cost** — for 3 to 5 common locators, how many places would change if the UI text changed
- **Tests** — passed before and after
- **Dropped checks** — every stabilizing check removed in step 3, and why it was redundant

### 9. Record the architecture decision

Only after a full conversion. Look for a `Test architecture:` line in the repo's `CLAUDE.md`. If it is missing or says POM, use `AskUserQuestion`:

- Question: "Record in CLAUDE.md that this project does not use a POM? Without it, other skills may create page objects again."
- Header: "Architecture"
- Option 1: label "Yes, record it", description "Set `Test architecture: plain specs` in CLAUDE.md"
- Option 2: label "No", description "Leave CLAUDE.md as it is"

Also fix sentences in `CLAUDE.md` that describe the removed page objects. Do not rewrite the generic rules in `.claude/rules/`.

### 10. Confirm and offer to commit

Use `AskUserQuestion`:

- Question: "The refactor passes. Should I commit it?"
- Header: "Commit"
- Option 1: label "Yes, commit", description "Stage the spec, fixture and helper changes and create a commit"
- Option 2: label "Needs changes", description "Tell me what to adjust"
- Option 3: label "No", description "Leave the changes uncommitted"

On **"Yes, commit"**: review `git status` and `git diff`, stage only the files of this refactor, and match the commit style in `git log`. Never push.

On **"Needs changes"**: apply the feedback and repeat from step 7.

## Anti-patterns (quick reference)

- ❌ `git revert` of the POM commit — loses later improvements
- ❌ Dropping a goal assertion, or changing how strict it is
- ❌ Replacing the page objects with one-line helpers or a helper class — a POM with another name
- ❌ Importing from `@playwright/test` and losing the automatic fixtures
- ❌ Deleting page objects that other specs still use
- ❌ Promising token or time savings that were not measured
