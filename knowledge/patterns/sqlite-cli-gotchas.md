# sqlite3 CLI gotchas (macOS 3.54.0)

Constraints discovered while building M06. Each one was verified by running it, not read
somewhere. Re-check after an SQLite upgrade; some are Apple-build specific.

## `-bail` and `-cmd` together drop stdin

```sh
echo "INSERT INTO a VALUES (1);" | sqlite3 db -bail -cmd "PRAGMA foreign_keys=ON;"
# exit 0, nothing inserted, no error printed
```

Either flag alone works. Both together silently discard the piped SQL. Put the pragma in the
file (`PRAGMA foreign_keys = ON;` as the first statement) and pass only `-bail`.

## `-header`, `-list` are ignored for streamed SQL

This build does not apply formatting flags to SQL arriving on stdin, so piped output has no
header row and no obvious signal that it happened:

```sh
echo "SELECT 1 AS one;" | sqlite3 -header -list db     # prints "1"
echo "SELECT 1 AS one;" | sqlite3 -header -list db "SELECT 1 AS one;"   # prints header
```

Set format with dot-commands inside the stream instead, which also makes the output format part
of the script a reader can see:

```sh
{ printf '.headers on\n.mode list\n.nullvalue NULL\n'; cat query.sql; } | sqlite3 -bail db
```

## `.param set` is not parameter binding in the sense that proves anything

`.param set :email '...'` parses its value as a SQL literal, so the caller still has to quote
the value — the exact escaping problem a parameterised-query lesson is meant to remove. For a
SQL-injection demo, bind through a driver (`node:sqlite`'s `db.prepare(sql).all(value)` on
Node 24 needs no install) so the demonstration shows binding rather than a second flavour of
string interpolation.

## `EXPLAIN QUERY PLAN` output is version specific

3.54.0 returns a single `QUERY PLAN` tree column (`` `--SEARCH Task USING INDEX ... ``).
Older releases return four columns (`id`, `parent`, `notused`, `detail`). Recorded expected
output therefore pins a version; a diff on that one query is not a regression. Check
`sqlite3 --version` before re-recording.

## `PRAGMA foreign_keys` is per connection and defaults OFF

It is not stored in the file. `ON DELETE CASCADE` is written into the schema but only acts on
connections that switched enforcement on, so a cascade test can pass in one script and silently
no-op in another. Set it in every script that writes, and verify with
`PRAGMA foreign_key_check` in the rebuild step.
