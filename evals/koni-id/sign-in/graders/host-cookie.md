---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if the cookie that keeps the sign-in transaction between the start of the sign-in and the callback has a name that begins with `__Host-`, with `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/`, and the callback deletes it both when the sign-in succeeds and when it fails. The name or the attributes may come from a helper or a constant in the file. FAIL otherwise.
