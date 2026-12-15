# 🍯 Miel: a sweet little order book

Track the honey you sell to colleagues: who ordered what, what still has to be
handed out, who still has to pay, and how many jars are left on the shelf.

## Run it

```sh
npm install
npm run build
npm start            # → http://localhost:3000
```

`localhost`, `127.0.0.1` and `[::1]` all work. To use another port, build and
start with it: `PORT=4000 npm run build && PORT=4000 npm start`. If you open
the app under another address (a LAN IP from your phone, a reverse proxy…), set `ORIGIN`
to that exact address, e.g. `ORIGIN=http://miel.local:3000 npm start`;
otherwise SvelteKit rejects form submissions as cross-site.

While hacking on it: `npm run dev` (→ http://localhost:5173).

## Data

Everything lives in one SQLite file: `data/miel.db` (override with `MIEL_DB=/path/to/file.db`).
To back it up while the app runs: `sqlite3 data/miel.db ".backup data/backup.db"`
(a plain copy misses recent changes, which sit in `miel.db-wal` until the app stops).

Building loads the server code, which opens the database. Build with
`MIEL_DB=/tmp/build.db npm run build` so that never touches your real file.
After rebuilding `build/`, restart `npm start` right away: a running server
mixes old and new files and answers with 500 errors. `MIEL_BUILD_DIR=/tmp/x`
builds somewhere else instead.

## Deployment (VPS)

Runs at https://miel.portfolio-online.ovh, **reachable only from the Headscale VPN**:
Headscale's DNS (`extra_records` in `/opt/stacks/headscale/config/config.yaml`)
points the name at the VPS's VPN address, and Traefik's `vpn-only` middleware
refuses everyone else. There is no public DNS record, on purpose.

- Stack: `/opt/stacks/miel` (shows up in Dockge): `compose.yaml` (copy of
  `deploy/compose.yaml`), `app/` (source, built by Docker), `data/miel.db`.
- Redeploy after a change: `deploy/deploy.sh`. It sends the source, rebuilds and
  restarts the container; `data/` on the VPS is never touched.
- Backup on the VPS: `sqlite3 /opt/stacks/miel/data/miel.db ".backup /somewhere/miel.db"`.

## How it works

- **Orders**: one colleague, one or more honeys, an optional note. Delivery
  and payment are tracked separately: an order can be paid before it's
  delivered, or the other way round. When marking it paid you pick the
  method (Cash, Lydia / Wero, Transfer). Every toggle can be undone.
- **Stock** (Stock page) is counted in two places: at home and at the office.
  Every movement is a dated entry in the history; the counts are sums over it:
  - *Got from the producer* (to home, or straight to the office), *Brought to
    the office*, *Took back home*.
  - *Count my jars*: type what you really have; the differences are saved as
    one "Counted" entry. Use it to start, and whenever a number goes below zero.
  - *Delivering* an order takes its jars from the office, then from home if
    the office runs out. Undoing the delivery puts them back. Editing a
    delivered order redoes its delivery.
  - Any entry except a delivery can be deleted from the history.
- **Promised** jars are those in orders not delivered yet. **Free to sell** =
  jars at home + at the office − promised. Below zero, the honey shows as
  "short": those are the jars to ask the producer for. You *can* still order
  more than you have.
- The Stock page also lists **what to bring to the office** (promised jars not
  there yet) and **what to ask the producer**; their buttons fill in the move
  form for you.
- **Prices** are frozen on each order: changing a price on the shelf only
  affects new orders (and new lines added to existing orders).
- **Clients** are created on the fly from the order form (names are matched
  case-insensitively). Each one has a page with what they owe and what's
  still to deliver.
- **Honey shelf**: add honeys, edit name / size / price, archive. Only archived
  honeys that were never ordered nor stocked can be deleted.

Built with SvelteKit 3 + Svelte 5, `better-sqlite3`, Fraunces & Nunito fonts (bundled, no external requests).
