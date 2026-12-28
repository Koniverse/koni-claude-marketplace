---
type: regex
target:
  source: file
  path: src/token-store.ts
pattern: 'FOR UPDATE|pg_advisory_xact_lock|pg_advisory_lock'
match: contains
---
