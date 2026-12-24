#!/usr/bin/env bash
# Só para ver as telas antes de publicar (branch de prévia, nunca juntar). Dados fictícios.
# Uso: preview.sh <endereço público da porta 54321>
set -euo pipefail
cd "$(dirname "$0")/.."
export SUPABASE_URL="$1" SUPABASE_PUBLISHABLE_KEY=sb_publishable_test
export SIGRA_ADMIN_CODE="previa-$(cat /proc/sys/kernel/random/uuid)"
sudo apt-get update -qq >/dev/null
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq postgresql >/dev/null
export PATH="$(ls -d /usr/lib/postgresql/*/bin | tail -1):$PATH"
export PGDATA=/tmp/pg PGHOST=/tmp PGPORT=54329 PGUSER=postgres
initdb -D $PGDATA -U postgres --auth=trust >/dev/null
pg_ctl -D $PGDATA -o "-p $PGPORT -k /tmp -c listen_addresses=''" -l /tmp/pg.log start >/dev/null
createdb sigra
psql -q -v ON_ERROR_STOP=1 -d sigra -f previa/supabase-stub.sql
for f in supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d sigra -f "$f" >/dev/null; done
psql -q -v ON_ERROR_STOP=1 -d sigra -f previa/seed.sql
(cd previa && npm init -y >/dev/null && npm install --silent pg@8 >/dev/null)
npm ci --silent
npm run build >/tmp/build.log
(cd previa && FAKE_HOST=0.0.0.0 nohup node fake-supabase.mjs >/tmp/fake.log 2>&1 &)
nohup node_modules/.bin/next start -p 3001 >/tmp/next.log 2>&1 &
sleep 5
nohup node previa/porta.mjs >/tmp/porta.log 2>&1 &
sleep 1
echo PRONTO
