# ![Conduit](logo.png)

**Conduit** is a social blogging application (a Medium.com-style clone) built with Angular. It demonstrates a realistic single-page app with user authentication, full CRUD for articles and comments, tags, favorites, following other users, and paginated article feeds.

It is based on the [RealWorld](https://github.com/gothinkster/realworld) Angular frontend, adapted to work with the Bondar Academy backend API.

## Practice project for Bondar Academy

This repository is used as a hands-on application for learning and practicing **test automation** at [Bondar Academy](https://www.bondaracademy.com/). Students use it as a realistic, full-featured web app to write and run automated tests against (UI and API).

Explore the available training programs at **https://www.bondaracademy.com/**.

## Backend API

The app talks to the Bondar Academy Conduit API:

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
