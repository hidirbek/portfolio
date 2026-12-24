# Khidirbek Oktyabrov — portfolio

A portfolio that plays like a film as you scroll. The camera starts on the smart audio
badge (rendered from the real board and case files), opens it up, then moves through a
warehouse, a shop, a phone and out to sea. Below the film is an ordinary page: more work,
the path so far and a contact form.

React and Three.js in the browser, a small Node.js (Express) server behind it.
English, Uzbek and Russian.

## Run it

Node.js 20 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173. The contact API runs inside the dev server, so this one
command is all you need while working.

| Command             | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Dev server with hot reload, site and API on port 5173     |
| `npm run build`     | Builds the site into `dist/`                              |
| `npm start`         | Serves `dist/` and the API with Node (port 3000)          |
| `npm run preview`   | Build, then start                                         |
| `npm run typecheck` | TypeScript check                                          |

## Change the content

All text lives in three files with the same shape, one per language:

- `src/content/en.ts`, `src/content/uz.ts`, `src/content/ru.ts`
- `src/content/types.ts` holds the shape and `PROFILE`: email, Telegram, GitHub, CV and photo paths

Files the page uses:

| File                                    | Used for                                             |
| --------------------------------------- | ---------------------------------------------------- |
| `public/cv/Khidirbek_Oktyabrov_CV.pdf`  | The "Download CV" button                             |
| `public/img/khidirbek.jpg`              | The photo on the badge's name card                   |
| `public/models/badge.glb`               | The badge: case, board, battery                      |
| `public/og.png`                         | Picture shown when the link is shared (1200 × 630)   |

`og.png` is a screenshot of the first screen. Retake it if the opening lines change.

## Tune the film

| File                    | What it controls                                           |
| ----------------------- | ---------------------------------------------------------- |
| `src/film/timeline.ts`  | When each caption comes and goes, measured in screens      |
| `src/scene/shots.ts`    | Camera position, target and lens for every moment          |
| `src/film/rooms.ts`     | Background and ink colours of the three rooms              |
| `src/film/TagLayer.tsx` | The callout labels and which way each one points           |
| `src/scene/*.tsx`       | The sets: badge, warehouse, network, shop, phone, sea      |

While `npm run dev` is running, `__film.go(3.5)` in the browser console jumps to that
moment of the film.

The layout adapts on its own. On upright and narrow screens the picture goes on top and the
caption under it, and the camera steps back (`src/film/layout.ts` holds the test, the same one
as the media query in `film.css`). A caption that is still too tall for its screen, on a phone
held sideways for instance, is set in smaller type until it fits (`src/film/fit.ts`).
Without WebGL the film becomes a plain page with the same text.

## Contact form

`POST /api/contact` checks the message and appends it to `data/messages.jsonl`
(one JSON object per line). One address can send five messages in ten minutes.

To also get each message in Telegram, copy `.env.example` to `.env` and fill in
`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.

## Settings

All optional, read from `.env` by `npm start`:

| Variable             | Meaning                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `PORT`               | Port for `npm start`, 3000 by default                                   |
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather                                               |
| `TELEGRAM_CHAT_ID`   | Chat that receives the messages                                         |
| `TRUST_PROXY`        | Set to `1` behind Caddy or nginx, so the rate limit sees real addresses |
| `DATA_DIR`           | Where `messages.jsonl` is kept, `./data` by default                     |

## Put it online

Any host that runs Node works (a VPS, Render, Railway and the like):

```
npm ci
npm run build
npm start
```

Set `TRUST_PROXY=1` if a reverse proxy sits in front. Keep `data/` on a disk that survives
restarts, or point `DATA_DIR` at one.

The address of the site, `https://khidirbek.uz`, is written in `index.html` (the canonical
link, `og:url` and `og:image`). Change it there if the domain changes. Requests for
`www.` are answered with a redirect to the bare domain.

## Layout of the project

```
index.html            page shell and meta tags
server/               Express: api.js (contact form), index.js (serves dist/)
src/content/          all text, three languages
src/film/             scroll clock, timeline, captions, labels, top bar, chapter line
src/scene/            the 3D sets and the camera
src/sections/         the page below the film: work, path, contact, footer
src/styles/           base.css, film.css, doc.css
public/               model, photo, CV, share picture
```

## Not part of the site

`Загрузки/` is a personal downloads folder that happens to sit in this directory.
Git ignores it, the dev server refuses to serve it and the build never touches it.
Do not copy it to a server. `data/` and `.env` are ignored by git as well.
