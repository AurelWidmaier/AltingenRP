# sh einzeln.sh <Ausgabeordner> <name> <befehl...> -> eine Prüfung, nur bei genug freiem Speicher
o=$1; n=$2; shift 2; i=0
while :; do f=$(powershell -NoProfile -Command '$o=Get-CimInstance Win32_OperatingSystem;[int]([Math]::Min($o.FreePhysicalMemory/1KB,$o.FreeVirtualMemory/1KB-2500))'); [ "$f" -ge 2300 ] && break; i=$((i+1)); [ $i -ge 4 ] && { echo "$n: nur $f MB frei, nicht gestartet"; exit 3; }; sleep 3; done
timeout 92 "$@" > "$o/$n.txt" 2>&1; echo "== $n Ende $?"; grep -v "^\[Konsole\]" "$o/$n.txt" | cut -c1-220 | tail -${ZEILEN:-14}
