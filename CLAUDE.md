# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

**Conduit** is a social blogging app (a Medium.com-style clone) built with Angular 22. It's the RealWorld reference frontend implementation, used as the practice/target application for **Bondar Academy**'s test automation training — students write automated tests (e.g. Cypress/Playwright suites in separate repos) against this app. This repo also has its own Playwright E2E tests in `tests/`, with fixtures and helpers in `playwright-utils/`.

Test architecture: plain specs (no Page Object Model). See `.claude/rules/playwright-architecture.md`.

The app talks to a fixed remote API at `https://conduit-api.bondaracademy.com/api` (hardcoded in `src/app/core/interceptors/api.interceptor.ts`) — there is no local backend or `environment.ts` files to swap.

## The DOM is a public contract

External test suites depend on this app's rendered markup. Only a few elements have a `data-testid` attribute (added for the Playwright tests in this repo; there is no `data-test` / `data-cy`), so those tests almost certainly select by CSS classes, element structure, visible text, placeholders and URLs. Changing any of these can silently break students' suites even when the app still works.

- Do not rename/remove CSS classes, restructure templates, change visible text/placeholders, or change route paths unless explicitly asked.
- Prefer purely additive changes (e.g. adding a new attribute) over modifying existing markup.
- When a change does alter the DOM or routes, call it out explicitly in the summary/PR.

## Claude Code guardrails

`.claude/settings.json` denies, and `.claude/hooks/guard-bash.sh` (a `PreToolUse` hook on Bash) enforces:

- No `git push` to `main`/`master` — including a bare `git push` while on either branch. Work on a feature branch; the user pushes and opens PRs.
- No `git reset` in any form — ask the user to run it if needed.
- No access to `.env` / `.env.*` files, via Read/Edit or shell commands.

Don't work around these with other tools or scripts; if a task needs one, stop and ask the user.

## Commands

```bash
npm install       # install deps (Node ^22.22.3 || ^24.15.0 || >=26.0.0)
npm start         # ng serve, http://localhost:4200, auto-reload
npm run build     # ng build, output to dist/angular-conduit/browser
npm test          # ng test (Karma/Jasmine) — no unit specs exist yet
npm run test:e2e  # Playwright E2E tests in tests/ (starts the app if it is not running)
```

`npm run lint` does not work (no ESLint config, no `lint` target in `angular.json`). Formatting is enforced by Prettier via `lint-staged` on pre-commit (Husky), covering `*.{ts,html,css,json,md}`.

**Docker**: the `Dockerfile` is a multi-stage build (Node build → nginx). nginx listens on port 8080 and serves `dist/angular-conduit/browser` with SPA fallback (`try_files $uri /index.html`); see `nginx.conf`.

## Architecture

Standalone-components Angular app (no NgModules). Routes lazy-load standalone components/route files directly via `loadComponent`/`loadChildren` in `src/app/app.routes.ts`.

**Routed components use `export default`** — that's why routes are written as `loadComponent: () => import("...")` with no `.then(m => m.X)`. Any new routed component must also be a default export (or the route must use `.then`).

- `core/` — app-wide singletons: auth (`core/auth/`), HTTP interceptors (`core/interceptors/`), layout (header/footer), shared models (`errors.model.ts`, `loading-state.model.ts`).
- `features/` — one folder per route/domain. `article/` and `profile/` are split into `pages/`, `components/`, `services/`, `models/` (`profile/` also has its own `profile.routes.ts`); `settings/` is just a single flat component.
- `shared/` — cross-feature reusable pieces (components, directives, pipes).

**Change detection**: zone.js-based — `provideZoneChangeDetection()` is added in `src/main.ts` (not in `app.config.ts`). Not zoneless; no signals or `OnPush` are used. State is plain RxJS: mostly manual `.subscribe()` in components, some `| async` in templates, and `RxLet` from `@rx-angular/template` in `home.component.ts`. Stay consistent with this style unless asked to migrate.

**HTTP pipeline** (order matters, wired in `app.config.ts` via `withInterceptors([apiInterceptor, tokenInterceptor, errorInterceptor])`):

1. `apiInterceptor` prefixes every request with the remote API base URL — feature services call relative paths like `/articles` or `/user`, never full URLs.
2. `tokenInterceptor` attaches `Authorization: Token <jwt>` from `JwtService` (reads/writes `localStorage.jwtToken`) when present.
3. `errorInterceptor` unwraps HTTP errors to `err.error` before they reach subscribers.

**Auth/session state**: `UserService` (`core/auth/services/user.service.ts`) holds the current user in a `BehaviorSubject` and exposes `currentUser` / `isAuthenticated` observables consumed across the app (route guards in `app.routes.ts`, header, `if-authenticated` directive). Session is restored on bootstrap via `provideAppInitializer(initAuth)` (`app.config.ts`), which calls `UserService.getCurrentUser()` if a JWT is present in storage.

Route guards are inline functional guards (`() => inject(UserService).isAuthenticated...`) defined directly in `app.routes.ts` rather than separate guard files.

**Known duplication**: `core/auth/if-authenticated.directive.ts` and `shared/directives/if-authenticated.directive.ts` are near-identical, and **both are in use**:

- `core/auth/` version → `core/layout/header.component.ts`, `features/article/pages/article/article.component.ts`
- `shared/directives/` version → `features/article/pages/home/home.component.ts`

Changing only one makes auth-conditional UI behave differently across pages — change both (or consolidate) together.
