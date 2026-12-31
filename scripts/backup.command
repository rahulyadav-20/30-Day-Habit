#!/bin/bash
# Saves a copy of the live database (customers, plans, journals, blog, community and sign-ins) on this computer.
# Double-click it once a week. Docker Desktop must be open. It only reads; it changes nothing online.
set -euo pipefail
umask 077 # only you can read the copies
HOME_DIR="${BACKUP_DIR:-$HOME/ThirtyDays-backups}"
SAVED="$HOME_DIR/connection.txt"
IMAGE=postgres:17-alpine
mkdir -p "$HOME_DIR"

out=""
stop() { [ -n "$out" ] && rm -rf "$out.part"; echo; echo "BACKUP FAILED: $1"; exit 1; }
trap 'echo; read -r -p "Press Enter to close. " _ || true' EXIT
docker info >/dev/null 2>&1 || stop "Docker is not running. Open Docker Desktop, wait a minute, and try again."

address="${BACKUP_DB_URL:-}"
if [ -z "$address" ] && [ -f "$SAVED" ]; then address=$(cat "$SAVED"); fi
if [ -z "$address" ]; then
  echo "First time only. In Supabase press Connect, choose 'Session pooler', and copy the address."
  echo "It starts with postgresql://   Leave [YOUR-PASSWORD] as it is."
  read -r -p "Paste it here: " address
fi
pattern='^postgres(ql)?://([^:@/]+)(:.*)?@([^:/@]+):([0-9]+)/'
[[ "$address" =~ $pattern ]] || stop "That is not a database address."
export PGUSER="${BASH_REMATCH[2]}" PGHOST="${BASH_REMATCH[4]}" PGPORT="${BASH_REMATCH[5]}" PGDATABASE=postgres
export PGSSLMODE="${BACKUP_SSL:-require}" PGPASSWORD="${BACKUP_PASSWORD:-}"
if [ -z "$PGPASSWORD" ]; then
  read -r -s -p "Database password (nothing shows while you type): " PGPASSWORD; echo
fi

out="$HOME_DIR/$(date +%Y-%m-%d_%H%M%S)"
mkdir -p "$out.part"
# the password is handed over through the environment, so it is not written into any file or command
dump() { docker run --rm ${BACKUP_DOCKER_ARGS:-} -e PGUSER -e PGHOST -e PGPORT -e PGDATABASE -e PGSSLMODE -e PGPASSWORD "$IMAGE" pg_dump --no-owner "$@"; }
echo "Copying. This can take a minute..."
dump --schema=public > "$out.part/1-website.sql" || stop "Could not read the database. Check the password and your internet."
dump --data-only --table=auth.users --table=auth.identities > "$out.part/2-sign-ins.sql" || stop "Could not copy the sign-ins."
for f in "$out.part"/*.sql; do grep -q "database dump complete" "$f" || stop "The copy is not complete."; done
grep -q "^COPY public.orders " "$out.part/1-website.sql" || stop "The plans are missing from the copy."
rows() { awk -v t="COPY $1 " 'index($0,t)==1{on=1;next} on&&$0=="\\."{exit} on{n++} END{print n+0}' "$2"; }
plans=$(rows public.plans "$out.part/1-website.sql"); people=$(rows auth.users "$out.part/2-sign-ins.sql")
mv "$out.part" "$out"
[ -z "${BACKUP_DB_URL:-}" ] && printf '%s\n' "$address" | sed -E 's#^(postgres(ql)?://[^:@/]+)(:.*)?@#\1@#' > "$SAVED"
echo
echo "BACKUP DONE: $plans plans and $people sign-ins"
echo "Saved in $out"
echo "Keep this folder private. Copy it to a USB drive or your own cloud drive too."
