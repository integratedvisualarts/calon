#!/bin/sh
# Emit ONE transaction containing migration 003 and both sets of RLS checks.
# Paste into SQL Editor in the existing Calon p5 DEVELOPMENT project only.
set -eu
cd "$(dirname "$0")/.."
if [ "$#" -ne 3 ]; then echo 'Pass founder, test owner A and test owner B UUIDs' >&2; exit 1; fi
for id in "$@"; do
 printf '%s\n' "$id" | grep -Eq '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' || { echo 'Invalid UUID' >&2; exit 1; }
done
[ "$1" != "$2" ] && [ "$1" != "$3" ] && [ "$2" != "$3" ] || { echo 'Use three distinct accounts' >&2; exit 1; }
# Migration and both suites commit atomically only if all assertions pass.
sed '/^commit;$/d' supabase/migrations/003_pilot_tools.sql
for test in supabase/tests/rls_signals.sql supabase/tests/rls_pilot_tools.sql; do
 sed -e "s/REPLACE_FOUNDER_UUID/$1/g" -e "s/REPLACE_OWNER_A_UUID/$2/g" -e "s/REPLACE_OWNER_B_UUID/$3/g" -e 's/^begin;$/savepoint pilot_security_check;/' -e 's/^rollback;$/rollback to savepoint pilot_security_check;/' -e '/^select .* as result;$/d' "$test"
 printf '\nrelease savepoint pilot_security_check;\n'
done
printf "\ncommit;\nselect 'Pilot tools installed; both RLS suites passed; fixtures rolled back' as result;\n"
