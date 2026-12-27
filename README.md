<div align="center">

<img src="branding/logo-emblem.webp" alt="Jaismin's Boutique" width="120">

# Jaismin's Boutique

**A complete online shop with an admin panel for a small Bangladeshi business selling handmade dresses, ornaments and homemade food.**

Bangla & English · bKash & Cash on Delivery · Courier and fake-order tools · runs entirely on Cloudflare's free plan, no server or PC needed

![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![Cloudflare D1](https://img.shields.io/badge/database-D1%20(SQLite)-003B57?logo=sqlite&logoColor=white)
![Workers KV](https://img.shields.io/badge/files-Workers%20KV-F38020?logo=cloudflare&logoColor=white)
![No frontend framework](https://img.shields.io/badge/frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)
![Cost](https://img.shields.io/badge/hosting-%E0%A7%B30%20%2F%20month-2f6a6b)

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
- [Architecture](#architecture)
- [Quick start](#quick-start)
- [Deploy your own](#deploy-your-own)
- [Project structure](#project-structure)
- [Commands](#commands)
- [API overview](#api-overview)
- [Security](#security)
- [Data and backups](#data-and-backups)
- [Free-plan limits](#free-plan-limits)
- [Roadmap](#roadmap)

## Why this exists
Most small Bangladeshi sellers run on Facebook pages and Messenger. This project gives one seller a real store that fits how selling works in Bangladesh:
- **Cash on Delivery comes first,** and so do the problems that come with it: fake orders and returned parcels.
- **bKash is manual.** The customer sends money and types the TrxID, and the seller checks it.
- **Couriers** such as Steadfast, Pathao and RedX are used through a CSV upload.
- **Everything works in Bangla and English.**

It costs nothing to run. The whole shop lives on Cloudflare's free plan: the website, the database, the photos and the daily backups. It is online 24/7, even when the owner's computer is off.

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

## Architecture

```mermaid
flowchart LR
  V[Visitor's browser] -->|HTML, CSS, JS| A[Workers Static Assets<br/>public/]
  V -->|/api/*| W[Worker<br/>src/index.js]
  V -->|/uploads/*| W
  W --> D[(Cloudflare D1<br/>orders, products,<br/>customers, settings)]
  W --> K[(Workers KV<br/>photos & videos,<br/>daily backups)]
  C[Cron, 00:00 BD time] -.-> W
```

- **One Worker does everything.** Static files are served by Cloudflare directly. `/api/*` and `/uploads/*` run `src/index.js`: a small router plus the shop logic, with no framework.
- **D1 is SQLite.** The schema lives in `migrations/`. Writes that belong together go into one atomic `batch`: an order, its items, the stock change and its history entry. `CHECK (stock >= 0)` makes the database itself refuse to sell the last piece twice.
- **Bangladesh time.** Timestamps are stored in UTC+6 (`datetime('now','+6 hours')`), so "today" in reports means today in Dhaka.
- **No frontend framework.** The storefront and the admin panel are hash-routed single-page apps in plain JavaScript, with one CSS file each. `brand.js` turns one brand colour into the whole palette.

## Quick start
You need **Node.js 22.13+** and the Cloudflare command line, **wrangler**: `npm i -g wrangler`.

```bash
git clone https://github.com/abdurtutul/jaismins-boutique.git
cd jaismins-boutique
npm run dev                                   # local D1 + KV, http://localhost:8787
npm run create-admin -- you@example.com --local
```

Open http://localhost:8787 for the shop and http://localhost:8787/admin for the admin panel. Locally, wrangler simulates D1 and KV, so nothing touches the live shop.

## Deploy your own
1. `wrangler login`
2. Create the database and the file store, then put their ids in `wrangler.toml`:
   ```bash
   wrangler d1 create jaismins-boutique --location apac
   wrangler kv namespace create SHOP
   ```
3. `npm run deploy`. This creates the tables and uploads the Worker.
4. `npm run create-admin -- <username>`. It asks for a password.
5. Open `https://<name>.<your-subdomain>.workers.dev/admin`, sign in, and set the shop name, bKash number, delivery charges and logo.

Coming from the old PC version? `npm run migrate-from-pc` copies `~/mother-shop-data/shop.db` and the `uploads/` folder into D1 and KV. That version is kept in git as the tag `pc-version`.

## Project structure
```text
├── src/
│   ├── index.js         router + every API route, uploads, daily backup (Cron)
│   ├── lib.js           D1 helpers, input cleaning, cookies, Bangladesh time, KV uploads, settings
│   └── password.js      PBKDF2 password hashing (Web Crypto)
├── migrations/
│   └── 0001_init.sql    D1 schema
├── public/              everything the browser loads (served by Cloudflare)
│   ├── index.html · shop.js · shop.css · brand.js
│   ├── admin/           admin panel (index.html, admin.js, admin.css, brand-logo.webp)
│   └── _headers         security headers for static files
├── scripts/
│   ├── create-admin.mjs     add an admin or reset a password
│   └── migrate-from-pc.mjs  one-time copy from the PC version
├── wrangler.toml        Worker, D1, KV and Cron settings
├── branding/            logo files
└── docs/                owner's guide + screenshots
```

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Run the shop on this computer with a local copy of the database |
| `npm run deploy` | Apply new database migrations, then put the latest code online |
| `npm run create-admin -- <user>` | Add an admin, or set a new password and remove a login lock (add `--local` for the local copy) |
| `npm run backup` | Download the live database as SQL into `backups/` |
| `npm run logs` | Watch live errors and requests |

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
- **Passwords** use PBKDF2-SHA256 with 20,000 rounds and a random salt for each one. That takes about 4 ms, which fits the free plan's 10 ms CPU limit. Old scrypt hashes from the PC version are replaced at the user's next login.
- **Sessions** are random tokens, stored only as SHA-256 hashes, in `HttpOnly` + `SameSite` + `Secure` cookies.
- **Brute force.** 5 wrong logins lock that visitor for 15 minutes. The lock is kept in D1, so every Cloudflare location sees it. `npm run create-admin` removes it.
- **Fake orders.** At most 8 orders per hour per visitor IP, and blocked phone numbers cannot order.
- **Overselling.** Stock and coupon limits are `CHECK` constraints, and each order is one atomic batch.
- **Uploads.** File type and size are checked (images 5 MB, video 24 MB), names are random, and replaced files are deleted.
- **Links.** Ad links must be `https://` or an internal `#/` route, so `javascript:` is rejected. YouTube links are reduced to the 11-character video ID.
- **First admin** is created from the owner's computer (`npm run create-admin`), never through the website.
- **Headers:** `X-Content-Type-Options`, `X-Frame-Options: DENY` and `Referrer-Policy` on every response.

## Data and backups
- **Every night at 00:00 Bangladesh time**, a Cron Trigger saves a JSON copy of all shop data in KV. The newest 7 are kept.
- **Admin → Settings → Download backup** gives the same JSON file at any time.
- **`npm run backup`** downloads the full database as SQL.
- **D1 Time Travel** can roll the database back to any minute in the last 7 days: `wrangler d1 time-travel restore jaismins-boutique --timestamp=<time>`.
- Backups, `uploads/` and `*.db` files are **git-ignored**, because they hold customer names, phone numbers and addresses.

## Free-plan limits
These are comfortable for a small shop:

| | Free per day | A busy day here |
|---|---|---|
| Requests | 100,000 | a few thousand |
| D1 reads / writes | 5 million / 100,000 | about 10 writes per order |
| D1 storage | 5 GB | a few MB |
| KV storage | 1 GB (25 MB per file) | photos and videos |

To fit them, each request uses at most about 15 database queries, related writes go in one batch, and password hashing stays under 10 ms of CPU time.

## Roadmap
- [x] Fully cloud-hosted (Workers + D1 + KV), so the shop runs with the PC off
- [ ] Size guide pop-up and a "model is 5'4" wearing M" note on product pages
- [ ] Fabric, care and making-time tabs on product pages
- [ ] Custom measurements at checkout for made-to-order dresses
- [ ] "Tell me when it's back" sign-up for sold-out items
- [ ] Return/exchange policy, FAQ and "Our story" pages
- [ ] Product previews when shared on Facebook or WhatsApp (server-side meta tags) + Facebook Pixel
- [ ] Sub-categories (Clothes → Three-piece / Kurti / Saree…)
- [ ] Manual Nagad and Rocket payments
- [ ] Delivery only inside Dhaka for food items

---

<div align="center">
Made in Bangladesh 🇧🇩 for <b>Jaismin's Boutique</b>, handmade dresses & ornaments.<br>
Owner's guide (step by step): <a href="docs/USER-GUIDE.md">docs/USER-GUIDE.md</a>
</div>
