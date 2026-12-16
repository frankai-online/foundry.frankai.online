#!/bin/sh
# Disposable PostgreSQL container only. Refuse inherited databases and host networks.
set -eu
test "$(id -un)" = postgres
test -f /.dockerenv
test "$(ls /sys/class/net)" = lo
test -z "${DATABASE_URL:-}"
unset PGHOST PGPORT PGDATABASE PGSERVICE PGUSER PGPASSWORD
tmp=$(mktemp -d)
export PGHOST="$tmp" BACKUP_ROOT="$tmp/original" RESTORE_ROOT="$tmp/extract"
initdb -D "$tmp/db" --auth-local=trust --auth-host=reject >/dev/null
pg_ctl -D "$tmp/db" -o "-k $tmp -h ''" -l "$tmp/pg.log" -w start >/dev/null
trap 'pg_ctl -D "$tmp/db" -m fast -w stop >/dev/null' EXIT
createdb source_db
createdb destination_db
psql -X -v ON_ERROR_STOP=1 -d source_db -qc "create table synthetic(id int primary key, label text); insert into synthetic select i, md5(i::text) from generate_series(1,250) i"
fingerprint() { psql -XAt -v ON_ERROR_STOP=1 -d "$1" -c "select count(*),md5(string_agg(id::text||label,',' order by id)) from synthetic"; }
before=$(fingerprint source_db)
archive=$(DATABASE_URL=source_db sh ops/backup.sh)
sh ops/backup-verify.sh "$archive" >/dev/null
echo "Original verified"
mkdir "$tmp/moved"
cp "$archive" "$archive.sha256" "$tmp/moved/"
copy="$tmp/moved/$(basename "$archive")"
printf "\001" | dd of="$copy" bs=1 seek=4 conv=notrunc status=none
! cmp -s "$copy" "$archive" || exit 1
if sh ops/backup-verify.sh "$copy" >/dev/null 2>&1; then echo "FAIL modified copy accepted"; exit 1; fi
if DATABASE_URL=destination_db sh ops/restore.sh "$copy" >/dev/null 2>&1; then exit 1; fi
test ! -e "$RESTORE_ROOT"
echo "Modified copy rejected before extraction"
mv "$BACKUP_ROOT" "$tmp/detached"
archive="$tmp/detached/$(basename "$archive")"
cp "$archive" "$copy"
sh ops/backup-verify.sh "$copy"
DATABASE_URL=destination_db sh ops/restore.sh "$copy"
after=$(fingerprint destination_db)
test "$before" = "$after"
test "$before" = "$(fingerprint source_db)"
echo "Restored and source unchanged $after"
