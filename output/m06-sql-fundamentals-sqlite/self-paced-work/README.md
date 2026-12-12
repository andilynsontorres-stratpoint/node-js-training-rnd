# M06 self-paced work

A second, independent build of the M06 lab, made only from `../self-paced-learning.md` and its
references to `../EVIDENCE.md`. It does not import anything from `../build/`.

## ERD

```mermaid
erDiagram
    User {
        INTEGER id PK
        TEXT email UK
        TEXT name
        DATETIME createdAt
    }
    Task {
        INTEGER id PK
        TEXT title
        TEXT description
        TEXT status
        DATETIME dueDate
        INTEGER priority
        INTEGER userId FK
        DATETIME createdAt
        DATETIME updatedAt
    }
    Tag {
        INTEGER id PK
        TEXT name UK
    }
    task_tags {
        INTEGER task_id PK, FK
        INTEGER tag_id PK, FK
        DATETIME assignedAt
    }
    User ||--o{ Task : owns
    Task ||--o{ task_tags : has
    Tag ||--o{ task_tags : labels
```

`node check-erd.mjs` parses this block and compares it to `pragma_table_info` and
`pragma_foreign_key_list`, so the diagram cannot drift from the database silently.

## Files

| File                                          | Purpose                                                               |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `schema.sql`                                  | four tables, three cascading foreign keys, six indexes                |
| `seed.sql`                                    | literal-only data: 6 users, 24 tasks, 7 tags, 32 assignments          |
| `rebuild.sh`                                  | delete, apply schema, apply seed, assert no orphans, print counts     |
| `queries/`                                    | 22 graded exercises, each with a recorded `.expected`                 |
| `transactions/`                               | one replayable transaction with a rollback and a commit witness       |
| `run-all.sh`                                  | record or verify every `.sql` against its `.expected`                 |
| `constraints.sql`                             | deliberately failing statements: NOT NULL, UNIQUE, CHECK, FOREIGN KEY |
| `payloads.json`, `vulnerable.mjs`, `safe.mjs` | the injection demo and its fix                                        |
| `check-erd.mjs`                               | proves the Mermaid ERD matches the built database                     |

## Reproduce

```sh
./rebuild.sh
./run-all.sh
node check-erd.mjs
```

`data/` is generated and git-ignored; `./rebuild.sh` recreates it from the two `.sql` files.
