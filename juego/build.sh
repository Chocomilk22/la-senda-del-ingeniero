#!/bin/bash
# Une los módulos de src/ en game.js (el orden importa) y comprueba la sintaxis.
set -e
cd "$(dirname "$0")"
{ echo "'use strict';"; cat src/logic_a.js src/r3_core.js src/r3_world.js src/r3_actors.js; for f in src/x_*.js; do [ -f "$f" ] && cat "$f"; done; cat src/logic_b.js; } > game.js
node --check game.js && echo "game.js listo"
