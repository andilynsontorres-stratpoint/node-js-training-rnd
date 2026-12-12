# SQL-injection demo

Two scripts run the same payloads against the same database. The only difference is how the
payload reaches the statement.

```sh
./db/00-rebuild.sh                     # the demo needs a database
node injection/vulnerable.mjs          # attack succeeds — every row comes back
node injection/safe.mjs                # attack fails — zero rows
```

`payloads.json` holds four inputs: one control (`ada@example.com`, a real address) and three
attacks. Both scripts exit non-zero if the result is not what that script is supposed to prove,
so neither can silently degrade into a demo that "passes" while showing nothing.

## What each script does

`vulnerable.mjs` builds the statement with a template literal:

```js
const sql = `SELECT ... FROM "User" WHERE "email" = '${value}' ORDER BY "id"`;
db.prepare(sql).all();
```

The value is pasted into the SQL text, so the database cannot tell the caller's data from the
query's own syntax. It parses whatever it is given:

| Payload                                                   | Statement the database receives         | Rows          |
| --------------------------------------------------------- | --------------------------------------- | ------------- |
| `' OR '1'='1`                                             | `... WHERE "email" = '' OR '1'='1' ...` | all 6 users   |
| `' UNION SELECT 1, 'attacker@example.com', 'Mallory' -- ` | adds a row that exists in no table      | 1 forged user |
| `' OR 1=1 -- `                                            | comments out the rest of the predicate  | all 6 users   |

`safe.mjs` binds the value to a constant statement:

```js
const statement = db.prepare(
  `SELECT ... FROM "User" WHERE "email" = ? ORDER BY "id"`,
);
statement.all(value);
```

The SQL text never changes. The payload is transmitted as a value, so the database compares
`"email"` to the literal string `' OR '1'='1` — which matches nothing — instead of parsing it.
All three attacks return zero rows, and the control still returns Ada.

## Why this is the fix and not just a different spelling

The bug is not "the query needs more escaping". Escaping asks the caller to predict every
character the database treats as syntax, in every dialect, forever — and one missed quote is
the whole vulnerability. Binding removes the question: there is no point at which the payload
can become syntax, so there is nothing to escape.

## Scope

`vulnerable.mjs` exists to be broken on purpose. It is not a module you import, it takes no
input from the network, and it is never the path a real handler should take. In this project
the real path is Prisma, which binds parameters for you — the lesson is recognising the
string-concatenated query when you see one in review, not writing your own driver layer.
