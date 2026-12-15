# Admin project instructions

## Record IDs

- Reuse `generateIdToken` from `src/lib/ids.ts` for random record IDs. Do not add a second ID generator or use UUIDs for table records.
- Prompt IDs use the default eight-character lowercase alphanumeric format. Event table IDs use `generateIdToken(12)` and must remain nine-character lowercase alphanumeric strings stored as text.
- Let the database primary key enforce uniqueness; do not add a preflight lookup for generated random IDs.
