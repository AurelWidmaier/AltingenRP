# sh reihe.sh <Ausgabeordner> <Sekunden> "<name>:<befehl>" ... -> Prüfungen nacheinander, wartet geduldig auf Speicher, hört vor Ablauf der Zeit auf
o=$1; ende=$(( $(date +%s) + $2 )); shift 2
for j in "$@"; do n=${j%%:*}; c=${j#*:}; while :; do [ $(( $(date +%s) + 95 )) -gt $ende ] && { echo "$n: offen"; break; }; r=$(sh einzeln.sh $o $n $c); if [ $? -eq 3 ]; then sleep 5; else echo "$r"; break; fi; done; done
