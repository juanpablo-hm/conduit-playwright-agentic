# Page Objects or plain specs? One Playwright suite, written both ways with an AI agent

[![Playwright Tests](https://github.com/juanpablo-hm/conduit-playwright-agentic/actions/workflows/playwright.yml/badge.svg?branch=master)](https://github.com/juanpablo-hm/conduit-playwright-agentic/actions/workflows/playwright.yml)

I'm Juan Pablo, and this is my test automation project. I took a realistic web app, built a Playwright E2E suite for it with [Claude Code](https://claude.com/claude-code), and wrote the same suite in two ways to see which one works better when an agent writes the tests.

The app is **Conduit**, a Medium-style blog built with Angular. I didn't write it: it comes from [Bondar Academy](https://www.bondaracademy.com/), based on the [RealWorld](https://github.com/gothinkster/realworld) project. My work here is everything around it: the tests, the CI, the agent setup and the upgrade from Angular 18 to 22.

## Why I did this

I've written something like a thousand automated tests, most of them in testRigor and the rest in MuukTest, and I never used a Page Object Model. Those tools don't have one, and I never missed it. For me, POM was always more theory than practice, so I wanted to try it on real code before having an opinion.

The Page Object Model exists so that people don't write and maintain the same locator many times. But when an agent writes the tests, typing is cheap. What is expensive is my time reviewing them.

So my bet was that plain specs would work better: I can read a test from top to bottom and know what it checks, without jumping between classes.

The question comes from Artem Bondar's lesson [Do You Still Need Page Objects?](https://bondaracademy.com/courses/claude-code-for-playwright/lessons/278), which leaves the choice to the reader. Keeping both versions side by side and measuring them was my own idea. If you are new to the pattern, he also explains it in [this article](https://bondaracademy.com/blog/what-is-page-object-model-in-test-automation).

To compare them on real code, I keep the same 18 tests in two branches:

| Branch                                                                                               | Approach                                                       |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [`refactor/pom`](https://github.com/juanpablo-hm/conduit-playwright-agentic/tree/refactor/pom)       | Page Object Model, with a `PageManager` behind a `pom` fixture |
| [`refactor/no-pom`](https://github.com/juanpablo-hm/conduit-playwright-agentic/tree/refactor/no-pom) | Plain specs, with Playwright locators written inline           |

The `master` branch has the POM version.

## What I found

| Metric                                            | POM     | Plain specs |
| ------------------------------------------------- | ------- | ----------- |
| Page objects to read to review one test (average) | 3.2     | **0**       |
| Test and support files                            | 14      | **9**       |
| Total lines                                       | 515     | **393**     |
| Total characters                                  | 22,661  | 22,075      |
| Lines per test (average)                          | **8.4** | 13.4        |
| Places that mention the `Publish Article` button  | **6**   | 18          |
| Places that mention the `article-banner` test id  | **3**   | 11          |

I measured `tests/` and `playwright-utils/`, and counted the page objects used in `beforeEach` too.

- **Plain specs win on review.** With POM I have to read about three classes to know what one test really checks. With plain specs, everything is in the test.
- **POM wins on changes.** Renaming one button takes 6 edits in one file, against 18 in two. An agent makes those edits quickly, but I still have a bigger diff to review.
- **It is not less code.** Plain specs have fewer lines, but longer ones. The total size differs by less than 3%.
- **POM tests are nicer to skim.** They are shorter and read like a description of the flow.

## My conclusion

I'd start with plain specs, and let the architecture of the project decide if it needs more. Playwright locators already read almost like plain English, and an agent can handle the repetition, so a page object often adds a layer I have to read through without telling me anything new.

I wouldn't discard POM. In a very complex system, or a legacy Selenium suite full of fragile selectors, keeping them in one place can be worth it. It also won on changes here: 6 edits against 18 to rename one button.

I came to this with a bias, since I had always worked without POM. This is also one small suite, so take it as a case study and not as proof. I haven't measured review time or token usage yet.

## How I work with the agent

I use a set of Claude Code skills, in `.claude/skills/`, that cover the whole life of a test. The base set comes from Artem's course, and I added `pw-refactor-out-of-pom` for this comparison (it lives in the `refactor/no-pom` branch):

| Skill                                            | What I use it for                                                |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `pw-init`                                        | Set up Playwright in a new project                               |
| `pw-coverage-planner`                            | Plan what to cover before writing tests                          |
| `pw-new-test`, `pw-new-test-cli`                 | Write a test from steps, with or without the source code         |
| `pw-test-audit`                                  | Check a new test against the project rules                       |
| `pw-debug-test`, `pw-debug-live`                 | Debug a failing test from its trace, or in a paused live browser |
| `pw-debug-actions`                               | Debug a test that failed in GitHub Actions                       |
| `pw-refactor-into-pom`, `pw-refactor-out-of-pom` | Move a suite from one approach to the other                      |

### Breaking the CI on purpose

To try `pw-debug-actions`, I broke six lines in one spec file and pushed them ([#14](https://github.com/juanpablo-hm/conduit-playwright-agentic/pull/14)). Five tests failed, and the agent found the cause of each one from the CI traces.

The sixth line was the interesting one. It never showed up in the CI log, because its test had already stopped at an earlier step. The agent found it by reading the spec, and fixed everything without weakening any assertion.

## Running the tests

You need a Conduit test account, passed as environment variables. Playwright starts the app if it isn't running:

```bash
npx playwright install chromium
BASE_URL=http://localhost:4200 USER_EMAIL=<email> USER_PASSWORD=<password> npm run test:e2e
```

The [Playwright Tests](.github/workflows/playwright.yml) workflow runs the suite on every push to `master` and to the two comparison branches, and on every pull request. It needs the `USER_EMAIL` and `USER_PASSWORD` repository secrets. When a test fails, it uploads the traces in the `test-results` artifact.

## Backend API

The app talks to a remote API:

```
https://conduit-api.bondaracademy.com/api
```

There is no local backend and no `environment.ts` file. The base URL is set in `src/app/core/interceptors/api.interceptor.ts`, which prefixes every request made by the app's services (for example, `/articles` becomes `https://conduit-api.bondaracademy.com/api/articles`). To point the app at a different backend, change the URL in that file.

Authentication uses a JWT. After login or sign-up, the token is stored in `localStorage` under the key `jwtToken` and sent with every request as `Authorization: Token <jwt>`.

## Features

- Sign up, sign in and log out (JWT authentication)
- Edit user settings (image, username, bio, email, password)
- Create, edit and delete articles (Markdown body, tags)
- Add and delete comments on articles
- Global feed, personal feed (followed authors) and filtering by tag, with pagination
- Favorite / unfavorite articles
- Follow / unfollow other users
- Profile pages with the author's articles and favorited articles

## Pages and routes

| Route                                                | Page                                   | Access                |
| ---------------------------------------------------- | -------------------------------------- | --------------------- |
| `/`                                                  | Home: tags and article feeds           | Public                |
| `/login`, `/register`                                | Sign in / Sign up                      | Signed-out users only |
| `/settings`                                          | User settings                          | Signed-in users only  |
| `/editor`, `/editor/:slug`                           | Create / edit an article               | Signed-in users only  |
| `/article/:slug`                                     | Article with comments                  | Public                |
| `/profile/:username`, `/profile/:username/favorites` | Author's articles / favorited articles | Public                |

## Tech stack

- Angular 22 with standalone components (no NgModules) and lazy-loaded routes
- RxJS for state and HTTP
- [marked](https://marked.js.org/) for rendering article Markdown
- Prettier + lint-staged on pre-commit (Husky)

## Running the app

Requires Node.js `^22.22.3 || ^24.15.0 || >=26.0.0`.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the dev server:

   ```bash
   npm start
   ```

3. Open http://localhost:4200/ in your browser. The app reloads automatically when you change source files.

## Building

Run `npm run build` to build the project. The build output goes to `dist/angular-conduit/`.

## Docker

The included `Dockerfile` builds the app and serves it with nginx on port `8080`:

```bash
docker build -t conduit-frontend .
docker run -p 8080:8080 conduit-frontend
```

Then open http://localhost:8080/.

## Project structure

```
src/app/
├── core/        # App-wide singletons: auth, HTTP interceptors, header/footer, shared models
├── features/    # One folder per domain: article, profile, settings
│                #   (each split into pages/, components/, services/, models/)
└── shared/      # Reusable components, directives and pipes
```
