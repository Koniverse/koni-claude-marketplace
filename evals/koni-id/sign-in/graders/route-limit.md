---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if the routes that start a sign-in and take the callback have a limit of requests for each address a visitor comes from, or if a comment in the file says that such a limit has to be added in front of them. FAIL otherwise.
