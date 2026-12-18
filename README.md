# Fantasy Sport Exchange — Web Client

A React + TypeScript single-page app for a **fantasy sports player exchange**: managers in a fantasy league can trade, borrow, and lend players with each other, using cash or other players.

This repository holds **only the frontend**. It talks to a separate REST backend (not included) that handles authentication, league data, and order matching.

---

## Features

- **Sign-in through the backend.** Users sign up or sign in with email, phone and US state, then authenticate with Yahoo! Fantasy through the backend's OAuth flow. The backend redirects back with a JWT in the URL hash (`#token=...`).
- **Multi-league support.** Switch between leagues and seasons. League and game settings are loaded from the backend (`/auth/user/appconfig`).
- **Home dashboard.** Search players and see an overview of the league.
- **Roster.** Your team, with each player's status: on market, borrowed, or lent.
- **Player profile.** Per-player stats grouped by the league's stat categories, with a stat refresh.
- **Borrow / Lend (repo market).** Lend a player for a time window in exchange for a borrow cost, or borrow one from another team. Players return automatically.
- **Trade (outright market).**
  - *Player vs Cash* (`pvc`)
  - *Player vs Player* (`pvp`)
  - *Outright* sale
- **Bids and offers.** Place, counter, accept, reject, or cancel bids, trade offers, and borrow offers. Orders can expire, and leagues can enable a "rapid" market.
- **Trade blotter / history.** Full history of your orders and trades.
- **Wallet.** Balance, transactions, and adding funds.
- **Responsive layout.** Built for both mobile and desktop, using `react-device-detect` and Tailwind CSS.

## Tech stack

| Area          | Library                                                          |
|---------------|------------------------------------------------------------------|
| UI            | React 18, TypeScript, Tailwind CSS, lucide-react                 |
| Build / dev   | Vite 4                                                           |
| Routing       | react-router-dom v6                                              |
| Data fetching | TanStack Query v5 (cached in localStorage), fetch / axios        |
| Auth          | JWT (decoded client-side with `jwt-decode`)                      |
| Misc          | date-fns, react-datepicker, react-select                         |

## Getting started

### Prerequisites

- Node.js 18 or later and npm
- A running instance of the compatible backend API (see [Backend API](#backend-api))

### Install and run

```bash
git clone https://github.com/rupeshdg/fairroster_webapp.git
cd fairroster_webapp
npm install
cp .env.example .env.local   # then set VITE_API_BASE_URL to your backend URL
npm run dev                  # starts the Vite dev server on http://localhost:5173
```

### Build for production

```bash
npm run build      # output in ./dist
npm run preview    # serve the production build locally
```

`VITE_API_BASE_URL` is baked into the bundle at build time, so set it in the build environment, for example `VITE_API_BASE_URL=https://api.example.com npm run build`.

`dist/` is a static site, so any static host (Nginx, S3/CloudFront, Netlify, Vercel, and so on) can serve it. Configure the host to fall back to `index.html` so client-side routes work.

## Configuration

### Environment variables

The backend URL is never hard-coded. It's read from an environment variable:

| Variable            | Required | Description                                                   |
|---------------------|----------|---------------------------------------------------------------|
| `VITE_API_BASE_URL` | Yes      | Base URL of the backend API, without a trailing slash         |

Copy [`.env.example`](.env.example) to `.env.local` and set the value. `.env.local` is ignored by git. [`src/Utils/helper.ts`](src/Utils/helper.ts) (`getApiBaseURL()`) reads the variable in the app, and [`vite.config.ts`](vite.config.ts) reads it for the dev-server proxy.

> `VITE_*` variables end up in the browser bundle and anyone can read them. Never put secrets in them.

### Runtime config

[`public/config.json`](public/config.json) is fetched at startup. It holds non-secret app constants:

| Key            | Purpose                                                   |
|----------------|-----------------------------------------------------------|
| `app_locale`   | Locale for date pickers (for example `en-US`)             |
| `player_limit` | Default maximum roster size                               |
| `order_type`   | Order type codes (`pvc`, `pvp`, `outright`)               |
| `market_type`  | Market type codes (`cash`, `player`)                      |
| `order_status` | Order lifecycle states                                    |
| `bo_status`    | Borrow/trade offer states                                 |
| `app_colors`   | Row highlight colors (on market, my team, winning bid)    |

Because this file is served as a static asset, you can change it after a build without rebuilding.

## Project structure

```
├── public/
│   ├── config.json            # runtime app constants
│   └── favicon.svg
├── src/
│   ├── main.tsx               # bootstrap: loads config, sets up providers
│   ├── App.tsx                # routes; captures the JWT from the URL hash
│   ├── api/                   # API helpers and TypeScript interfaces
│   ├── Utils/                 # base URL, auth headers, fetch wrappers, storage
│   ├── context/               # league/app config provider and cache
│   ├── hooks/                 # useAuth
│   ├── components/
│   │   ├── Auth/              # RequireAuth route guard
│   │   ├── Dialog/            # Bid, Trade, TradeOffer, BorrowOffer, Repo dialogs
│   │   ├── Layout/            # header, footer, navigation
│   │   ├── Timezone/          # timezone context
│   │   └── Wallet/            # wallet widget
│   ├── config/stateCode.json  # US state list for sign-up
│   └── pages/                 # Home, Roster, PlayerProfile, RepoMarket,
│                              # OutrightMarket, BidList, TradeBlotter, Account, Login
├── .env.example               # template for environment variables
├── index.html
├── vite.config.ts
└── tailwind.config.js
```

### Routes

| Path                 | Screen                                   |
|----------------------|------------------------------------------|
| `/login`             | Sign up / sign in                        |
| `/home`              | Dashboard and player search              |
| `/roster`            | My roster                                |
| `/player/:player_id` | Player profile and stats                 |
| `/repomarket`        | Borrow / Lend market                     |
| `/otrmarket`         | Trade (outright) market                  |
| `/bids/:order_id`    | Bids on an order                         |
| `/tradeb`            | Trade history (blotter)                  |
| `/account`           | Account                                  |

## Backend API

The client expects a backend that offers these endpoints under the base URL. Authenticated calls send `Authorization: Bearer <jwt>` and an `X-Time-Zone` header.

```
GET/POST /auth/check-user          /auth/login            /auth/check
GET      /auth/user/appconfig      /auth/user/home        /auth/user/roster
GET      /auth/user/market         /auth/user/repomarket  /auth/user/otrmarket
GET      /auth/user/tradeb         /auth/user/cbids       /auth/user/orderplayerlist
POST     /auth/user/postbid        /auth/user/postacceptbid
POST     /auth/user/posttrade      /auth/user/postplayertrade
POST     /auth/user/postrepo       /auth/user/orderaction
POST     /auth/user/cancelbid      /auth/user/cancelorder
POST     /auth/user/refreshstat    /auth/user/switchrmarket
GET/POST /api/wallet               /api/wallet/transactions  /api/wallet/add
```

For the request and response shapes, see the `src/pages` and `src/components/Dialog` files that call each endpoint.

## Security notes

- The repository contains **no API keys, secrets, or passwords**. The Yahoo! OAuth credentials and all other secrets belong on the backend.
- The JWT is stored in `localStorage` (`app_jwt`) and is also sent as a `token` query parameter on some requests. If you deploy this, consider moving the token to an HttpOnly cookie, sending it only in the `Authorization` header, and removing the `console.log` calls that print API responses.

## Contributing

Contributions are welcome.

1. Fork the repository and create a feature branch: `git checkout -b feature/my-change`
2. Make your changes. Keep them focused, and follow the existing code style.
3. Run `npm run build` and check that it succeeds.
4. Open a pull request that describes the change.

To report a bug or request a feature, open an issue.

## License

Released under the [MIT License](LICENSE).

"Yahoo!" is a trademark of its owner. This project is not affiliated with or endorsed by Yahoo.
