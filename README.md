# Book Management POS System

Desktop bookstore POS and inventory app built with **Electron** and **TypeScript**. All data is stored locally in a JSON file on your computer — **no database** is required.

## Features

- **Authentication & RBAC** — Login with role-based menus (Administrator, Cashier, Manager, Inventory)
- **Role dashboards** — KPIs tailored to each role
- **Books** — CRUD, search, categories, ISBN, publisher
- **Inventory** — Real-time stock, low-stock alerts, restock
- **POS / Billing** — Cart, discounts, tax, invoices, print receipts
- **Customers** — CRUD, purchase history, loyalty points
- **Suppliers** — Supplier records and purchase orders
- **Sales** — Transaction history, refunds (restores stock)
- **Reports** — Sales, inventory, profit estimate, best sellers
- **Users & Settings** — Employee accounts, tax rate, backup/restore
- **Configurable page access** — Administrators use ON/OFF toggles in Settings to control which roles can open each page

## Demo accounts

| Username   | Password      | Role          |
|-----------|---------------|---------------|
| admin     | admin123      | Administrator |
| cashier   | cashier123    | Cashier       |
| manager   | manager123    | Manager       |
| inventory | inventory123  | Inventory     |

## Getting started

```bash
npm install
npm start
```

### Electron install error on Windows?

If you see `Electron failed to install correctly`, close any running Electron apps, then:

```bash
npm run electron:install
```

If extraction still fails, pause antivirus briefly for the project folder (Windows often locks `.dll` files during extract), then run the command again.

Data file location: shown under **Settings** (Electron `userData` folder, `book-pos-data.json`).

## Scripts

- `npm start` — Build and launch the app
- `npm run build` — Compile TypeScript and copy assets
- `npm run pack` — Build unpackaged app in `release/`

## Tech stack

- Electron 33
- TypeScript 5
- Local JSON persistence via main-process file I/O (IPC)
- Session stored in `sessionStorage` (login only)

## MongoDB backend API

A REST API with MongoDB lives in the `server/` folder. It mirrors the same data models as the desktop app.

### Setup

1. Install and start [MongoDB](https://www.mongodb.com/try/download/community) locally (default: `mongodb://127.0.0.1:27017`).
2. Configure the API:

```bash
cd server
copy .env.example .env
npm install
npm run dev
```

From the project root you can also run `npm run server:install` and `npm run server:dev`.

The API listens on **http://localhost:3001** by default. On first start it seeds demo users if the database is empty.

### Demo accounts (API)

Same as the desktop app: `admin` / `admin123`, `cashier` / `cashier123`, etc.

### Main endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/auth/login` | Login → `{ token, user }` |
| GET | `/api/data` | Full `AppData` snapshot (Bearer token) |
| PUT | `/api/data` | Replace all data (admin only) |
| GET/POST/PUT/DELETE | `/api/books`, `/api/users`, … | Per-entity CRUD |
| POST | `/api/sales` | Create sale (deducts stock) |
| POST | `/api/sales/:id/refund` | Refund and restore stock |
| GET/PATCH | `/api/settings` | Store settings |

Send `Authorization: Bearer <token>` on protected routes.

### Connect the Electron app

The desktop app still uses local JSON by default. To use MongoDB, point `data-service.ts` (or IPC handlers) at `http://localhost:3001/api` instead of `window.bookPos.getData()` / `setData()`.
