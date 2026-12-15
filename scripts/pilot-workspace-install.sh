#!/bin/sh
# One atomic installation of 004 plus private workspace security tests.
set -eu
cd "$(dirname "$0")/.."
if [ "$#" -ne 3 ]; then echo 'Pass founder, test owner A and test owner B UUIDs' >&2; exit 1; fi
for id in "$@"; do
 printf '%s\n' "$id" | grep -Eq '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' || { echo 'Invalid UUID' >&2; exit 1; }
done
[ "$1" != "$2" ] && [ "$1" != "$3" ] && [ "$2" != "$3" ] || { echo 'Use three distinct accounts' >&2; exit 1; }
sed '/^commit;$/d' supabase/migrations/004_pilot_workspace.sql
sed -e "s/REPLACE_FOUNDER_UUID/$1/g" -e "s/REPLACE_OWNER_A_UUID/$2/g" -e "s/REPLACE_OWNER_B_UUID/$3/g" -e 's/^begin;$/savepoint workspace_test;/' -e 's/^rollback;$/rollback to savepoint workspace_test;/' -e '/^select .* as result;$/d' supabase/tests/rls_workspace_docs.sql
printf "\nrelease savepoint workspace_test;\ncommit;\nselect 'Workspace upgrade installed; isolation and sales-consent checks passed; fixtures rolled back' as result;\n"
