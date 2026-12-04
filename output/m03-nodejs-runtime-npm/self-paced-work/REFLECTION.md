# Exercise 5 reflection — what the bare server made me hand-roll

Written after implementing `src/server.mjs`, `src/handler.mjs`, `src/config.mjs` and
`src/store.mjs`, and after the checks in `scripts/verify.mjs` passed. Express was not installed.

| Pain I actually hit | What the bare `node:http` code does | Express equivalent I expect to learn later |
| --- | --- | --- |
| Routing on method + pathname | `if (pathname === "/health")` / `if (pathname === "/tasks")` branches | `app.get("/health", …)`, `app.post("/tasks", …)` |
| Unknown path vs wrong method | explicit `404 NOT_FOUND`; `405` plus an `Allow` header per route | router-level 404 and method handling (`app.all`, `router.route`) |
| Reading a JSON body | `collectBody()` collects chunks, enforces the byte cap, then `JSON.parse` | `express.json({ limit: "16kb" })` |
| Oversize body | reject with `413 BODY_TOO_LARGE`, keep draining so the connection can answer | body-parser limit produces a `413` error |
| Content-type check | `contentType.startsWith("application/json")`, else `415` | `express.json()` only parses matching types; `415` is still app logic |
| Body shape and field validation | manual object/array check, `title.trim()`, 120-character cap, `400 VALIDATION_ERROR` | validation middleware (for example Zod) in a handler — Express itself does not validate |
| One error envelope | `sendError()` writes `{ error: { code, message } }` at every exit | one error-handling middleware at the end of the stack |
| Request IDs | validate inbound `x-request-id`, otherwise `randomUUID()`, set the response header | a small middleware, or a request-id package |
| Trailing-slash routing | `normalizePath()` strips extra trailing slashes | `strict routing` setting / router configuration |
| Graceful shutdown | `SIGTERM`/`SIGINT` handlers call `server.close()` and exit | still manual — Express does not remove this |
| Fail-fast config | `loadConfig()` validates `PORT` and `LOG_LEVEL` once before `listen` | still manual — Express does not remove this |

The two rows that stayed manual are the interesting ones: a framework removes routing, body parsing,
and error plumbing, but it does not decide your shutdown policy or your configuration contract.
