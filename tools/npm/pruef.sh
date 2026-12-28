#!/bin/sh
# Prüft alle Spielmodule auf Syntaxfehler, bevor ein Browser startet
D=$(mktemp -d); for f in "$(dirname "$0")"/../../game/js/*.js; do cp "$f" "$D/$(basename "$f" .js).mjs"; node --check "$D/$(basename "$f" .js).mjs" || exit 1; done; echo "Syntax ok"
