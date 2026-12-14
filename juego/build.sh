#!/bin/bash
# Une los módulos de src/ en game.js (el orden importa) y comprueba la sintaxis.
set -e
cd "$(dirname "$0")"
{ echo "'use strict';"; cat src/logic_a.js src/r3_core.js src/r3_world.js src/r3_actors.js; for f in src/x_*.js; do [ -f "$f" ] && cat "$f"; done; cat src/logic_b.js; } > game.js
node --check game.js
# la versión de src/logic_a.js se copia a las URL de index.html (caché larga sin quedarse con archivos viejos)
V=$(grep -o "GAME_VER='[0-9.]*'" src/logic_a.js | head -1 | cut -d"'" -f2)
sed -i -E "s#src=\"(lib/three\.bundle\.js|game\.js)(\?v=[0-9.]*)?\"#src=\"\1?v=$V\"#g" index.html
# «bash build.sh prod»: versión de producción minificada (los nombres globales se conservan)
if [ "$1" = "prod" ]; then
  npx --yes terser@5 game.js --ecma 2020 --compress passes=2 --mangle --comments false -o game.min.js
  node --check game.min.js && mv game.min.js game.js
fi
echo "game.js listo ($V$([ "$1" = "prod" ] && echo ', minificado'))"
