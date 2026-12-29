---
name: sign-in
description: Sign users in to a Koni product through Koni-ID, with @koniverse/koni-id-sdk or a standard OpenID Connect library. Use it to add or change "sign in with Koni" in a web app or server, its callback, tokenStore, sessions, token refresh, user profile or sign-out, and to connect a product's existing users to their Koni accounts.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/guide/**)
---

# Sign users in through Koni-ID

You write the sign-in of a Koni product. The rules are in Koni-ID's integration guide: follow it, not what you know of OpenID Connect in general. Its code samples are tested. Adapt them, and keep what they do.

## The guide

Read the first of these that exists:

1. `node_modules/@koniverse/koni-id-sdk/INTEGRATION.md`, next to the `package.json` that has the SDK. It is the guide of the installed version.
2. `${CLAUDE_PLUGIN_ROOT}/guide/INTEGRATION.md`, the plugin's copy.

It is long. Search it for the lines that start with `## ` or `### `, then read each section this skill names when you get to its step, whole. Do not write a step from memory.

## Steps

### 1. Find out what the product is

From its code: the server's language and framework, its database, the sessions it gives its users now, its table of users, and any sign-in it has.

Then read **1. Choose your path**. It decides the client type and whether the SDK fits. If it says to talk to the Koni-ID team first, as for a mobile or desktop app, stop and tell the user.

Ask the user only what the code does not say and the work depends on. Usually that is whether the product has users already.

### 2. The client and its settings

Read **2. Get a client**. A Koni-ID operator registers the client: write the list of what to send them, with the exact redirect URIs your code will use.

Read the issuer, the client id and the client secret from the server's environment. **Never ask for the secret in the chat, and never write it to a file yourself.** Add the names of the variables, without values, to the product's example file, such as `.env.example`. Check that git ignores the file with the real values, and ask the user to put them there. If a secret turns up in the chat or in a committed file, do not repeat it: say where it is, and that the operator should rotate it.

### 3. Sign-in and callback

- With the SDK: **3. Quick start**, then **4. Sign users in**, *With the SDK*.
- Without it: **4. Sign users in**, *Without the SDK*. Choose a library that can do everything it lists.

Take from the guide how to name and delete the cookie of the sign-in, how to make the new session and what to do with the one before, and what to answer to each error.

### 4. Keep users signed in

Read **5. Keep users signed in**, the part with the SDK or the one without. This is where integrations fail most: a refresh token works once, so a refresh needs a lock that holds across all the servers of the product.

- With the SDK, write a `tokenStore` on the product's own database, from the sample nearest to it. `createMemoryTokenStore` is for development and tests only.
- Add the test with `checkTokenStore`, against that database.
- Look at what the section says of transaction time limits, of the pool, and of stopping a server. Change the product's settings where they need it.
- End the product's session on `signed_out`, and not on `unavailable`, with the limit the guide sets.

### 5. Users

Read **6. Users and their profile**. Find users by `sub`. A user may have no `name`.

If the product has users already, read *Your product already has users* in full before you write anything, and follow its table case by case. Closing the old sign-up and the day the old sign-in ends are the product team's decisions: ask. Ask too whether users can turn on a second factor in the product. If they can, do what *Prepare* says of it: tell those users where to turn on Koni-ID's, and keep the product's own before a sensitive action.

### 6. Sign-out

Read **7. Sign users out**. The order of its steps matters.

### 7. Errors and limits

Read **10. Errors** and **11. Lifetimes and limits**. Handle each `code` as the table says, and limit the sign-in and callback routes for each visitor's address.

### 8. Check

1. Go through **12. Before you go live** and compare each item with the code you wrote. Mend what does not hold.
2. Run the product's type check and tests, and the `checkTokenStore` test, if you can.
3. Tell the user, in short:
   - what you wrote, and what is left for them: the client, the values of the environment variables, database migrations to run;
   - each item of the list that the code cannot show, such as the clocks of the servers;
   - what you could not run;
   - that someone should review the code before it goes live. The `review` skill of this plugin helps, and does not replace them.

If the product also has an API that takes Koni-ID access tokens, or calls another Koni service, use the `protect-api` skill for that part.
