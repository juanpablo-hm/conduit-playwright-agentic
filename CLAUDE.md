# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

**Conduit** is a social blogging app (a Medium.com-style clone) built with Angular 22. It's the RealWorld reference frontend implementation, used as the practice/target application for **Bondar Academy**'s test automation training — students write automated tests (e.g. Cypress/Playwright suites in separate repos) against this app. There are currently no spec files in this repo itself.

The app talks to a fixed remote API at `https://conduit-api.bondaracademy.com/api` (hardcoded in `src/app/core/interceptors/api.interceptor.ts`) — there is no local backend or `environment.ts` files to swap.

## Commands

```bash
npm install       # install deps (Node ^22.22.3 || ^24.15.0 || >=26.0.0)
npm start         # ng serve, http://localhost:4200, auto-reload
npm run build     # ng build, output to dist/angular-conduit
npm test          # ng test (Karma/Jasmine) — no .spec.ts files exist yet
```

There is no ESLint config in the repo despite the `lint` script in `package.json` (`ng lint --force`) and no `lint` architect target in `angular.json` — it will not run successfully as-is. Formatting is instead enforced via `lint-staged` + `prettier` on pre-commit (Husky, `.husky/pre-commit`), covering `*.{ts,html,css,json,md}`.

## Architecture

Standalone-components Angular app (no NgModules). Routes lazy-load standalone components/route files directly via `loadComponent`/`loadChildren` in `src/app/app.routes.ts`.

- `core/` — app-wide singletons: auth (`core/auth/`), HTTP interceptors (`core/interceptors/`), layout (header/footer), shared models (`errors.model.ts`, `loading-state.model.ts`).
- `features/` — one folder per route/domain (`article/`, `profile/`, `settings/`), each internally split into `pages/`, `components/`, `services/`, `models/`.
- `shared/` — cross-feature reusable pieces (components, directives, pipes).

**HTTP pipeline** (order matters, wired in `app.config.ts` via `withInterceptors([apiInterceptor, tokenInterceptor, errorInterceptor])`):

1. `apiInterceptor` prefixes every request with the remote API base URL — feature services call relative paths like `/articles` or `/user`, never full URLs.
2. `tokenInterceptor` attaches `Authorization: Token <jwt>` from `JwtService` (reads/writes `localStorage.jwtToken`) when present.
3. `errorInterceptor` unwraps HTTP errors to `err.error` before they reach subscribers.

**Auth/session state**: `UserService` (`core/auth/services/user.service.ts`) holds the current user in a `BehaviorSubject` and exposes `currentUser` / `isAuthenticated` observables consumed across the app (route guards in `app.routes.ts`, header, `if-authenticated` directive). Session is restored on bootstrap via an `APP_INITIALIZER` (`app.config.ts`) that calls `UserService.getCurrentUser()` if a JWT is present in storage.

**Known duplication**: `core/auth/if-authenticated.directive.ts` and `shared/directives/if-authenticated.directive.ts` are near-identical (differ only in the relative import path to `UserService`). Check which one a component actually imports before editing either.

Route guards are inline functional guards (`() => inject(UserService).isAuthenticated...`) defined directly in `app.routes.ts` rather than separate guard files.
