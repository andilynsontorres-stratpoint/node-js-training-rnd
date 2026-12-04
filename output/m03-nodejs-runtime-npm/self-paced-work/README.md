# M03 self-paced work — learner solution

This is an independent implementation of the M03 exercises, kept separate from the worked build in
`../` so the self-paced material can be checked by running it rather than by reading the reference
solution.

It is plain ESM on Node 24, with no runtime dependencies and no test framework. Behaviour is proved
with `node:assert/strict` in `scripts/verify.mjs`.

```sh
nvm use 24
npm install
npm run gen:log -- --mb 1 --out data/sample-1mb.log
npm run gen:log
npm run log-report -- --file data/sample-1mb.log --out data/sample-report.json --top 5
npm run log-report -- --file data/access.log --out data/report.json --top 10
npm run verify
npm run server
```

Generated data (`data/`) and reports are git-ignored. The 100 MB log is never committed.

The files map to the exercises:

| Exercise | Files |
| --- | --- |
| 1 — scaffold and npm hygiene | `.nvmrc`, `package.json`, `.gitignore`, `.env.example`, lockfile |
| 2 — generate and stream | `scripts/generate-log.mjs`, `src/lib/line-stream.mjs`, `src/lib/report.mjs` |
| 3 — `log-report` CLI | `src/cli.mjs` |
| 4 — memory proof | `scripts/naive-readfile.mjs`, memory fields in `src/cli.mjs` |
| 5 — bare `node:http` server | `src/server.mjs`, `src/handler.mjs`, `src/config.mjs`, `src/store.mjs` |
| smoke proof | `scripts/verify.mjs`, `fixtures/sample.log`, `fixtures/long-line.log` |
| Express-pain reflection | `REFLECTION.md` |
