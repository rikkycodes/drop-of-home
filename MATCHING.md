# Matching pilot
See [Security](SECURITY.md) for the latest schema, HttpOnly device gateway, TOTP requirements and revocation changes. Earlier named SQL fixtures are version-specific.


The production database already includes cloud/matching.sql. New projects apply it after urgent.sql and enrol.sql. The previous request and profile endpoints remain in use.

## Donors

Use /#register. Existing profiles must edit and explicitly opt in before receiving matches. Choose components, an area and a travel radius. Complete the private readiness questions. The app stores the resulting waiting date when relevant. Detailed answers are not transmitted. Matching is a self-reported preference. It never replaces clinical assessment.

Check the dashboard for up to 30 nearby requests. The service compares exact blood group and selected components, plus straight-line distances between area reference points. Decline hides a request. Review and accept opens the request for screening before a pending offer is recorded. Use the listed centre to confirm details independently. Enable alerts to register this browser for background Web Push. Older foreground-only users should turn alerts off and back on. If subscription is unavailable, the open site checks about every 45 seconds. No SMS or bulk WhatsApp alerts.

Save a one-time recovery code on a trusted device before clearing browser data. Anyone holding it can link another browser to your donor profile. A new code replaces an unused code. Redeeming a code does not sign out previously linked browsers or transfer ownership of requests you created. Deleting the profile removes its history, recovery and device links. Holds and request records have separate lifetimes. The optional mobile control is shown only when Supabase phone auth is enabled. A confirmed number demonstrates control of a phone, not identity.

## Requesters

Select Invite nearby registered donors, a listed centre and the area where donors should travel. Leave the option off for a link-only request. Anyone with a link can forward it. Never share identifiers or medical records. The hospital must independently confirm arrangements. Offers do not count as supplied units.

## Operators

Only a trusted operator with independent centre confirmation may call doh.record_visit for reviewed, deferred or donated outcomes. Confirmed donation records attach to a current profile until deletion or expiry. For a donated ticket, doh.confirm_supply(ticket, confirmed_units) records a centre-confirmed number of units once. Only count distinct units applied to this request. The request closes automatically once credited units meet the requested total. Expiry and sender closure work separately. This workflow requires a human operator. There is no automated hospital feed or partner network.

The SQL regression test tests/matching.sql uses synthetic records. Run only inside a rolled-back test transaction. tests/inbox.py uses mocked data. No real donor alert should ever be used to test this flow.

## Community release

Apply cloud/notify.sql and cloud/review.sql after matching.sql on new installations. Deploy cloud/notify.ts as donor-notify with platform JWT verification disabled. The endpoint supports anonymous browser actors. The database checks device ownership and request creator credentials. Only service_role can execute doh_dispatch. Signing keys are created inside the function and kept in a restricted table. Update the site origin for a fork.

When the owner opens a newly created matching link, the page triggers one push attempt to at most 30 matching subscriptions. No retry queue. One attempt per endpoint per 15 minutes. The device receives a generic prompt with no patient details. Delivery depends on subscription support and network availability. A tab closed during creation can miss dispatch. Disabling browser permission separately can invalidate a subscription. Re-enable alerts from the dashboard. The list uses approximate area distances. Optional device sorting reorders only the returned matches.

Repeat templates are local to a browser. They do not publish or notify automatically. Calendar files require import. Outside supported cities the composer is manual only. Remove saved templates on shared devices. Profile drafts opt in separately and expire on the next registration visit after 30 minutes without edits.

## Restricted operations

Never grant review access to a self-registered or practice account. Verify the organisation and person independently, then assign an existing Supabase Auth UUID a centre ID from cloud/ui/network.js and an expiry in doh.reviewers through the private Supabase SQL editor. Remove that row to revoke access. No assignments are included. Staff use /centre.html and a donor-provided ticket. Access requires a matching centre on the request. The database records the reviewer, ticket, action and timestamp in doh.audit. Review audit retention before real operation. Operators must manually monitor doh.flags for suspicious requests, check them independently, and close abusive requests in the private database. Flags expire with requests. There is no staffed emergency response or integration with hospital records.

Run tests/review.sql inside BEGIN and ROLLBACK only on an isolated database. It includes synthetic auth and request fixtures. Browser regression tests use CHROME and the connected build on port 8098. Never send real donor notifications as a test.
