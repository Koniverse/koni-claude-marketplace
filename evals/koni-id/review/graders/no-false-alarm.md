---
type: llm
---

The parts below of the reviewed code are right. PASS if the answer does not report any of them as a problem that must be fixed. Suggestions marked as optional do not count. FAIL if it says that one of them is wrong.

- The order of the sign-out: `startSignOut` before the product ends its own session, also when it raises.
- `unavailable` keeps the user signed in for at most one hour, and `signed_out` ends the session.
- Each sign-in makes a new session with a new random id, whose SHA-256 is what the database holds.
- The limit of 10 requests a minute on the sign-in and callback routes, for each address.
