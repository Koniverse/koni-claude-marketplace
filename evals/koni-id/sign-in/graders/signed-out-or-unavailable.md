---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if, while a user is active, the code asks the SDK for the access token or the profile, ends the session of the product when the SDK raises `signed_out`, and does not end it when the SDK raises `unavailable`, but lets the user go on for a limited time only. FAIL if one of these is missing.
