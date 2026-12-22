# Coverage Plan: Create article

**Actor:** `user` (authenticated); `guest` only for the access cases
**Feature area:** Article editor (`/editor`) → article page → Global Feed
**Primary goal:** The user publishes an article with two tags and finds it in the Global Feed.
**Suggested file:** `tests/user/create-article.spec.ts` (new) and `tests/guest/create-article-access.spec.ts` (new)
**Existing related tests:** none about articles. `User smoke › Authenticated session is active` already checks that "New Article" is visible.

## Context

The project only has smoke tests. This plan defines what to cover when creating an article, so that each test can later be generated with `pw-new-test`.

## Assumptions

- **Login:** `user` tests start on the home page with the session saved by `tests/auth.setup.ts`, not with a UI login (agreed with the project owner).
- **Cleanup:** every created article is deleted at the end, even if the test fails (agreed with the project owner).
- **Scope:** editing and deleting articles belong to a separate plan (agreed with the project owner).
- **Data:** each test uses a unique title and creates its own article.
- **Initial feed:** the code intends to open "Your Feed" for authenticated users, but the home page actually opens on "Global Feed" (`setListTo("feed")` runs before `isAuthenticated` is updated in `home.component.ts`). The main flow still clicks "Global Feed" explicitly.
- **Feed position:** existing articles are listed newest first, 10 per page, so the new one is expected on the first page.

## Test cases

### Happy path

1. **User can publish an article with two tags and find it in the Global Feed** — full parent scenario _(P0)_
   - Pre: `user` session; unique title
   - Steps:
     - From the home page, open "New Article"
     - Fill in title, description and body
     - Add two tags, pressing Enter after each one
     - Publish the article
     - From the article page, go back to the home page and open "Global Feed"
   - Expect:
     - Before publishing, both tags appear in the editor and the tag field is empty
     - After publishing, the URL is `/article/<slug>` and the title, body, both tags and author are visible
     - In the Global Feed, the card with that title shows its description, author and both tags

2. **User can publish an article without tags** — tags are optional _(P1)_ `?`
   - Pre: `user` session; unique title
   - Steps: fill in title, description and body; publish
   - Expect: the article page opens with its title and body, and no tags

3. **User sees markdown formatting in the published article** — the body is written in markdown _(P1)_
   - Pre: `user` session; body with a heading, a list and a link
   - Steps: create and publish the article
   - Expect: they are displayed as a heading, a list and a link, without the markdown symbols

### Edge cases

4. **User can remove a tag before publishing** — only the remaining tags are published _(P1)_
   - Pre: `user` session; two tags added
   - Steps: remove the first tag; publish
   - Expect: the tag disappears from the editor; the published article shows only the second one

5. **User can publish a tag typed without pressing Enter** — publishing adds the pending tag _(P2)_
   - Pre: `user` session; form filled in
   - Steps: type a tag without pressing Enter; publish
   - Expect: the published article shows that tag

6. **User cannot add the same tag twice** — the editor ignores exact duplicates _(P2)_
   - Pre: `user` session in the editor
   - Steps: add a tag; add the same text again
   - Expect: the tag appears only once and the field is empty

7. **User cannot add a blank tag** — empty or whitespace-only tags are ignored _(P2)_
   - Pre: `user` session in the editor
   - Steps: type only spaces in the tag field and press Enter; then add a valid tag
   - Expect: only the valid tag appears

8. **User creates only one article when double-clicking Publish** — the form is disabled while submitting _(P2)_
   - Pre: `user` session; form filled in with a unique title
   - Steps: double-click publish; go to the Global Feed
   - Expect: the article page opens and the feed contains a single card with that title

### Negative cases

9. **User sees an error when publishing without a title** — required field _(P1)_ `?`
   - Pre: `user` session in the editor
   - Steps: fill in description and body; publish
   - Expect: an error about the title; the user stays in the editor, keeps the entered text and can publish again

10. **User sees an error when publishing without a description** — required field _(P1)_ `?`
    - Pre / Steps / Expect: same as case 9, leaving the description empty

11. **User sees an error when publishing without a body** — required field _(P1)_ `?`
    - Pre / Steps / Expect: same as case 9, leaving the body empty

12. **User can publish after correcting a validation error** — recovery after a rejection _(P1)_ `?`
    - Pre: `user` session; error caused by a missing title
    - Steps: add a unique title; publish
    - Expect: the article page opens with the entered data

13. **User sees an error when the title is already used** — collision with the user's own article _(P1)_ `?`
    - Pre: `user` session; own article already published
    - Steps: create another article with the same title; publish
    - Expect: an error about the title; the user stays in the editor

14. **Guest cannot see the New Article option** — the action is only for authenticated users _(P1)_
    - Pre: no session
    - Steps: open the home page
    - Expect: "Sign in" and "Sign up" are visible, but "New Article" is not

15. **Guest cannot open the editor by URL** — protected route _(P2)_
    - Pre: no session, on the home page
    - Steps: open `/editor` directly
    - Expect: the form is not displayed. The app does not redirect to login: it only cancels the navigation

## Out of scope

- **Editing and deleting articles:** separate plan; here deletion is only cleanup.
- **Invalid credentials and registration:** belong to an authentication plan.
- **500 or network errors:** require mocking the API.
- **Maximum field length:** the frontend defines no limits.
- **Malicious HTML in the body:** covered by Angular's sanitizer; better suited to a unit test.
- **Pagination and filtering by tag:** belong to a feed plan.
- **A guest seeing the new article:** without a session, the API returned only the 10 Bondar Academy articles. Each article may be visible only to its author.

## Open questions

- **Validations (9–13):** the editor validates nothing; everything depends on the API, whose code is not in this repo. Confirm what it rejects and the exact message when writing each test. If it accepts an empty field, drop that case or report it as a bug.
- **Article without tags (2):** still to be confirmed that the API accepts it.
- **Expired session:** judging by the code, an invalid token could prevent the app from starting (`initAuth` in `app.config.ts`). Not verified; worth reviewing in the authentication plan.

## Implementation notes

- **Cleanup:** use a fixture in `playwright-utils/fixtures/index.ts` that deletes the articles even if the test fails.
- **Removing a tag (4):** the icon has no text or role. The project rules call for adding a `data-testid`, a purely additive change in `editor.component.html` that needs approval.
- **"Global Feed":** it is an `<a>` without `href`, so it cannot be located with the `link` role; use its text instead.

## Verification

- Run each new test with `npm run test:e2e -- --project=user` (or `--project=guest`).
- Confirm that no test articles remain in the account's Global Feed afterwards.
