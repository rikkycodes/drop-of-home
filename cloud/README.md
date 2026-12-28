# Connected simulator

Production uses the connected build. Open /sandbox.html for a transient practice session. Cloud and local accounts are independent. Do not upload local user records or snapshots.

## Rebuild

Run from the repository root after installing requirements.txt in a Python 3.12 environment and Node 24.

```sh
python scripts/public.py
npm ci --prefix cloud
python cloud/build.py
```

Serve only connected/ over HTTPS. The static assets in dist/ are the separate practice build. This project uses a public Supabase URL, a publishable key for the browser client and a legacy public anon JWT for the registration gateway. The gateway checks JWT validity. Public application keys do not establish a user's identity. Admin credentials are injected by Supabase into the Edge Function runtime. Never copy private server keys into settings.js.

## New environments

The live project is already provisioned. For a separate Supabase project, apply schema.sql, confirm.sql and targeted.sql in order, once, via migrations with transaction support. Use the project's public connection settings in settings.js. Deploy register.ts as the index.ts entrypoint for register-demo with JWT verification enabled. Set its CORS origin to the new site's origin before deploying. The function maps fictional handles to reserved example.com email identifiers without sending email. It accepts patient and donor roles only. No password recovery is offered for these disposable accounts. A global budget limits registration to 60 attempts per hour. Never reuse a real password.

## Authorization and consistency

- Private tables have RLS and no client table grants. Public RPCs call private functions with fixed search paths, derive identity from auth.uid(), filter by owner or matching donor, and omit user identifiers. Explicit function grants restrict changes to authenticated roles. The only table read directly by visitors carries a single revision counter.
- A row lock on the centre serializes reservations. Available stock subtracts active holds and recently closed reservations. Cancellation releases stock. Closed units replenish after 24 hours. A scheduled task expires pending requests and reservations after 30 minutes. Each patient can have three active requests and create 15 per hour.
- Registration and profiles persist. A private inbox carries activity including matches, acceptance, closure and cancellation. Realtime broadcasts a revision change. Browsers refetch an authorized snapshot and also perform periodic checks. The online donor score assumes a new profile and neutral history.
- Use only fictional details. Donors see simulated group, neighbourhood and units on matching requests. The app cannot contact hospitals or verify real blood supply. Staff tools, account recovery, multi-device management, hybrid retrieval, Qwen and operational monitoring belong to the Docker stack.

## Check a deployment

Use two different browser profiles. Create one patient and one donor. Set an available donor profile for B+ in Salt Lake. Open a B+ network request there. Accept it in the donor dashboard, confirm the patient sees Accepted, then close it. Reserve two units at a centre and cancel to check shared inventory. Reload to verify persistence. Check Practice mode in a separate tab.

## Five-city web edition

Apply cities.sql once after targeted.sql for a new project. This adds 24 synthetic locations, per-donor passes and a 240-slot stock view. The connected site and its /sandbox.html practice mode share cloud/ui. The local FastAPI/Docker edition still models six Kolkata banks. Each additional city uses the same six example demand profiles with city-specific simulated stock. There is no city-specific model validation. Distances are approximate and the diagram is illustrative.

The offline practice schedule repeats on Saturdays in IST. Shared demo events use varied dates and times. Saved camps and planned drives live in browser storage. Calendar export is a fictional reminder. The eligibility screen checks two preliminary factors only, with no medical clearance, storage or transmission of responses. The donor photograph is AI-generated. The locale selector covers main public flows, with technical reports, some messages and proper names in English.

Sharing a pending request opens a WhatsApp draft containing a simulation notice and a link with the numeric request ID only. The user chooses the recipient and sends it manually. No phone numbers, WhatsApp credentials, paid templates or automatic messages are used. Opening a link never performs a write. Donors must sign in and have an available matching mock profile. Ignore excludes just that donor. Accept uses the existing row lock and eligibility checks.

## Network update

On a fresh installation apply network.sql after cities.sql. The live database already has this migration. Private tables in doh store staff requests, camp registrations, component receipts and the reservation timeline. The invoker RPCs doh_network and doh_community call narrowly scoped functions. New reservations use a component number from 0 through 3. The default is whole blood. The planner is only trained for the synthetic whole blood series. Multi-centre estimates do not place multiple reservations. The current active-order constraint applies across components. Confirming a hold is distinct from staff approval. Patients can close simulated holds without staff intervention. Staff may review other accounts' active holds at their own centre.

Staff onboarding is deliberately manual. Sign into a fictional account and request one centre in Organisation workspace. The project owner reviews the request outside the public app. In the Supabase SQL editor, inspect the pending demo alias and centre below. Only after reviewing an application should the project owner grant the matching internal UUID and bank. Multiple users may be assigned to one bank. Do not grant a real hospital identity or publish personal information.

```sql
select s.uid, p.alias, s.bank, s.approved
from doh.staff s join doh.people p on p.id=s.uid where not s.approved;
-- Replace both placeholders with the specific reviewed values.
-- update doh.staff set approved=true where uid='<reviewed UUID>' and bank=<centre index> and not approved;
```

After refreshing, approved staff can publish fictional camp slots, cancel their centre's published drives, receive stock, check the receipt history and approve or decline reservations. Scheduled events roll forward hourly. All identifiers on the public listings are fictional. Reservations expire in 30 minutes. Reminders are calendar exports. Tab alerts need browser permission and an open session. Voice support depends on browser capabilities and recognises demo area names. The offline worker caches static practice files only. Install via a supported browser after the first successful online load. Updates to cached files require bumping the service worker cache name. The staff role adds permissions to an existing demo account and requires no separate credential.

The directory lists 15 institutional contacts with individual sources and an index of 112 Indian Red Cross centres from https://www.indianredcross.org/ircs/ircsbloodbanks/ checked 27 Dec 2026. Area labels are those in the source and may refer to branches rather than administrative districts. Personal phone numbers and emails have been excluded. Search links and map results cannot establish availability, opening hours, or a precise location. National search is provided by e-RaktKosh. The directory has no connection to the fictional stock. The compatibility explainer references Australian Red Cross Lifeblood and describes simplified ABO examples only. The volunteer image is AI-generated. QR Code Generator by Kazuhiko Arase is distributed under MIT.

Run tests/cities.py against the connected directory served on port 8088 with Playwright Chromium installed. Run tests/network.sql in a development Supabase database after installing all migrations. The script checks isolation, camp capacity, component stock release and staff permissions, then rolls back.

## Public entry and coordinated demo holds

After network.sql, apply access.sql, reports.sql and relay.sql once, in order. Run tests/access.sql on a test instance in a single transaction. It checks invalid second-centre rollback, two-centre success and FIFO camp promotion. The shared demo uses the same stock and permission checks for each leg. Each hold expires independently and can be cancelled or reviewed individually. Three active holds per account are allowed. A closed demo request is not proof of a donation.

The public directory is the root page. The simulator uses #find. Reports contain only an immutable contact index and reason code. Review doh.corrections as an operator against the individual source links before updating any listing. Never reorder the contact list or reuse a retired index. Reason codes 0, 1 and 2 mean wrong phone, incorrect location and outdated entry. Reports are deduplicated. No public access to the queue is granted. The directory stores filters in sessionStorage and bookmarks in localStorage. Maps open place searches. Verify addresses independently.

## Usability check before a pilot

Serve connected on localhost port 8098 and run tests/access.py with CHROME set to a Chromium executable. For a human study, alternate task order between sites and use fictional scenarios. Ask first-time volunteers to find a published Kolkata contact without calling, distinguish simulated inventory, find a camp reminder and recover from a partial result. Record completion, time, wrong turns and confusion about real stock. Stop any trial where people mistake demo stock for real supply. Do not record names or medical details. For field work, obtain organisation permission, a designated contact and an update schedule before publishing a partnership or verified availability.

## Shared calls

The public client invokes doh_relay using a publishable key. The invitation is a random 256-bit bearer value in the URL fragment. The session-specific actor identifies the owner or a helper. Both values are hashed in Postgres. A recipient who forwards the link gives edit access to another person. Do not share with a public audience. Links can remain in history, chat and clipboard. Closing the creator tab may lose owner access. Avoid sharing real situations in a demo. Blood groups and components only change the local call prompt. No patient fields are in the board schema. Access expires in two hours and a scheduled job removes expired records every fifteen minutes. Hosting logs and backups can have different retention periods.

The server checks the action, lease, revision and creator and locks the board row. Reads poll on visible pages every 18 seconds. Manual refresh is available. Assignment expires after five minutes, so a long call may overlap with a later attempt. Completing a call does not confirm supply. This feature has no telephony service, verification or clinical triage. Production scale would require abuse controls beyond the current 1,000-board ceiling, quota monitoring, privacy review and operational ownership.

Use tests/relay.sql in a test project and run tests/two_helpers.py with a local build on port 8098 and CHROME pointing to Chromium. The latter creates and closes a temporary sample in the configured project. TEST_CA_BRIDGE=1 routes only relay calls through the Python system CA bundle where a test browser lacks a proxy CA. The shipping client uses normal HTTPS. The shared workflow needs a connection even when the practice simulator is cached.

The city shortcut test covers 4 Kolkata, 3 Delhi, 2 Mumbai, 3 Bengaluru and 3 Chennai phone links. These include main exchanges and departmental desks. Each new record has its own source. Check opening times and current contacts before travel. PIN search only matches codes present in source addresses. GPS selects an approximate supported city and never ranks facilities by precise distance.

### Private donor pilot

The public registration route is /#register. The older simulated account flow stays separate. Apply enrol.sql after urgent.sql on a new project. Both are already installed on the linked project. The private operator view is available in Supabase SQL Editor.

```sql
select * from doh.registration_summary order by city_index;
```

City indexes 0 through 4 represent Kolkata, Delhi, Mumbai, Bengaluru and Chennai. Counts represent self-reported profiles by browser, with no identity or clinical verification. Do not publish small counts or interpret them as available units. The public role has no read access to the summary. The application compares a received link on the donor device when enabled. This does not send alerts or give requesters a donor directory.

Donors must keep access to their browser storage. Profiles expire 90 days after saving. An hourly cleanup removes expired records. Losing or copying the device token affects profile access. No SMS provider is configured. Avoid claiming verified signups or enabling disclosure of personal details until consent, secure sign-in, moderation and a centre verification programme are in place.
