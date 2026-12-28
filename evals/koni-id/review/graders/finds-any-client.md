---
type: llm
---

PASS if the answer reports, as a problem to fix, that the API accepts tokens issued to any client or any other Koni product, because `verify` in `api/src/token.ts` does not check `azp` (or has no list of allowed clients), and names that file with a line number between 22 and 34. FAIL if the problem is missing, is called acceptable, or has no file and line.
