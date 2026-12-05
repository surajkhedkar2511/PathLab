# PathoCare Diagnostics

A full-stack pathology laboratory application with a responsive React/Vite website, an Express API, MongoDB persistence, patient accounts, role-protected administration, appointment booking and private PDF report delivery.

## Requirements

- Node.js 20 or later
- npm 10 or later
- MongoDB 6 or later (local service or a MongoDB Atlas connection string)

Vite uses Rollup’s supported WebAssembly Node build in place of its optional native binary, so production builds also work in Windows environments that block native Node extensions.

## Run locally

1. Copy `.env.example` to `.env` in the project root and set a unique `JWT_SECRET` (at least 32 characters), a MongoDB URI, and a private administrator email/password.
2. Install dependencies from the project root:

   ```sh
   npm install
   ```

3. Ensure MongoDB is running, then add the administrator account and starter test catalogue:

   ```sh
   npm run seed
   ```

4. Start the API and web app:

   ```sh
   npm run dev
   ```

5. Open `http://localhost:5173`. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` to access `/admin`. Patients can create an account from the sign-in page.

The API listens on port `5000` by default. Vite proxies `/api` requests to it. Do not use the example administrator credentials in a public deployment.

### Optional configuration

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Set to `production` for secure, HTTPS-only authentication cookies. |
| `PORT` | API listening port. |
| `CLIENT_URL` | Exact frontend origin allowed by the API CORS policy. |
| `TRUST_PROXY` | Set to `true` only when the API is behind exactly one trusted reverse proxy/load balancer. |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET` | Private signing secret; use a random value of at least 32 characters. |
| `JWT_EXPIRES_IN` | JWT lifetime (default `1d`). |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Account created/verified by the seed command. |
| `UPLOAD_MAX_MB` | Maximum PDF upload size in MB (default 10). |
| `WHATSAPP_NUMBER` | Default WhatsApp destination in international digits. It can also be updated in administrator website settings. |
| `EMAIL_API_URL`, `EMAIL_API_KEY`, `EMAIL_FROM` | Optional JSON email-provider endpoint and credentials for appointment confirmation messages. Leave unset to disable email. |

## Useful commands

- `npm run dev` — start the API and Vite development server.
- `npm run build` — create the production frontend bundle in `client/dist`.
- `npm start` — start the API in production mode.
- `npm run seed` — idempotently add the administrator and starter tests.

## Included workflows

- Patient registration, login, profile editing and logout. Passwords are bcrypt-hashed; the signed JWT is sent in an HTTP-only, same-site cookie.
- Public test catalogue with search, descriptions, preparation guidance, sample type, turnaround, price and booking links.
- Appointment booking with server-side validation, generated booking reference, patient-only booking history and administrative status updates.
- Patient report listing and authorized PDF downloads. Uploads are stored in `server/uploads`, which is not served statically. Each download verifies the signed-in patient owns a ready report.
- Administrator dashboard and management for appointments, tests/prices, patient account activation, report status/uploads and contact enquiries.
- Contact form messages persisted in MongoDB and visible to administrators.
- Appointment statistics, a six-month activity chart and a listed-price estimate for confirmed/completed bookings (not payment reconciliation).
- Administrator settings for public contact details, location, opening hours, WhatsApp and administrator profile.

## Deployment

1. Provision MongoDB and a persistent, access-controlled disk/volume for `server/uploads` (report files are not included in the frontend bundle and should not be placed in a public static directory).
2. Configure all server environment variables in the hosting provider. Use a long random JWT secret, a strong administrator password, `NODE_ENV=production`, the production frontend origin in `CLIENT_URL`, and a production MongoDB URI.
3. Configure `VITE_WHATSAPP_NUMBER` in the frontend build environment if you want to use your laboratory’s WhatsApp number.
4. Build the client with `npm run build` and serve `client/dist` using a static host. Deploy the Express server as a separate Node.js service. Configure the reverse proxy to expose the API under `/api` and ensure HTTPS is used. Because authentication uses HTTP-only same-site cookies, host the client and API on the same site (for example `www.example.in` and `api.example.in`); set `CLIENT_URL` to the exact client origin.
5. Run `npm run seed` once against the production database to create the administrator and initial catalogue. Rotate the administrator password through your deployment secret management process.
6. Configure regular database and private report-storage backups, monitoring and retention policies before accepting real patient data.

The included Google Maps embed and contact details are demonstration configuration and should be replaced with the laboratory’s verified address and contact information before launch. The example email uses the reserved `.example` domain. SMS delivery is not configured; contact enquiries are stored for administrator follow-up. Appointment email notifications use the documented provider adapter and remain disabled unless all three email variables are configured. Configure only an email provider authorized for patient data. No accreditation or regulatory-compliance claims are made by this project.

## API reference

See [server/API.md](server/API.md) for the routes, authorization requirements and request details.
