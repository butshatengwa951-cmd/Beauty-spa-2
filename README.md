# SŌMA Beauty Spa

An editorial-style beauty spa website built with Vue 3, TypeScript and Vite. The public website is a **Render Static Site**; the optional booking/payment API is a small serverless Cloudflare Worker rather than a long-running backend server.

## Run the frontend locally

```bash
npm install
npm run dev
```

## Build and checks

```bash
npm run build
npm run check:worker
npm run preview
```

Vite writes the production site to `dist/`.

## Deploy the static website to Render

Create a **Static Site** using this repository:

- Branch: `main`
- Build command: `npm install && npm run build`
- Publish directory: `dist`

Set `VITE_API_BASE_URL` in the Render environment to the Cloudflare Worker origin after the Worker is deployed. Set `VITE_DEPOSIT_PERCENT` to the same percentage configured on the Worker (sample default: `30`). Rebuild the static site after changing either variable.

## Payments and booking confirmation

For automatic booking confirmation, the repository includes:

- `functions/src/index.js`: Cloudflare Worker API for Yoco checkout creation, signed webhook verification, checkout status validation and booking-status reads.
- `functions/migrations/`: Cloudflare D1 booking tables and webhook event de-duplication.
- `functions/scripts/register-yoco-webhook.mjs`: one-time Yoco webhook registration helper.
- `functions/README.md`: deployment, secrets and Yoco setup instructions.

The customer may pay a deposit or the full amount. The API calculates the payable amount from its own catalogue, holds overlapping appointment times during checkout and only confirms an appointment after it verifies the signed Yoco webhook and retrieves the completed checkout from Yoco.

The website stays static on Render. Cloudflare Worker + D1 provide only the trusted server-side piece that payment verification and booking storage require.

## Before accepting real bookings

The SŌMA identity, sample prices, package details, durations, opening hours (09:00–18:00), 30% deposit, sample testimonials and imagery are placeholders. Confirm the business's real identity, prices, availability, policies, contact details and actual client reviews before launch.

The email confirmation integration is optional and requires a verified sender domain and Resend API key. Without that configuration, the payment webhook still marks the booking as confirmed in D1 and the browser can display the verified booking status, but email notifications will not be sent.

Publish an appropriate privacy notice and booking/cancellation policy before collecting real customer information.


## Appearance

The site includes a dreamlike light theme and a matching dark theme. Visitors can switch using the navigation control; the choice is saved in local storage. On first visit, the site follows the operating system colour preference.
