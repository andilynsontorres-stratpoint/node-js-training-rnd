#!/usr/bin/env bash
# Rebuild the M06 database from nothing: schema then seed, then prove the result is sound.
#
# This is the only supported way to regenerate data/task-api.db. It is safe to run any
# number of times, and running it twice in a row must produce identical query output
# (that is what makes the exercise .expected files trustworthy).
#
# Output formatting note: this macOS sqlite3 build ignores -header/-list when SQL arrives
# on stdin, so format is set with dot-commands inside the stream instead of CLI flags.
set -euo pipefail

cd "$(dirname "$0")/.."

DB="data/task-api.db"

mkdir -p data
rm -f "$DB" "$DB-journal" "$DB-wal"

sqlite3 "$DB" < db/01-schema.sql

# 02-seed.sql turns on foreign keys itself; -bail stops at the first bad statement.
# (Do not add -cmd here: this sqlite3 build drops stdin when -bail and -cmd are combined.)
sqlite3 -bail "$DB" < db/02-seed.sql

# foreign_key_check reports violations already present in the data; foreign_keys=ON only
# governs new writes. Both matter, so both are checked.
if ! orphans="$(sqlite3 "$DB" "PRAGMA foreign_key_check;")"; then
    echo "PRAGMA foreign_key_check failed to run" >&2
    exit 1
fi
if [ -n "$orphans" ]; then
    echo "foreign_key_check found violations:" >&2
    echo "$orphans" >&2
    exit 1
fi

echo "rebuilt $DB"
{
    printf '.headers on\n.mode list\n'
    cat <<'SQL'
SELECT 'User' AS table_name, count(*) AS rows FROM "User"
UNION ALL SELECT 'Task',      count(*) FROM "Task"
UNION ALL SELECT 'Tag',       count(*) FROM "Tag"
UNION ALL SELECT 'task_tags', count(*) FROM "task_tags";
SQL
} | sqlite3 -bail "$DB"
