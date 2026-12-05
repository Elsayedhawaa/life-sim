#!/bin/bash
# Test gate. Regenerates the list from disk, prints the count, refuses if it differs from a saved list (GATE_LIST), runs every file
# once, and prints ran / green / skipped / red as separate numbers. A skip is never counted as green: a file is SKIPPED when it exits 0
# and says "SKIPPED (artifact absent)" or node reports "# skipped N" with N > 0.
# Usage: tests/helpers/gate.sh [seconds budget per call, default 100]   (resumable: state in $GATE_DIR, default /tmp/gate)
cd "$(dirname "$0")/../.."
D=${GATE_DIR:-/tmp/gate}; mkdir -p $D
ls tests/*.test.js | sort > $D/disk.txt; n=$(wc -l < $D/disk.txt)
echo "test files on disk: $n"
if [ -f "${GATE_LIST:-$D/saved.txt}" ]; then s=$(wc -l < "${GATE_LIST:-$D/saved.txt}"); [ "$n" = "$s" ] || { echo "REFUSED: disk has $n, saved list has $s"; exit 2; }
else cp $D/disk.txt $D/saved.txt; fi
touch $D/green.txt $D/skipped.txt $D/red.txt
end=$((SECONDS+${1:-100}))
while read t; do
  grep -qxF "$t" $D/green.txt $D/skipped.txt $D/red.txt && continue
  [ $SECONDS -ge $end ] && break
  if timeout 120 node --test "$t" > $D/last.txt 2>&1; then
    if grep -q "SKIPPED (artifact absent)" $D/last.txt || grep -qE "^# skipped [1-9]" $D/last.txt; then echo "$t" >> $D/skipped.txt; else echo "$t" >> $D/green.txt; fi
  else echo "$t" >> $D/red.txt; fi
done < $D/saved.txt
g=$(wc -l < $D/green.txt); k=$(wc -l < $D/skipped.txt); r=$(wc -l < $D/red.txt)
echo "files $n, ran $((g+k+r)), green $g, skipped $k, red $r$([ $((g+k+r)) = $n ] && echo ' (complete)' || echo ' (INCOMPLETE, run again)')"
