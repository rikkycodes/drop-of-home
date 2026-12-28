# Stage 7 · Fictional rehearsal, then partner review

Status: no institutional partner, participant results or clinical validation claimed.

Use a separate sandbox project with all outbound notifications disabled, synthetic contacts and test accounts. Do not send messages, place calls, reserve stock, enter actual donor data or create public emergencies. Stop if an actual request, private information or an external messaging screen appears. A participant may leave at any point. Obtain voluntary agreement before starting and discard incomplete sessions if consent is withdrawn.

## Facilitator script

Recruit 20–30 adult volunteers across phone and laptop, including keyboard and screen-reader users and speakers of the supported languages. Alternate task order. Explain the purpose without demonstrating the controls. Use temporary participant numbers without a lookup table. Collect no name, contact details, medical data or screen recording.

1. Request. A fictional centre asks for two units of B+ red cells within six hours. Select a city and centre, review visibility and stop before publishing. Ask what would be visible and whether an offer confirms supply.
2. Register. Use a prepared fictional donor scenario. Pause matching, locate the recovery option and explain when details are shared.
3. Review. Use a pre-seeded inbox. Decline one request, review another and explain the difference between offering and being cleared.
4. Repeat. Find a saved template, verify the deadline must be chosen again and remove the template.

Record one row per attempt in pilot.csv. Device = phone or laptop. Task = request, register, review or repeat. Seconds = elapsed whole seconds. Complete, assisted and misunderstood = 0 or 1. For misunderstood, record whether the person believes an offer or simulated figure guarantees blood. Store raw files privately and remove them after aggregation. Run python scripts/pilot.py path/to/private.csv. Inspect every misunderstanding. Target at least 90% unassisted completion on each task, median request under 60 seconds and no false supply beliefs. Small samples do not establish safety.

## Partner decision

Before a real pilot, obtain a named institution's approval, independent clinical review of copy and waiting rules, a privacy review, staff training, incident escalation coverage and a written policy for retention, access and withdrawal. Verify staff access and revocation with a real supervised test account. Test notifications on locked devices, permission denial and poor connectivity. Agree on what happens when nobody responds. A partner must control inventory and attest every supply event. If these conditions are missing, keep the system a demonstration.
