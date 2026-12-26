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
| `npm run pack`      | Build, then make the upload package in `deploy/`          |
| `npm run ship`      | Pack, upload to a Docker server, restart the container    |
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
| `public/favicon.svg`                    | The site's logo, shown in the browser tab            |
| `public/favicon.ico`                    | The same logo for browsers that cannot show an SVG   |
| `public/apple-touch-icon.png`           | The same logo for a phone's home screen (180 × 180)  |

`og.png` is a screenshot of the first screen. Retake it if the opening lines change.

`favicon.ico` and `apple-touch-icon.png` are pictures of `favicon.svg`. If the logo changes, make them again
and raise the number in `favicon.svg?v=` in `index.html`, so browsers fetch the new one instead of a saved copy.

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

## Visit statistics

Visits are counted with Yandex Metrica. `METRIKA_ID` at the top of `vite.config.ts` holds the
counter number, the one shown next to the site on Metrica's "Мои счетчики" page. Set it to `0`
and the site is built without the counter.

With a number set:

- The build writes Metrica's counter code into the page. The code runs only on the site's
  own address (the canonical link in `index.html`), and not in a headless or automated
  browser. So `npm run dev`, `npm start` on localhost and scripted checks add no visits.
- The page tells Metrica two things about a visit, listed in its report
  "Отчеты → Содержание → Параметры визитов": `language`, the language the page was read in,
  and `watched`, the parts of the page the visitor spent at least two seconds in
  (`src/film/watched.ts`).
- The footer says that visits are counted and links to Yandex's page about opting out.
  Metrica's terms of use ask for that. The text is `footer.stats` in `src/content/`.
- The contact form's fields carry Metrica's class `ym-disable-keys` (`src/sections/Contact.tsx`).
  Without it Metrica's form analytics sends the text typed into them. That part is switched on
  in the counter's settings, not in the code of the site.
- The server lets Metrica's own sites show the page in a frame, which its click map needs
  (`server/index.js`). Every other site is still refused.

Session Replay ("Вебвизор") is left out of the code. It replays changes to the page's markup, not the
3D canvas, so a recording would show the captions without the film. This page also changes
its markup on every frame while it scrolls, which is extra work for the recorder. To try
it, add `webvisor: true` to the `init` options in `vite.config.ts`.

## Settings

All optional, read from `.env` by `npm start`:

| Variable             | Meaning                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `PORT`               | Port for `npm start`, 3000 by default                                   |
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather                                               |
| `TELEGRAM_CHAT_ID`   | Chat that receives the messages                                         |
| `TRUST_PROXY`        | Set to `1` behind a web server, so the rate limit sees real addresses   |
| `DATA_DIR`           | Where `messages.jsonl` is kept, `./data` by default                     |

## Put it online

The site's address, `https://khidirbek.uz`, is written in `index.html` (the canonical link,
`og:url` and `og:image`). Change it there if the domain changes. The server reads the
canonical link from the built page and answers requests for `www.` with a redirect to it.

Any host that runs Node 20 or newer works. Make the package first:

```
npm run pack
```

It leaves `deploy/khidirbek-uz.zip`: the built site, the server code, and a `package.json`
with a lock file for only the two packages the server needs, at the versions tested here.
Nothing is built on the server.

A host that builds from the repository itself needs no package: `npm ci`, `npm run build`,
then `npm start`.

### cPanel hosting with "Setup Node.js App"

1. In File Manager make a folder next to `public_html`, for example `portfolio`. Upload the
   zip into it and extract it there.
2. Open Setup Node.js App and create an application: Node.js 22 or newer, mode Production,
   application root `portfolio`, application URL `khidirbek.uz`, startup file `app.cjs`.
3. Press Run NPM Install, then Restart.
4. Turn on the free SSL certificate for the domain and Force HTTPS Redirect.
5. Copy `.env.example` to `.env` in the same folder and set `TRUST_PROXY=1`. For Telegram
   forwarding fill in the bot token and chat id too. Restart.

If the hosting's placeholder page shows instead of the site, delete the placeholder index
file from `public_html`. To update the site later: `npm run pack` again, upload and extract
over the old files (leave `data/` and `.env` alone), restart.

### A server with Docker

For a machine where a Caddy container already provides HTTPS and shares a Docker network
named `proxy` with the applications behind it:

```
npm run ship root@your-server
```

It builds the package, uploads it to `/opt/portfolio` and starts one container named
`portfolio`: 256 MB, read-only, no published port. The same command updates the site later.
Then point the domain at the server and give Caddy the site:

```
khidirbek.uz, www.khidirbek.uz {
	reverse_proxy portfolio:3000
}
```

Messages from the contact form are kept in `/opt/portfolio/data` on the server. An optional
`.env` in `/opt/portfolio` holds the Telegram settings; after changing it run
`docker compose up -d` there.

Without Docker the package runs wherever Node does: `npm ci --omit=dev`, then `npm start`,
behind a web server that adds HTTPS (set `TRUST_PROXY=1`).

### DNS

With hosting from the registrar the domain only needs the hosting's name servers. For a
server of your own add two A records, `@` and `www`, with the server's address.

## Layout of the project

```
index.html            page shell and meta tags
app.cjs               startup file for hosting panels (loads server/index.js)
docker/               Dockerfile and compose file that go into the upload package
scripts/pack.mjs      makes the upload package
scripts/ship.mjs      uploads the package to a Docker server and restarts the container
server/               Express: api.js (contact form), index.js (serves dist/)
src/content/          all text, three languages
src/film/             scroll clock, timeline, captions, labels, top bar, chapter line
src/metrika.ts        visit counter (Yandex Metrica)
src/scene/            the 3D sets and the camera
src/sections/         the page below the film: work, path, contact, footer
src/styles/           base.css, film.css, doc.css
public/               model, photo, CV, share picture
```

## Not part of the site

`Загрузки/` is a personal downloads folder that happens to sit in this directory.
Git ignores it, the dev server refuses to serve it and the build never touches it.
Do not copy it to a server. `data/` and `.env` are ignored by git as well.
