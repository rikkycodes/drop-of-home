# Database relationships

The public coordination schema uses opaque request and actor keys. People cannot browse a directory of donor identities. The Docker simulator has its own unrelated accounts and inventory tables.

```mermaid
erDiagram
    ENROLMENT ||--o{ DEVICES : links
    ENROLMENT ||--o{ PUSH_DEVICES : subscribes
    ENROLMENT ||--o{ VISITS : records
    ENROLMENT ||--o{ SKIPPED : declines
    URGENT ||--o{ SKIPPED : hidden
    URGENT ||--o| INVITATIONS : publishes
    INVITATIONS ||--o| PUSH_RUNS : dispatches
    URGENT ||--o{ OFFERS : receives
    URGENT ||--o{ FLAGS : reported
    AUTH_USERS ||--o{ REVIEWERS : assigned
```

An offer can be submitted without a persistent donor profile. It has a unique reference. Staff use that reference and an active centre assignment to record an outcome. The audit log has separate retention. A pending offer does not reduce the requested quantity. Confirmed units count once.

Read the [matching logic](../cloud/matching.sql), [staff checks](../cloud/review.sql) and [latest access controls](../cloud/protection.sql) together. For the simulator see [schema](../api/schema.sql) and [spatial queries](../api/spatial.sql).
