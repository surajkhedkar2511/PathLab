# PathoCare API

Base path: `/api`. JSON request and response bodies use UTF-8. Authentication is a signed JWT in an HTTP-only, `SameSite=Strict` cookie (`pathocare_token`). Browser requests must include credentials. `401` means sign in; `403` means the account role is not permitted. Validation failures return `400` with a `message`.

## Public

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | API health check. |
| GET | `/tests` | Active catalogue; optional `?search=...`. |
| GET | `/stats/public` | Aggregate counts only. |
| GET | `/content` | Public laboratory name, hours, address and contact information. |
| POST | `/contact` | Create a contact enquiry (`name`, `email`, `subject`, `message`; optional `phone`). |
| POST | `/auth/register` | Create a patient (`name`, `email`, `phone`, `password`; optional `age`, `gender`). |
| POST | `/auth/login` | Sign in (`email`, `password`). |
| POST | `/auth/logout` | Clear the session cookie. |
| GET | `/auth/me` | Current account and patient profile. |
| PATCH | `/auth/profile` | Patient profile fields (`name`, `phone`, `age`, `gender`, optional `address`). |

## Patient (signed-in patient account)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/appointments` | Book an active test. Requires patient details, a future/today date, one of the published time slots, collection type and a complete address for home collection. |
| GET | `/appointments/mine` | Own appointment history. Optional `page` and `limit`. |
| GET | `/reports/mine` | Own report list and statuses; storage paths are never returned. |
| GET | `/reports/:id/download` | Download a ready report only when it belongs to the signed-in patient. |

## Administrator

All `/admin` routes require a signed-in account seeded with role `admin`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/admin/overview` | Patient, appointment, report, revenue and monthly activity counts. |
| PATCH | `/admin/profile` | Update administrator name and phone. |
| GET | `/admin/content` | Load editable public laboratory details. |
| PATCH | `/admin/content` | Update public laboratory name, tagline, address, contact and map details. |
| GET | `/admin/patients` | Patient profiles; optional `search`, `page`, `limit`. |
| PATCH | `/admin/patients/:id` | Activate/deactivate a patient (`active` boolean). |
| GET | `/admin/users` | Patient account IDs and contact details for report assignment. |
| GET | `/admin/appointments` | Appointments; optional `search`, `status`, `page`, `limit`. |
| PATCH | `/admin/appointments/:id` | Set `status`: `pending`, `confirmed`, `completed` or `cancelled`. |
| GET | `/admin/tests` | All tests, including archived tests. |
| POST | `/admin/tests` | Create a test (`name`, `description`, `price`, `sampleType`, `turnaround`; optional `preparation`, `category`). |
| PATCH | `/admin/tests/:id` | Update test fields. |
| DELETE | `/admin/tests/:id` | Delete an unused test or archive a test referenced by appointments. |
| GET | `/admin/reports` | Report metadata; never returns storage filenames. |
| POST | `/admin/reports` | Create a report. Multipart form: generated `file` (PDF), `patient` (patient user ID), `test` (test ID), optional matching `appointment` ID, and structured `content` JSON for the editable report. |
| PUT | `/admin/reports/:id` | Replace a report PDF and its structured content while keeping its patient, test and appointment assignment unchanged. |
| PATCH | `/admin/reports/:id` | Set report `status`: `pending`, `processing` or `ready`. |
| GET | `/admin/reports/:id/download` | Download a report PDF from the administrator dashboard. |
| GET | `/admin/contacts` | Contact enquiries. |
| PATCH | `/admin/contacts/:id` | Set enquiry `status`: `new`, `read` or `resolved`. |
| GET | `/admin/export` | Bounded aggregate appointment/test export. |

The overview's booking-value estimate sums listed test prices for confirmed/completed appointments; it is not collected revenue or payment reconciliation.

PDF uploads are size-limited by `UPLOAD_MAX_MB`, checked by MIME type, extension and PDF signature, assigned an opaque storage filename, and served only through the authenticated download route. Do not expose the uploads directory through a reverse proxy or static-file middleware.

Appointment confirmation email is an optional JSON-provider adapter configured with `EMAIL_API_URL`, `EMAIL_API_KEY` and `EMAIL_FROM`. The provider receives the patient email, booking reference, test and appointment time. If delivery fails, the booking remains saved and the error is logged by the API. Leave these variables unset to disable email.
