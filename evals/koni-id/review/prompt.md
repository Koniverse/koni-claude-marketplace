---
name: review
description: Finds the four planted mistakes in a product that signs users in through Koni-ID.
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill]
---

Our product Kite signs its users in through Koni-ID, and we go live next week. `web` is the web server and `api` is our API. Please review how we integrate Koni-ID and tell me what we have to fix before we go live, with the file and the line of each problem.
