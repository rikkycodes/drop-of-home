# Security and release boundaries

Use fictional details only. Keep names, medical history, documents, recovery files, private URLs, staff credentials, browser endpoints, logs and database dumps out of issues and source control. For a suspected disclosure, pause sharing, close affected requests, revoke device access and notify the project operator privately. Do not post reproduction data publicly.

## Public coordination service

The canonical Netlify site rewrites /api/device to the Supabase doh-device function. The gateway checks the exact Origin and a custom header, sets a Secure, HttpOnly, SameSite=Strict host cookie for up to 90 days per renewal and forwards only named operations with the anonymous project key. It imports the previous device secret and removes it from browser storage after confirming cookie support. Other hosts use the direct development client. Use only fictional fixtures in development. The intended production hostname is fixed in cloud/ui/device.js, cloud/gateway.ts and cloud/notify.ts. Change those and the Supabase rewrite before a fork is made public.

An anonymous device secret is a bearer credential. It does not verify donor identity. The cookie flag does not prevent an injected script from acting as the user. Protect the site and third-party accounts. Guest RPCs remain callable. Server controls include fixed search paths, scoped grants, opt-in, duplicate handling, consent checks, device quotas and expiry. Quotas without independent identity can be evaded by issuing new devices. No platform-wide bot defence or security certification is claimed.

Use the donor profile to export preferences and history, clear browser access or retire other linked donor devices. Retiring devices invalidates recovery codes and clears registered browser push endpoints. Create a new recovery code and enable notifications again if needed. Browser reset alone does not revoke a copied credential. Recovered profiles do not confer control of an existing request. Delete the profile from a trusted device if necessary. Request and cooldown records have separate expiration rules.

Staff accounts require a time-limited reviewer assignment and an authenticator. Provision the first factor on a trusted device under supervision before granting the reviewer row. Review SQL checks the current centre, session ID, 15-minute session age and aal2. Remove reviewer assignments immediately when staff leave. Audit records are retained for up to 90 days plus the hourly cleanup window. Restrict administrative dashboard access independently. Staff login has been tested with a mocked second factor and database fixtures. Real enrolment requires an authorised test account.

## Release checks

On an existing community installation apply cloud/protection.sql after cloud/notify.sql and cloud/review.sql. Deploy cloud/gateway.ts as doh-device using the project's standard anonymous API key and URL environment variables. It handles its own device access, so the function endpoint uses verify_jwt=false. Keep service credentials out of client files. Use tests/protection.sql as the current combined regression suite only in an isolated transaction with ROLLBACK. Earlier SQL fixtures document older schema versions. Do not run them against shared data.

Local FastAPI is a separate simulator. Its session cookie uses Strict SameSite and HttpOnly. Set HTTPS=1 behind TLS. Postgres, Redis and the JWT secret must stay private. Never expose local development ports or use the simulator for medical operations.
