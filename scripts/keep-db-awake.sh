#!/usr/bin/env bash
# Reads from the CRM database so Supabase doesn't pause it for inactivity.
# Fails loudly when the database can't be reached, so GitHub emails the owner.
# Uses the public anon key: Row Level Security means it never sees any rows.
set -u
: "${SUPABASE_URL:?not set}" "${SUPABASE_ANON_KEY:?not set}"
attempts=${ATTEMPTS:-5}
delay=${DELAY:-30}

for table in leads customers tasks; do
  code=000
  for ((try = 1; try <= attempts; try++)); do
    code=$(curl -s -m 20 -o /dev/null -w '%{http_code}' \
      "${SUPABASE_URL%/}/rest/v1/$table?select=id&limit=1" -H "apikey: $SUPABASE_ANON_KEY")
    echo "$table: HTTP $code (try $try of $attempts)"
    [ "$code" = 200 ] && break
    [ "$try" -lt "$attempts" ] && sleep "$delay"
  done
  if [ "$code" != 200 ]; then
    if [ "$code" = 404 ]; then
      echo "::error::The database is up but the CRM tables are missing. Run the files in supabase/migrations in the Supabase SQL Editor."
    else
      echo "::error::The CRM database can't be reached. Open supabase.com/dashboard and restore the project if it is paused."
    fi
    exit 1
  fi
done
echo "Database is awake."
