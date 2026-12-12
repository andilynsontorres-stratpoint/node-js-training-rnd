#!/usr/bin/env bash
# Run every exercise against a freshly rebuilt database and check it still produces the
# output that was recorded when it was written.
#
#   scripts/run-all.sh            verify  — diff every .sql against its .expected
#   scripts/run-all.sh --record   record  — rewrite the .expected files from this run
#
# Verification always starts from db/00-rebuild.sh, so a passing run proves the schema, the
# seed and the exercises agree with each other from an empty directory.
#
# Output format is set with dot-commands inside the stream: this macOS sqlite3 build ignores
# -header/-list when SQL arrives on stdin, and expected output must not depend on that quirk.
set -uo pipefail

cd "$(dirname "$0")/.."

DB="data/task-api.db"
MODE="${1:-verify}"

if [ "$MODE" != "verify" ] && [ "$MODE" != "--record" ]; then
    echo "usage: scripts/run-all.sh [--record]" >&2
    exit 2
fi

./db/00-rebuild.sh >/dev/null

run_sql() {
    { printf '.headers on\n.mode list\n.nullvalue NULL\n'; cat "$1"; } | sqlite3 -bail "$DB"
}

passed=0
failed=0
recorded=0
failures=()

for file in queries/q*.sql transactions/*.sql; do
    [ -e "$file" ] || continue
    expected="${file%.sql}.expected"

    if ! actual="$(run_sql "$file")"; then
        echo "ERROR     $file (sqlite3 exited non-zero)" >&2
        failed=$((failed + 1))
        failures+=("$file")
        continue
    fi

    if [ "$MODE" = "--record" ]; then
        printf '%s\n' "$actual" > "$expected"
        echo "recorded  $file"
        recorded=$((recorded + 1))
        continue
    fi

    if diff -u "$expected" <(printf '%s\n' "$actual") >/dev/null; then
        echo "ok        $file"
        passed=$((passed + 1))
    else
        echo "MISMATCH  $file" >&2
        diff -u "$expected" <(printf '%s\n' "$actual") >&2
        if [ "$file" = "queries/q21-index-explain-query-plan.sql" ]; then
            echo "          q21 records EXPLAIN QUERY PLAN output, which is" >&2
            echo "          sqlite-version specific (recorded on 3.54.0). Check" >&2
            echo "          'sqlite3 --version' before re-recording it." >&2
        fi
        failed=$((failed + 1))
        failures+=("$file")
    fi
done

echo
if [ "$MODE" = "--record" ]; then
    echo "recorded $recorded file(s) against $DB"
    exit 0
fi

echo "passed $passed, failed $failed"
if [ "$failed" -ne 0 ]; then
    printf 'failed: %s\n' "${failures[@]}" >&2
    exit 1
fi
