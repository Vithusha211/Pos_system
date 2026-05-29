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

## Later: database

When you are ready to add a database, replace the `LocalDataStore` in `src/main/storage.ts` with your DB layer; the renderer already uses `getData` / `setData` IPC APIs.
