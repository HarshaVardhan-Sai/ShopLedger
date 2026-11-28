# ShopLedger

## Stack
- Node.js CommonJS application using Express 4 and body-parser.
- Browser UI is static HTML, JavaScript, and CSS served from `public/`.
- Application records are stored in `data/db.json` through `lib/store.js`.

## Module map
- `routes/customers.js` — lists customer/settlement data and records Khata settlements.
- `routes/orders.js` — lists, reads, places, and cancels orders.
- `routes/products.js` — lists products and active coupons.
- `routes/reports.js` — dashboard and GST reconciliation, pricing preview, and admin export routes.
- `lib/coupons.js` — normalizes, validates, lists, and calculates coupons from config.
- `lib/dates.js` — supplies today's date, normalized date keys, and fiscal-year calculation.
- `lib/inventory.js` — finds products and checks, reserves, releases, and summarizes inventory.
- `lib/invoice.js` — computes invoice figures and renders printable invoice HTML.
- `lib/ledger.js` — lists customers and updates Khata charges, reversals, and settlements.
- `lib/orders.js` — adds, finds, cancels, and filters order records.
- `lib/pricing.js` — computes checkout subtotal, coupon discount, and GST totals per line.
- `lib/reports.js` — computes dashboard summary and invoice-versus-order reconciliation.
- `lib/store.js` — reads/writes the JSON database and appends audit entries.
- `lib/tax.js` — resolves item GST rates and splits tax into CGST and SGST.

## Commands
- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test` (the package `test` script is currently a placeholder).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed.
Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
