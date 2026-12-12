#!/usr/bin/env bash
# Delete the database, apply schema then seed, prove there are no orphan rows, report counts.
# Safe to run any number of times; two consecutive runs must print identical counts.
set -euo pipefail

cd "$(dirname "$0")"

DB="data/m06.db"

mkdir -p data
rm -f "$DB" "$DB-journal" "$DB-wal"

sqlite3 "$DB" < schema.sql

# The seed sets PRAGMA foreign_keys = ON itself.
sqlite3 -bail "$DB" < seed.sql

orphans="$(sqlite3 "$DB" "PRAGMA foreign_key_check;")"
if [ -n "$orphans" ]; then
    echo "foreign_key_check found violations:" >&2
    echo "$orphans" >&2
    exit 1
fi

echo "rebuilt $DB"
sqlite3 -header -column "$DB" "
SELECT 'User' AS table_name, count(*) AS rows FROM \"User\"
UNION ALL SELECT 'Task',      count(*) FROM \"Task\"
UNION ALL SELECT 'Tag',       count(*) FROM \"Tag\"
UNION ALL SELECT 'task_tags', count(*) FROM \"task_tags\";
"
