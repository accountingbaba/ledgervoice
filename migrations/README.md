# Schema migrations

`schema/schema.sql` is the original v1 schema, applied once via `npm run db:init` /
`npm run db:init:local`. Once an instance has real data, don't edit it further — any schema
change from here on ships as a new file in this directory instead, so a self-hoster pulling
updates from GitHub can apply just the incremental change without wiping or corrupting their
existing data (see the root `README.md`'s "Schema changes" section).

## Naming

`NNNN_short_description.sql`, zero-padded, sequential, never reused or renumbered once merged:

```
migrations/0001_add_draft_scheduled_at.sql
migrations/0002_add_users_last_login_at.sql
```

## Contents

Only the incremental change — `ALTER TABLE`, a new `CREATE TABLE IF NOT EXISTS`, a backfill
`UPDATE`, etc. Not a full schema dump.

## Applying

```
npx wrangler d1 execute ledgervoice-db --file=./migrations/0001_add_draft_scheduled_at.sql
```

Run each new migration file once, per deployed instance, in order. There is no automatic
migration runner — a deployer applies these by hand as they upgrade.
