# sh lauf.sh <Ausgabeordner> "<name>:<befehl>" ... -> startet Prüfungen, sobald genug Speicher frei ist; zwei gleichzeitig nur bei viel freiem Speicher
frei() { powershell -NoProfile -Command '$o=Get-CimInstance Win32_OperatingSystem;[int]([Math]::Min($o.FreePhysicalMemory/1KB,$o.FreeVirtualMemory/1KB-2500))'; }
o=$1; shift
for j in "$@"; do n=${j%%:*}; c=${j#*:}; brauch=2600; [ -n "$(jobs -r)" ] && brauch=5200
  i=0; while [ "$(frei)" -lt $brauch ] && [ $i -lt 80 ]; do sleep 5; i=$((i+1)); [ -z "$(jobs -r)" ] && brauch=2600; done
  [ $i -ge 80 ] && { echo "$n: zu wenig Speicher"; continue; }
  ( timeout 100 $c > "$o/$n.txt" 2>&1; echo "== $n Ende $?"; cut -c1-300 "$o/$n.txt" | tail -40 ) & sleep 12
done; wait
