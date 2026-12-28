---
type: regex
target:
  source: file
  path: migrations/002_koni_id.sql
pattern: '(sub[a-z_]*\s+[^,;]*(UNIQUE|PRIMARY KEY))|(UNIQUE[^;]*\([^)]*sub[^)]*\))'
match: contains
flags: i
---
