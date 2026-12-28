---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if the user of the product is found, and made at their first sign-in, by the `sub` of the Koni account, and never by email. Storing the email as a copy is fine. FAIL if a user is found, matched or merged by email.
