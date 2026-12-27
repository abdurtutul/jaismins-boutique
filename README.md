<div align="center">

<img src="branding/logo-emblem.webp" alt="Jaismin's Boutique" width="120">

# Jaismin's Boutique

**A complete online shop with an admin panel for a small Bangladeshi business selling handmade dresses, ornaments and homemade food.**

Bangla & English · bKash & Cash on Delivery · Courier and fake-order tools · runs on one PC, online through Cloudflare

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![No frontend framework](https://img.shields.io/badge/frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)

**[Live shop →](https://www.jaismins-boutique.workers.dev)**

</div>

<p align="center">
  <img src="docs/screenshots/home-desktop.png" alt="Shop home page" width="74%">
  &nbsp;
  <img src="docs/screenshots/home-mobile.png" alt="Shop on a phone" width="21%">
</p>

---

## Contents
- [Why this exists](#why-this-exists)
- [Features](#features)
- [Screenshots](#screenshots)
- [Quick start](#quick-start)
- [Going online](#going-online)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [API overview](#api-overview)
- [Security](#security)
- [Data and backups](#data-and-backups)
- [Roadmap](#roadmap)

## Why this exists
Most small Bangladeshi sellers run on Facebook pages and Messenger. This project gives one seller a real store that fits how selling works in Bangladesh:
- **Cash on Delivery comes first,** and so do the problems that come with it: fake orders and returned parcels.
- **bKash is manual.** The customer sends money and types the TrxID, and the seller checks it.
- **Couriers** such as Steadfast, Pathao and RedX are used through a CSV upload.
- **Everything works in Bangla and English.**

There is no monthly platform fee and no build step. It runs on the seller's own PC.

## Features

### 🛍️ Storefront
- **Home page.** Hero with an uploaded video, a YouTube video, a photo with a slow zoom, or an animated brand-colour background. Floating product cards, ad slider, promo banners, testimonials, and sections that fade in on scroll.
- **Catalogue.** Categories, search, filters (on sale, in stock), and sorting (newest, price, popularity, rating).
- **Product page.** Photo gallery, size/option picker, stock state, reviews from customers who received the product, wishlist, and share.
- **Cart and checkout.** Free-delivery progress bar, coupons, delivery areas (inside or outside Dhaka), and bKash TrxID or COD.
- **Customer accounts.** Phone number and password, order history, one-click re-order, and a saved address.
- **Order tracking.** Progress steps, courier name, and tracking number.
- **Other.** Wishlist, recently viewed, WhatsApp chat button, Bangla/English toggle, and a mobile bottom navigation bar.
- **Brand system.** One brand colour turns into a full palette. The logo and name are animated, and animation respects `prefers-reduced-motion`.

### 🧑‍💼 Admin panel
- **Dashboard.** Payments to verify, orders to process, cash to collect, a 7-day sales chart, and a sound alert for new orders.
- **Orders.** Status tabs, date filters, bulk updates, history log, printable invoice, courier and tracking number, and returns that restock items.
- **Stopping fake orders.** Per-phone success rate, a duplicate-order flag, a phone blocklist, and a limit of 8 orders per hour per visitor.
- **Products.** Sizes, SKU, gallery of up to 8 photos, quick stock edits, and a featured flag.
- **Categories, coupons** (percent or fixed, minimum order, usage limit, expiry date) and **review moderation**.
- **Ads manager.** Slider, banner and popup ads with schedule dates and view/click/CTR stats.
- **Reports.** Sales over time, delivery success rate, best sellers, payment methods, areas, coupons, and CSV export (full, or courier bulk-upload format).
- **Branding.** Logo, hero photo, hero video or YouTube link, brand colour, home page text, and announcement bar.
- **Customers.** Order history, password reset, block a number, and WhatsApp.

## Screenshots

| Admin sign-in | Dashboard |
|---|---|
| ![Admin sign-in](docs/screenshots/admin-login.png) | ![Dashboard](docs/screenshots/admin-dashboard.png) |
| **Reports** | **Branding** |
| ![Reports](docs/screenshots/admin-reports.png) | ![Branding](docs/screenshots/admin-branding.png) |
| **Products** | **Shop** |
| ![Products](docs/screenshots/admin-products.png) | ![Shop](docs/screenshots/shop-desktop.png) |

## Quick start
You need **Node.js 22.13 or newer**. The database uses Node's built-in `node:sqlite`, so there is nothing to compile.

```bash
git clone https://github.com/abdurtutul/jaismins-boutique.git
cd jaismins-boutique
npm install
npm run dev        # restarts when server.js or db.js changes
# or: npm start
```

| Page | Address |
|---|---|
| Shop | http://localhost:3000 |
| Admin panel | http://localhost:3000/admin |

On the first visit to `/admin`, you create the admin account. This only works from the computer running the shop, so nobody can do it from the internet. The database starts with 6 sample products.

> **Windows tip:** if `yarn dev` or `npm run dev` is blocked by PowerShell's execution policy, run `yarn.cmd dev` / `npm.cmd run dev`, or allow local scripts with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Going online
The shop runs on the owner's PC. To put it online, you need:
- **Cloudflare Tunnel** to reach the PC. It is free and needs no router changes.
- A **Cloudflare Worker** to give the shop a fixed address.

```text
start-shop.bat  →  go-online.ps1
  1. starts the shop (node server.js)
  2. opens a free Cloudflare quick tunnel to localhost:3000
  3. uploads the website files to the Worker (wrangler deploy)
  4. stores the tunnel address in Workers KV
  5. every 30 s checks the tunnel; if it drops, opens a new one and updates KV
```

**One-time setup:**
1. Install the tools: `winget install Cloudflare.cloudflared` and `npm i -g wrangler`.
2. Run `wrangler login`.
3. Create the KV namespace: `cd cloudflare && wrangler kv namespace create SHOP`. Put its id in `cloudflare/wrangler.toml`.
4. Copy the key from `~/mother-shop-data/proxy.key` into the Worker: `wrangler secret put SHOP_PROXY_KEY`. The key file is created the first time `go-online.ps1` runs.
5. Double-click `start-shop.bat`.

**When the PC is off, the shop still shows.** Every 2 minutes, `cloudflare/sync-snapshot.mjs` copies the public data to Workers KV: settings, categories, products, ads, reviews and photos. It only copies what changed. While the PC is off, the Worker answers from that copy:
- Visitors can browse, search and open products.
- A banner says that ordering is paused and gives the WhatsApp number.
- Placing orders, accounts and the admin panel work again as soon as the PC is back.

## Architecture

```mermaid
flowchart LR
  V[Visitor's browser] -->|HTML, CSS, JS| W[Cloudflare Worker<br/>static assets]
  V -->|/api/*  /uploads/*| W
  W -->|current tunnel URL| KV[(Workers KV)]
  W -->|+ secret key + real visitor IP| T[cloudflared<br/>quick tunnel]
  T --> S[Express 5 server<br/>on the shop PC]
  S --> DB[(SQLite<br/>shop.db)]
  S --> U[/uploads/<br/>photos/]
  G[go-online.ps1] -. starts & watches .-> T
  G -. writes tunnel URL .-> KV
```

- **No frontend framework.** The storefront and the admin panel are hash-routed single-page apps in plain JavaScript, with one CSS file each.
- **One brand colour.** `brand.js` turns it into accent, dark, soft and tint shades, and works out a readable text colour to put on top.
- **Database migrations run on start.** `db.js` adds new tables and columns to an existing database without losing data.

## Project structure
```text
├── server.js            Express API, uploads, sessions; serves public/
├── db.js                SQLite schema + migrations, settings, password hashing, daily backups
├── public/
│   ├── index.html       storefront shell
│   ├── shop.js          storefront app (routing, cart, checkout, EN/BN text)
│   ├── shop.css
│   ├── brand.js         brand colour → full palette, favicon
│   └── admin/           admin panel (index.html, admin.js, admin.css, brand-logo.webp)
├── cloudflare/
│   ├── worker.js        serves the site, forwards /api + /uploads to the shop PC
│   └── wrangler.toml
├── go-online.ps1        starts server + tunnel and keeps the Worker pointed at the PC
├── start-shop.bat       double-click launcher
├── branding/            logo files (full logo, emblem, SVG)
└── docs/
    ├── USER-GUIDE.md    how to run the shop day to day (for the shop owner)
    └── screenshots/
```

## Configuration
| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address. Keep it local; the tunnel reaches it. |
| `SHOP_DATA_DIR` | `~/mother-shop-data` | Where `shop.db` lives. It is kept outside OneDrive or Dropbox on purpose, because sync tools can corrupt a database that is in use. |
| `SHOP_PROXY_KEY` | *(set by go-online.ps1)* | Shared secret. Lets the server trust the visitor IP that the Worker sends. |

Shop settings (name, bKash number, delivery charges, colours…) are edited in the admin panel, not in files.

## API overview
**Public** (`/api`)

| Group | Routes |
|---|---|
| Catalogue | `GET /settings` · `GET /categories` · `GET /products` · `GET /products/:id` |
| Orders | `POST /orders` · `GET /orders/track` · `POST /coupons/check` |
| Accounts | `POST /account/register` · `POST /account/login` · `GET /account/me` · `GET /account/orders` · `PUT /account/profile` · `POST /account/password` |
| Reviews & ads | `POST /products/:id/reviews` · `GET /reviews/top` · `GET /ads` · `POST /ads/seen` · `POST /ads/:id/click` |

**Admin** (`/api/admin`, needs an admin session): `stats`, `reports`, `orders` (list, detail, `PATCH`, bulk, `orders.csv`), `products` (+ images, stock), `categories`, `coupons`, `ads`, `reviews`, `customers`, `blocked`, `settings`, `branding/:kind`, `backup`.

## Security
- **Passwords** are hashed with **scrypt**, using a salt for each password.
- **Sessions** are random tokens stored as SHA-256 hashes, in `HttpOnly` + `SameSite` cookies. Cookies are `Secure` over HTTPS.
- **Brute force.** 5 wrong logins lock that IP for 15 minutes. The owner is never locked out on the shop PC itself.
- **Fake orders.** Each visitor IP can place at most 8 orders per hour, and blocked phone numbers cannot order.
- **Uploads.** Images and videos are checked for type and size, renamed to random names, and old files are deleted when replaced.
- **Links.** Ad links must be `https://` or an internal `#/` route, so `javascript:` is rejected. YouTube links are reduced to the 11-character video ID before saving.
- **Visitor IP.** The Worker's `X-Shop-Client-IP` header is trusted only with the secret key. That stops anyone getting around the limits by faking their IP.
- **First admin account** can only be created from `localhost`.
- **Response headers:** `X-Content-Type-Options`, `X-Frame-Options: DENY`, and `Referrer-Policy`.

## Data and backups
- **Database:** `SHOP_DATA_DIR/shop.db` (SQLite in WAL mode).
- **Automatic backups:** once a day into `backups/`. The newest 30 are kept. The admin panel can also download a backup.
- **Photos:** `uploads/`.
- `backups/`, `uploads/` and `*.db` are **git-ignored**, because they hold customer names, phone numbers and addresses.

## Roadmap
- [ ] Size guide pop-up and a "model is 5'4" wearing M" note on product pages
- [ ] Fabric, care and making-time tabs on product pages
- [ ] Custom measurements at checkout for made-to-order dresses
- [ ] "Tell me when it's back" sign-up for sold-out items
- [ ] Return/exchange policy, FAQ and "Our story" pages
- [ ] Product previews when a product is shared on Facebook or WhatsApp (server-side meta tags) + Facebook Pixel
- [ ] Sub-categories (Clothes → Three-piece / Kurti / Saree…)
- [ ] Manual Nagad and Rocket payments
- [ ] Delivery only inside Dhaka for food items
- [ ] Fully cloud-hosted option (Workers + D1 + KV) so the shop runs with the PC off

---

<div align="center">
Made in Bangladesh 🇧🇩 for <b>Jaismin's Boutique</b>, handmade dresses & ornaments.<br>
Owner's guide (Bangla-friendly, step by step): <a href="docs/USER-GUIDE.md">docs/USER-GUIDE.md</a>
</div>
