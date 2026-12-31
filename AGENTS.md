# Mitdo — agent guide

React 18 + Vite learning app. Auth is `mdg-auth-svc`; garden data is `mdg-tempo-svc` (`GET /map`, review, tempo — no collections). The reducer in `store.jsx` is the client contract; only `user`/`settings` stay in localStorage (`recall-react-v3`).

```bash
# terminal 1 — auth service (Viper: APP_ENV=dev|test|prd)
cd ../mdg-auth-svc && make run-dev

# terminal 2 — tempo / garden API
cd ../mdg-tempo-svc && make migrate && make run-dev   # :8081

# terminal 3 — UI (Vite modes: development|test|production)
npm install
npm run dev           # --mode development
npm run build         # --mode production
npm run build:test    # --mode test
npm test              # unit tests (Vitest), next to the files as *.test.js(x)
```

UI config: `src/config.js` + `.env.development` / `.env.test` / `.env.production`.  
`VITE_API_BASE_URL` → **mdg-auth-svc** (`:8080`). `VITE_TEMPO_API_BASE_URL` → **mdg-tempo-svc** (`:8081`). Auth secrets stay in **mdg-auth-svc**, never in the UI.

Garden data loads from tempo-svc (`GET /map`) after sign-in via `src/tempoApi.js`. There is no frontend seed garden. The list is a client view; create and delete hit the API.

Verify UI changes in the browser: click, type, and submit. A screenshot of a static screen is not enough. Do not commit unless the user asks.

## Words

A **tempo** is the reviewed unit (`type: "tempo"`). The UI is **tempos only** — no collection or link concept in the client. Organize with **tags**. Do not reintroduce collections or tempo↔tempo links, and do not add a translator that maps old names (`topic`, `category`, `collection`) onto tempos.

## Rules that the UI already enforces

- The list is a garden and shows tempos only. There is no map position. Beds are computed in the browser from shared tags (`src/beds.js`): a tempo stands in the bed of its most shared tag, tags used once share the mixed border. A bed with more than 24 tempos splits into tag combinations (`aws + ecs`) that keep the topic's plants. Beds are never stored and are not collections.
- A plant shows real data: growth stage is confidence (sprout, seedling, first bud, first flower, full bloom), drooping is due, straw colour is overdue by more than a day. Low and high confidence must look very different at a glance: small and dull against tall, deep green and full of flowers or fruit. The kind of plant only marks the topic: a bed holds only plants, the topic's own and whatever the garden has least of. A tempo is only ever a plant or an animal, no other objects (`flowerOf`). The animals are outside the beds, on the lawn. Animals are never babies: level 1 is a small, pale animal, level 5 a big, bright one with a ribbon and a flower. All 16 plants must grow in the garden once 16 tempos are plants, and all six animals live there likewise (`shareKinds`, only on an unfiltered garden); the choice is kept on the device. They run about, and stop when pointed at, so that they can be clicked; due ones walk slower, straw coloured and with sleepy eyes. Every animal moves. Every animal running on the lawn is a tempo. The garden is 3D only. Clicking a plant opens its detail popup directly, with no card in between. Positions are computed, never saved. Picking is done in screen pixels (`under` in `src/garden3d.js`), and labels too small to read are hidden until the plant is pointed at.
- Add a tempo by name. Delete sits in the detail popup. Opening a tempo navigates to `/tempos/:id` and shows the detail popup over the current screen. Tabs are `/content`, `/examples`, `/review`, and `/reminder` on that same popup; without one it opens the first tab it shows. Do not place tempos by clicking a canvas.
- Tags are lowercase tokens on tempos. The list filter searches tags with `GET /tags` as you type and shows each full name. The tag field on a tempo searches existing tags the same way and can add a new one. Replacing tags with `[]` must stick.
- On a phone (`max-width:860px` or `max-height:500px`, also in `src/phone.js`) the sidebar becomes a bottom bar, the garden's tools sit in two rows on top, Plant and seasons at the bottom, and an upright screen gets taller bed rows.
- The create, detail and review popups share one frame (`.tempo-peek.season-popup`), coloured by season in `src/garden.css`. No landscape picture inside a popup.
- Production uses hash URLs (`/#/review`), so never read `window.location.pathname` or `.search` to find the screen or the filters. Use the router's location, and check navigation on a production build.
- "Tempo customize" (`/customize`, never called "layout" in the UI) decides what a tempo shows, by its tags: tab order and which tabs show, the fields and Attachments in Content, and extra components. The page is a list; creating or updating one opens a large popup that looks like the tempo popup and is edited in place, saved with a button. It fits a tempo that has all of its tags, whatever other tags it has. If several fit and none is saved, a popup with a preview (`ChooseCustom.jsx`) asks once and has to be answered, when a tempo is opened or its tags change; after that one line under the tags names it, with "Change". The choice is stored on the tempo (`customId`, saved by `saveTags`: with the tags when they change, else alone with `PUT /tempos/:id/custom`); there is no priority to manage. The tempo keeps its customization while that fits. If only one fits, opening the tempo popup saves it without asking, so that the tempo counts as using it. Without a choice the one with more tags is used, then the older one. A customization that is saved on a tempo cannot be deleted; mdg-tempo-svc checks only `customId`, not tags. Without a match the popup is the standard one, and that must not change. The Content tab cannot be hidden, because the tags are there. The Content field is always in a customization, with that name: it can be moved, not renamed or removed.
- Customizations (`/tempos/customs`) and the text of their fields (`fieldValues` on a tempo, saved with `PATCH /tempos/:id/fields`) are stored by mdg-tempo-svc. Only `src/customs.js` handles them. A text stays in localStorage (`mitdo-tempo-unsaved-v1:<user id>:<tempo id>`) until the service has it, and is sent again on the next visit, on reconnect or with "Try again"; the tempo popup says so meanwhile. Load a tempo through `loadWithFields`, so its texts arrive with it. The field of type `content` is always `tempo.content`; never move or copy it, and always show it when it has text. Attachments likewise always show when there are any.
- A field has no id. Its name (capitals and spaces aside) says which one it is, in every customization, and a tempo has one text for it: always read with `textOf` and write with `saveFieldText`. A renamed field is a new, empty field. A field whose type changes between handwriting and text starts empty, and writing in it replaces the old text. Otherwise nothing written is deleted: texts without a field are named under the tags ("Not shown here"). The two built-in fields are the types `content` and `attachments`. Customization ids are UUIDs made by mdg-tempo-svc. The rules are in `src/fields.js`, without storage or React.
- Extra components are written in code and listed in `src/parts.jsx`; a customization only switches them on. The first two say the word and its examples aloud with the browser's `speechSynthesis` (`en-US`). One slider beside the name sets the speed for both (0.4 to 1.5, 1 at first), kept in localStorage only.
- Confidence is the growth stage, the meter color and the 1–5 control. Do not add a sentence that restates it.
- Dark mode is the sidebar switch (`theme`: `light` | `dark` | `system`). Persist it. `system` follows the device until the user flips the switch.
- Filters sit in one bar above the list. Review opens on `/review` over that list.

Sort, the review session, tempo flip, and sidebar collapse stay in the browser. Do not add APIs for them.

## Look

The whole app shares the garden's colors: leaf green and sky by day, night garden with lamp yellow in dark mode. The 3D scene fills the garden page behind the toolbar; other pages stand on `GardenScene`, and sign-in on `LoginGarden`, which is flat so three.js is not loaded before sign-in. Take colors from the tokens in `src/styles.css` and `src/garden.css`. No beige paper texture.

## Layout

```
src/main.jsx          boot; calls applyTheme before render
src/App.jsx           views: map | tempo | track; login gate
src/config.js         VITE_* app config (apiBaseUrl, env)
src/auth.js           Google via config.apiBaseUrl → mdg-auth-svc; GitHub still local
src/store.jsx         reducer + localStorage
src/data.js           DEFAULT_SETTINGS + settleTempos (no seed garden)
src/lib.js            schedule (SM-2-lite), labels
src/theme.js          dark mode
src/beds.js           groups loaded tempos into beds by tag; plants per topic
src/animals3d.js      the animals: soft forms melted into one smooth mesh with stepping legs, and their pictures for the popups
src/outdoors3d.js     places on the lawn, and how the animals run about
src/plants3d.js       the plants of the 3D garden; each kind is also drawn flat in src/components/Plant.jsx
src/garden.css        garden and walk styles
src/components/TempoMap.jsx    toolbar, 3D garden, create and walk
src/components/Plant.jsx       SVG plant for the popup and the walk; colors shared with 3D
src/components/GardenScene.jsx landscape behind the walk
src/components/LoginGarden.jsx landscape behind sign-in and the loading screens, by season
src/components/MediaGallery.jsx attachments: pictures, video, sound, files, full view and upload
src/components/SeasonPicker.jsx season choice in the garden and on sign-in
src/components/SeasonFrame.jsx season trim and coloured top band of the create, detail and review popups
src/components/GrowthPicker.jsx confidence 1–5 as growth stages
src/fields.js         rules of Tempo customize: which customization a tempo uses, which text belongs in which field
src/customs.js        storage of customizations and of the text of their fields
src/parts.jsx         extra components a customization can switch on
src/views/CustomizeView.jsx    /customize: the list
src/components/CustomizePopup.jsx /customize/:id: the popup edited in place, with a preview
src/components/CustomUsed.jsx  under a tempo's tags: its customization, "Change", texts not shown
src/components/ChooseCustom.jsx popup to choose between customizations that fit
src/components/CustomPreview.jsx a tempo popup only to look at, for one customization
src/components/TempoFields.jsx one field to edit or read, by type
src/components/Handwriting.jsx handwriting field: pen, highlighter, eraser, colours; stored as lines in the field's text
src/components/SortableList.jsx rows or tabs ordered by dragging or arrow keys
src/components/TagPicker.jsx   tags with search, used by the popups and Tempo customize
src/components/SpeakButton.jsx says an English word aloud
src/components/NameInput.jsx   tempo name as the popup title, edited in place
src/garden3d.js       three.js scene; layout, plants, camera, picking
src/landscape3d.js    ground, woodland and undergrowth around the beds; trees in front of the camera shrink away
src/cabin3d.js        log cabin at the back
src/life3d.js         wind, smoke, petals, butterflies, birds, clouds, rabbits; still when reduced motion is on
src/looks3d.js        colours by day, night and season
src/seasons.js        chosen season (spring, summer, autumn, winter), kept in localStorage only; style, never data
src/shapes3d.js       small coloured shapes shared by these files
src/components/Garden3D.jsx    garden canvas, bed buttons, keyboard list; lazy-loaded so three.js stays out of the main bundle
src/components/PlantList.jsx   plain list, only when 3D cannot start
src/components/GardenWalk.jsx  full-screen walk for presenting tempos
src/components/ReviewPanel.jsx review queue on the map screen
src/views/LoginScreen.jsx      Google and GitHub sign-in
src/views/MapView.jsx          tempo list, filters, review session on /review
src/views/TempoPage.jsx        /tempos/:id popup; tabs content, examples, review, reminder
src/views/TrackView.jsx        stats, heatmap, reminder settings
vite.config.js        proxies VITE_API_BASE_URL to AUTH_API_ORIGIN
.env.development|.test|.production
```

Tempos have no map coordinates. Do not store or send `x` / `y`, and do not add a positions API.

## API

Base `/tempos`. JSON. Times are ISO-8601. Errors:

```json
{ "error": { "code": "not_found", "message": "Tempo t_dns was not found." } }
```

`400` malformed, `401` no session, `404` missing id, `409` duplicate tag, `422` rule break.

### User

The garden belongs to one user. Session cookie `mitdo_session` (httpOnly, `SameSite=Lax`, `Secure` outside local dev). Every route except the auth starts and callbacks requires it. A missing or dead session is `401` `unauthenticated`.

`provider` is `google` | `github`. The same email from the other provider signs into the same user and does not open a second garden. `email` and `avatarUrl` may be `null`.

`GET /auth/google` and `GET /auth/github` are browser navigations, not JSON. `302` to that provider. `state` is stored in a short-lived cookie and checked on the way back.

`GET /auth/google/callback` and `GET /auth/github/callback` take `code` and `state`. A mismatch is `400` `invalid_state`. The provider refusing access redirects to `/?error=access_denied` and sets no session. Success sets `mitdo_session` and redirects to `/`.

`POST /auth/logout` → `204`. Clears the cookie.

`GET /me`

```json
{
  "id": "u_01",
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "avatarUrl": "https://lh3.googleusercontent.com/a/example",
  "provider": "google",
  "theme": "system"
}
```

`PATCH /me` `{ theme }` → `{ theme }`. `theme` is `light` | `dark` | `system`.

### Shell

- `GET /summary` → `{ dueCount, streakDays }`

### Map

`GET /map` query bound to a struct with `validate` tags (`q`, `due`, `tag`, `limit` 1–100 default 40, `offset` ≥ 0). Invalid params → `400`.

List stubs only — no `content`. Ordered due first, then lowest confidence. Response includes `total`, `hasMore`, `dueCount`. Opening a tempo loads `GET /tempos/:id` on demand. UI “Load more” appends the next page.

```json
{
  "tempos": [
    { "id": "t_dns", "name": "DNS", "scale": 1, "confidence": 4, "due": "2026-10-28T01:00:00Z", "tags": ["naming"] }
  ],
  "total": 120,
  "limit": 40,
  "offset": 0,
  "hasMore": true,
  "dueCount": 7
}
```

- `POST /tempos` `{ name }` → `201` tempo.
- `DELETE /tempos/:id` → `204`.

### Review

`GET /review` — lightweight queue only (due tempos, else the five lowest `confidence`). No content payloads.

```json
{ "source": "due", "items": [{ "id": "t_tcp", "name": "TCP handshake", "tags": ["networks"], "confidence": 2, "due": "2026-11-01T01:00:00Z" }] }
```

`GET /review/tempos/:id` — card-shaped detail for one queue item (fetch on demand / prefetch next).

```json
{ "id": "t_tcp", "name": "TCP handshake", "content": "...", "examples": [{ "id": "e_1", "text": "..." }], "tags": ["networks"], "media": [{ "id": "m_1", "kind": "image", "url": "https://...", "title": "SYN" }] }
```

`source` is `due` or `extra`. Flip and queue index stay in the client.

- `POST /tempos/:id/reviews` `{ rating }` `rating` 1–5. Server sets `confidence`, `ease`, `intervalDays`, `due`, appends history, and logs `{ channel: "app", status: "Reviewed" }`. Response is those four schedule fields plus `id`.
- `POST /tempos/:id/examples` `{ text }` → `201` `{ id, text }`
- `POST /tempos/:id/examples/generate` no body. Server writes one example from name and content and returns `{ id, text }`.

### Tempo

`GET /tempos/:id` full tempo.

`PATCH /tempos/:id` any of `name`, `content`, `scale`.

```json
{
  "id": "t_dns",
  "name": "DNS",
  "content": "...",
  "examples": [{ "id": "e_1", "text": "..." }],
  "tags": ["naming", "lookup"],
  "media": [{ "id": "m_1", "kind": "image", "url": "https://cdn.example/a.png", "title": "Lookup" }],
  "confidence": 4,
  "due": "2026-10-28T01:00:00Z",
  "ease": 2.5,
  "intervalDays": 7,
  "reminder": {
    "channels": { "push": true, "email": false, "telegram": false, "slack": false },
    "mode": "auto",
    "time": "08:00",
    "fun": true
  }
}
```

`media.kind` is `image` | `audio` | `video`. `reminder.mode` is `auto` | `daily` | `weekly`. `time` is `HH:mm`.

- `PUT /tempos/:id/tags` `{ tags }` replaces the list. Normalize case, drop duplicates. An empty list stays empty.
- `PUT /tempos/:id/custom` `{ customId }` → `204`. Saves only the customization; the tags stay.
- `GET /tags?q=gram` → `{ tags: [{ name, count }] }`. `q` matches anywhere, case-insensitive.
- `DELETE /tempos/:id/examples/:exampleId` → `204`
- `POST /tempos/:id/media` JSON `{ kind, url, title }` or `multipart/form-data` (`file`, `kind`, `title`). Response media object uses a real `url`, not a data URL.
- `DELETE /tempos/:id/media/:mediaId` → `204`
- `PATCH /tempos/:id/reminder` any of `channels`, `mode`, `time`, `fun`.

### Reminders screen

`GET /tracking`

```json
{
  "dueCount": 12,
  "averageConfidence": 2.8,
  "reviewsLast7Days": 9,
  "totalReviews": 140,
  "tempos": [{ "id": "t_dns", "name": "DNS", "confidence": 4, "due": "2026-10-28T01:00:00Z" }],
  "heatmap": [0, 1, 3],
  "log": [{ "tempoId": "t_dns", "name": "DNS", "channel": "push", "status": "Reviewed", "at": "2026-10-22T01:00:00Z" }]
}
```

`heatmap` is 28 days, oldest first. `log` is the newest 8. `channel` is `push` | `email` | `telegram` | `slack` | `app`. `status` is `Reviewed` | `Opened` | `Ignored`.

`GET /settings` and `PATCH /settings`:

```json
{ "channels": { "push": true, "email": true, "telegram": true, "slack": false }, "quietFrom": "22:00", "quietTo": "07:00" }
```

A tempo channel control stays disabled while that channel is off in settings. Per-tempo edits use `PATCH /tempos/:id/reminder`.

## Local persistence

`store.jsx` keeps `user` + `settings` in localStorage. Tempos are loaded from `GET /map` after sign-in and are not seeded in the client. Sign-out clears the in-memory garden. A saved `user` whose `provider` is not `google` or `github` is dropped.

Google and GitHub sign-in are **mdg-auth-svc**. In development the UI calls the backend **directly** (`VITE_API_BASE_URL=http://localhost:8080`) with `credentials: 'include'`. OAuth callbacks are on `:8080` so the HttpOnly `mitdo_session` cookie is set for host `localhost` (ports share it). CORS allows `http://localhost:5173`. Configure providers in `mdg-auth-svc/configs/config.dev.yaml` (OAuth secrets in Vault KV). Register Google/GitHub redirect URIs as `http://localhost:8080/auth/{google|github}/callback`.
