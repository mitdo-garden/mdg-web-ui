# Mitdo garden app (React)

React 18 + Vite. Garden data loads from [`mdg-tempo-svc`](../mdg-tempo-svc) under `/tempos`. **Google sign-in** uses sibling service [`mdg-auth-svc`](../mdg-auth-svc) (Go + MySQL) under `/auth`.

### Environments (Vite modes)

| Script | Mode | Env files |
|--------|------|-----------|
| `npm run dev` | `development` | `.env` + `.env.development` |
| `npm run build:test` / `preview:test` | `test` | `.env` + `.env.test` |
| `npm run build` / `preview` | `production` | `.env` + `.env.production` |

Browser config lives in `src/config.js` (`VITE_*` only). Dev proxy target is `AUTH_API_ORIGIN` (not exposed to the browser).

```bash
# terminal 1
cd ../mdg-auth-svc && make run-dev

# terminal 2
cd ../mdg-tempo-svc && make migrate && make run-dev

# terminal 3
npm install
npm run dev               # http://localhost:5173
```

Register Google redirect URI: `http://localhost:8080/auth/google/callback` (on **mdg-auth-svc**, not this app).

## macOS desktop app (Electron)

This repo now includes a desktop wrapper for macOS in [mdg-web-ui/desktop/main.cjs](desktop/main.cjs).

Default behavior: desktop serves the built UI from a local `http://127.0.0.1:*` server, so you can remove the hosted web frontend and keep only backend services.

Desktop API endpoints come from [mdg-web-ui/.env.desktop](.env.desktop). Point those URLs to your backend host (not CloudFront web hosting).

For OAuth redirect and CORS from desktop loopback origin, enable backend config:
- `frontend.allow_desktop_origin: true` in `mdg-auth-svc`
- `frontend.allow_desktop_origin: true` in `mdg-tempo-svc`

- Dev desktop app (opens local Vite):

```bash
npm run desktop:dev
```

- Start desktop app (local built UI + remote backend APIs from `.env.production`):

```bash
npm run desktop:start
```

Desktop build uses `--base ./` so assets load correctly from `file://` inside Electron.

- Build macOS `.dmg`:

```bash
npm run desktop:pack
```

Optional override target URL:

```bash
MITDO_DESKTOP_URL=https://mitdo.cloud npm run desktop:start
```

## Structure

```
src/
  main.jsx, App.jsx        entry + routes
  store.jsx                useReducer store + localStorage (user/settings)
  data.js                  DEFAULT_SETTINGS + settleTempos
  lib.js                   scheduling and labels
  styles.css               theme tokens (light/dark) and layout
  components/
    TempoMap.jsx           garden page: toolbar and 3D garden, one bed per shared tag
    Plant.jsx              SVG plant: stage = confidence, droop = due
    GardenWalk.jsx         full-screen walk for presenting
    ReviewPanel.jsx        inline review queue
    Sidebar.jsx, Burst.jsx
  views/
    MapView.jsx            toolbar, tag filter, map + review
    TempoPage.jsx          /tempos/:id detail popup
    TrackView.jsx          stats, heatmap, log, reminder settings
```

## Data model

Tempos only. Organize with **tags**. `x` and `y` are 0–1 fractions of the map size.

## Where to plug in a backend

- `lib.js` `generateExample`: call an LLM to create examples.
- `lib.js` `schedule`: replace SM-2-lite with FSRS.
- Reminders: a server job sends to the enabled channels; the UI only stores preferences today.
