# Urgent requests
See [Matching](MATCHING.md) for current behaviour. The link-only approach below still applies to requests without discovery.

Use the connected build, not the historical Docker simulator. Open /#urgent on the same origin used for sharing. The database migration cloud/urgent.sql has already been applied to the hosted project. Do not rerun it there.

## What actually happens

- The sender chooses a city, optional centre, group, units, component and validity period. Geolocation suggests one city locally and is optional. A listed centre is a directory contact, not evidence of participation.
- The WhatsApp button opens a draft with a random link. The sender chooses recipients and confirms sending. There is no background messaging, donor broadcast or automatic emergency dispatch.
- Anyone with the URL may view the request and counts. One browser profile owns the request. Losing site storage loses ownership. Close the request manually when resolved. Forwarded messages cannot be recalled.
- A second browser can offer or withdraw. Use the original chat to coordinate. The sender sees aggregate counts, not phone numbers. Responses refresh roughly every 30 seconds while visible or on demand.
- Identity, group, availability, donation history and clinical suitability cannot be authenticated by a browser. A user can change browsers or clear storage. Do not count offers as supply. There are no enrolled clinical partners in this build.

## Restricted recordkeeping

The database operator can record a review only after independently checking the participating centre, the donor's consent, identity, request and records through an established process. This is an operator interface, not an automated integration. No public app role can use it. The reference is a lookup key, not evidence of verification.

The restricted routine doh.record_visit takes the private offer reference, outcome and optional next review date. Pending offers can be reviewed or deferred. A reviewed offer can become donated only on confirmation from the collecting centre. Deferrals and completed donations require the future review date specified by the centre. Never infer a donation from the number of offers. The hold is associated with this browser identifier. Review is possible only while the request is open. Cleanup deletes closed or expired requests and related offers every 15 minutes. Only the hold remains until the review date. No medical archive is maintained.

The whole blood interval check uses NBTC 2025 page 7. Other donation histories are referred to the centre. The check does not cover other eligibility criteria, contraindications or component-specific rules. Never use it as donor clearance.

## Test

tests/urgent.py is an opt-in integration test. It creates a short-lived private request, reads it from a second browser context, checks the waiting period, offers, withdraws and closes. No messages are sent. Use a testing environment when running repeatedly. Serve connected on localhost port 8098, set CHROME to a Chromium binary and RUN_PRIVATE_REQUEST_TEST=1. The test forwards RPCs with curl for restricted browser environments.
