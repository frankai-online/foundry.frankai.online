#!/bin/sh
set -eu
archive="${1:?archive required}"
sha_file="$archive.sha256"
test -f "$archive"
test -f "$sha_file"
# Treat the manifest path as metadata only. Check the bytes at the
# requested location, even if the original backup is still mounted.
test "$(awk 'END {print NR}' "$sha_file")" = 1
IFS= read -r line < "$sha_file"
expected=${line%% *}
test "${#expected}" = 64
case "$expected" in *[!0-9a-f]*) exit 1;; esac
name=${line#"$expected  "}
test "$name" != "$line"
test "${name##*/}" = "${archive##*/}"
actual=$(sha256sum < "$archive")
test "${actual%% *}" = "$expected"
listing=$(tar -tzf "$archive")
printf '%s\n' "$listing" | grep -Eq '(^|/)foundry[.]dump$'
echo "backup verification PASS"
