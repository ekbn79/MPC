# Malawi Postal Services Digital Hub: clickable prototype

A front-end prototype of the digital hub described in the Malawi Postal Services Digital Hub Plan (v3). It runs entirely in the browser with mock data; nothing connects to a real ID, payment or parcel system.

## What you can click through

- **Postal Wallet**: open a wallet with a (mock) NRB ID check, add money, send, pay bills, cash out, and open partner products (savings, insurance, bonds, unit trusts, micro-pensions).
- **District marketplaces**: one shop per district for all 28 districts, cart and checkout, escrow, and the 8-step order-to-cash workflow.
- **Parcels**: track and trace, price quotes by zone and weight, label creation.
- **Gov Services**: assisted applications (ID, passport, licences, business registration, certificates, council fees, exams, social cash) paid from the wallet, with document delivery by post.
- **MPC Connect**: community broadband hubs on ESCOM / OFC fibre, village networks, Wi-Fi vouchers and learning-room bookings.
- **Admin dashboard**: KPIs, revenue by business unit, wallet growth, escrow queue, the district scorecard against 2031 targets, and partner integration status.

Demo state is saved in the browser (localStorage). Use "Reset all demo data" on the Admin page to start again.

## Run locally

Open `index.html` in a browser, or serve the folder: `python3 -m http.server 8000`.

## Deploy

Static files only (HTML, CSS, JS). GitHub Pages serves the `main` branch root.

## MPS Wallet mobile app

`app/` is the mobile app (dark, crypto-wallet style). It is a digital postal address that replaces a P.O. Box: a name@surname.mw email, an address code and a mailbox with registered digital mail. It holds no money; payments come from linked Airtel Money, TNM Mpamba or bank wallets. It also has district marketplace with escrow, events and tickets, utility bills (ESCOM tokens, water boards, airtime, TV) and every national public service. It is installable as a web app from the live site at `/app/`.

## Android APK

`android/` is a small WebView wrapper. The `Build Android APK` GitHub Actions workflow bundles `app/`, `data.js` and `services.js` into the APK and publishes a debug-signed `MPS-Wallet-prototype.apk` on the `apk-latest` release after every push. A Play Store release would need a proper signing key and store listing.

## E-commerce portal additions (MPC E-Commerce Platform ToR, DFIC project)

Added on top of the existing prototype (`ecommerce.js`, `web-ecom.js`): choice of payment gateways (Postal Wallet, Airtel Money, TNM Mpamba, Visa/Mastercard, Natswitch bank transfer, cash on collection); an order tracking dashboard linked to delivery (`#/track`); a seller portal (`#/seller`) with export-ready (AfCFTA) listings; MANEPS public tenders and bids (`#/tenders`); a USSD *221# simulator (`#/ussd`); WhatsApp and Facebook sharing; a help chatbot that escalates to a help desk with the ToR response times (1 h / 4 h / 8 h); an audit trail with CSV, JSON and print exports; and a security and roles summary on the Admin page. The detailed FR-001 to FR-350 catalogue (Annex 1) was not in the bidding document.

## Forex and predictive demand (`insights.js`, `web-insights.js`)

A forex widget with buy/sell/mid MWK rates and a converter (web home, wallet and Insights pages; app home and converter sheet). Rates are indicative samples; production would read the Reserve Bank of Malawi or partner-bank feed. Predictive analysis fits a trend to 12 weeks of (mock) sales per product and service, forecasts the next 4 weeks, and flags items selling high or low with a suggested action: `#/insights` (with CSV export), summaries on Home and Admin, "What buyers want next" in the seller portal, a trending strip on district shops, and "Selling high" chips and demand badges in the app shop.

## MACRA DPCRIS readiness (added 11 Dec 2026)

Additions that cover the functions in MACRA's Digital Postal and Courier Regulatory Information System call (MACRA/ICT4D/DPCRIS/2026/12/01). Shared logic is in `dpcris.js`; web screens in `web-dpcris.js`; app screens are appended to `app/app.js`. All operators other than MPC are fictional samples.

- **Agent capture** (`#/agent`, app Home → Agent mode): offline-first registration and lifecycle events (registered, dispatched, in transit, arrived, collected), device outbox, sync with retries and idempotent event IDs, barcode and QR labels, camera barcode reading where supported.
- **Command centre** (`#/regulator`): role switch with MFA, operator isolation (operators see only their own parcels; MACRA sees all), sector KPIs, explainable AI alerts with automatic trace, escalation and logged human override, effective-dated tariffs and compliance checks, mock MACRA licensing connector, service standards by route and service, Section 168 regulator feed (API v1 sample, OpenAPI stub, MPDS CSV/JSON export, validated CSV import), complaints with evidence fingerprints and satisfaction, security baseline, retention job and a SHA-256 hash-chained audit log with a tamper test.
- **Track** (`#/track/<id>`): any operator's parcel, identity check (wallet address or one-time code) before personal data, rate limiting, consent per channel (SMS, WhatsApp, email), complaints with evidence uploads and delivery ratings.
- **Chatbot**: answers tracking questions only after an ID check, in English and Chichewa (Chichewa wording to be reviewed by a native speaker).
- **App** (Home → My parcels): parcels to or from the wallet address from every courier, notices, consent, complaints and ratings. iOS build planned.

## DPCRIS prototype (stand-alone, added 11 Dec 2026)

`dpcris/` is a stand-alone demo of the Digital Postal and Courier Regulatory Information System prepared by Malawi Postal Services in response to MACRA call MACRA/ICT4D/DPCRIS/2026/12/01. Live at `/MPC/dpcris/`. It is organised by the call's five layers (field capture, core engine, API bridge, consumer, command centre) plus security, with an overview mapped to the judging criteria and a demo guide mapping the 13 functions to screens. It reuses the shared `dpcris.js` and `web-dpcris.js` through a small host (`dpcris/shim.js`, `dpcris/portal.js`).
