# Encargos de la ola 1 del corte 2

Escrito el 2026-12-08 por la sesion que orquesta, al cerrar la fase 0. Hay tres encargos: Jugador, Mundo y
Textos. Cada terminal lee **las reglas comunes** y despues **solo su encargo**.

## Reglas comunes a las tres

**Que leer antes de escribir nada, en este orden:**

1. `docs/2026-12-07-contrato-corte-2.md` COMPLETO. La seccion 15 manda sobre las demas.
2. `app/src/reglas/tipos.ts`: es la fuente de verdad de los tipos.
3. `app/src/reglas/comun.ts`, `app/src/reglas/aplicar.ts` y `app/src/reglas/pruebas/fabrica.ts`.
4. El catalogo, `app/src/reglas/catalogo/`: ahi estan TODOS los numeros y todos los ids.
5. Del prototipo, lo que cite tu tabla de pruebas rojas (`core/player.py`, `core/world.py`, `main.py`).

**Donde trabajas.** En tu worktree y tu rama, que ya existen y ya tienen `npm install` hecho. Escribes
SOLO en tu carpeta. No tocas `tipos.ts`, `comun.ts`, `azar.ts`, `aplicar.ts`, `partida.ts`, `catalogo/`,
`pruebas/` ni la carpeta de otra terminal. Puedes LEER todo.

**Como trabajas.** Pruebas primero, con Vitest:

1. Cada defecto de tu tabla entra como una prueba que falla.
2. Despues el codigo que la pone en verde.
3. Despues una rotura a proposito: rompes el codigo y la prueba tiene que caer **por la razon que la
   nombra**. Si cae por otra cosa (un error de tipos, una excepcion antes de la afirmacion), no cuenta.
   Anota en tu entrega que rotura tumbo cada prueba.

Prueba tus funciones **directamente**, no a traves de `aplicar`: asi no dependes de la otra pieza. Usa
`partidaDePrueba`, `conCasilla` y `azares` de `pruebas/fabrica.ts`. El azar de las pruebas es guionizado;
no escribas pruebas que dependan de lo que salga con una semilla. El guion decide el resultado y no ve la
probabilidad: para fijar que tu regla leyo el numero correcto del catalogo (0.4 y no 0.6), afirma sobre
`azares(...).mundo.pedidos()`. Si necesitas algo de otra pieza que todavia es molde, simulalo en tu prueba
(`import * as jugador from '../jugador'` y `vi.spyOn(jugador, 'derivadas')`); no esperes a la otra
terminal. `aplicar.test.ts` no depende de tu pieza: vacia las tablas de manejadores y simula los pasos, asi
que no se rompe cuando registres los tuyos, y no lo tocas. Para eso `manejadores` tiene que seguir siendo
un objeto comun (no lo congeles). `partida.test.ts` SI usa las piezas reales (`jugadorInicial`,
`generarMundo`, `actualizarVista`): puede ponerse rojo mientras tengas una a medias, y al entregar tiene
que estar verde. Tampoco lo tocas.

**Que corres.** `npm run test:reglas` (Vitest, sin ventanas) y `npm run typecheck`, dentro de `app/`. NO
corras `npm test`: abre ventanas de Electron y tres terminales a la vez se pelean el foco. En PowerShell
usa `npm.cmd`.

**Lo que no este escrito, se pregunta.** Un numero, un nombre, una regla, un suceso, un motivo de rechazo
o un dato de catalogo que te falte NO se inventa y NO se agrega: se le pide a la sesion que orquesta, por
mensaje entre sesiones (se llama `Laptop Personal`) o diciendoselo al dueno. Mientras llega la respuesta,
sigue con otra prueba. Si la respuesta cambia los tipos o el catalogo, quien orquesta hace el commit en
`spike/electron` y te avisa; tu lo traes con `git merge spike/electron`.

**Reglas de la forma que tu codigo tiene que cumplir** (contrato, secciones 3, 4 y 15):

- Nada modifica la partida que recibe: se devuelve una nueva.
- **Un manejador nunca rechaza.** Todo lo que puede impedir una jugada va en el `validar` de tu pieza. Y
  tu `validar` NO revisa nada que sea costo (energia, o items de `catalogo/costos.ts`): eso lo revisa y lo
  cobra el despachador. Un manejador tampoco resta del inventario para pagar.
- Una accion sin manejador en tu tabla `manejadores` la rechaza el despachador con `no_implementado`.
  Agregas cada accion a la tabla cuando la tengas escrita.
- Los sucesos son datos (`tipo` y parametros), nunca texto. Los que admiten variantes llevan
  `variante: azar.texto.crudo()`.
- Toda vida que se quita pasa por `danar`; toda enfermedad que se agrega, por `contraer`. `contraer`
  devuelve la misma partida si no hubo contagio: compara por referencia para saber si emites `contrajo`.
- Las coordenadas no se suman a mano: el destino de una direccion es `destinoDe` de `comun.ts`. Tener un
  item es `cuantos(...) > 0`; equipar no lo saca del inventario. Lee "Lo que corrigio la auditoria de la
  base" en la seccion 15.
- Sin `Math.random`, `Date` ni `performance`. Sin ids de items escritos a mano: se leen del catalogo. Hay
  una prueba (`limpieza.test.ts`) que lee tus archivos y falla si aparecen.

**Como entregas.** Commits en tu rama. SIN merge y SIN push a `spike/electron`: eso es de quien orquesta.
Al terminar, mandale a quien orquesta: el SHA, la lista de pruebas con la rotura que tumbo cada una, lo que
NO hiciste y por que, y lo que preguntaste y se quedo sin respuesta. Si revisaste tu propio trabajo sin
segundo lector, dilo con esas palabras: quien orquesta lo audita antes de integrar.

Tu encargo trae un plan aprobado por el dueno: es este documento y el contrato. Si usas `/ciclo`,
declaralo en el paso 1 y haz los pasos 7 y 8 de tu tarea.

---

## Terminal 1: Jugador y fabricacion

- **Worktree:** `C:\Users\aleja\Work\EvolutionNotebook-RPG-w1`
- **Rama:** `corte2/jugador`
- **Carpeta que escribes:** `app/src/reglas/jugador/` (hoy es un molde: `index.ts`)

**Que portas** (contrato, seccion 9): estadisticas derivadas, cobro de costos, relojes, enfermedades
(tambien la hipotermia), signos vitales, equipo, idear y fabricar, consumir, descansar, meditar y rituales,
hitos y conceptos, bendiciones, seguidor, y las funciones del linaje.

**Lo que tu `index.ts` tiene que seguir exportando**, con estas firmas (estan en el molde):

`manejadores` (para `descansar`, `meditar`, `ritual`, `idear`, `fabricar`, `consumir`, `equipar`),
`validar`, `iniciarTurno` (pasos 1 y 2 del turno), `cerrarTurno` (pasos 4 y 5), `costoDe`, `cobrar`,
`derivadas`, `revisarConceptos`, `jugadorInicial`, `cerrarPartida` y `comprarMutacion`.

Notas que te ahorran una pregunta:

- `costoDe` es para TODAS las acciones del juego, tambien las de mundo y combate: lee `COSTO_FIJO`,
  `COSTO_BUSCAR` (con la noche y la luz), `RECARGO_AGUA` (mover a una casilla de agua), `DESCANSO` (segun
  `nivelCampamentoAqui`), `MEJORA_CAMPAMENTO`, `CUESTA_SU_PARAMETRO` y, para `aprovechar`, la oportunidad de
  la fase. No incluye el peso del equipo. `fabricar` cuesta cero ahi: sus ingredientes los consume tu
  manejador, y que alcancen lo revisa tu `validar` (con `faltan_materiales`).
- `iniciarTurno` es quien sube `partida.turno`.
- `jugadorInicial(linaje)` da el jugador con el que nace una partida: los conceptos marcados `inicial` en
  el catalogo, las mutaciones del linaje copiadas, y vida, hambre, sed, energia y cordura en su maximo,
  que es el que da `derivadas` para ese mismo jugador (con sus mutaciones). El molde de hoy deja los
  conceptos vacios y usa los valores base.
- En `Jugador.usos`, ausente = al maximo. Nada queda equipado con cero unidades (hoy ningun equipable se
  gasta, asi que no lleva prueba).
- `no_lo_tienes` es solo de `equipar`. `consumir` y `ritual` cuestan su parametro: no tenerlo lo rechaza
  el despachador. Idear sin resultado emite `ideo_nada`. `comprarMutacion` rechaza con
  `puntos_insuficientes` o `mutacion_ya_adquirida`.
- Cocinar es 1 a 1. `equipar` sin item emite `desequipo`; con item, `equipo`. Sus rechazos: con item,
  `no_lo_tienes` o `no_es_equipo` (no es equipo o no es de esa ranura); sin item, `no_lo_tienes` si la
  ranura esta vacia. Ponerse lo que ya se trae se acepta.
- `derivadas(partida)` solo lee `partida.jugador`: saca la cuenta a una funcion interna sobre el jugador y
  usala tambien en `jugadorInicial`.
- Para `mejorarCampamento`, `costoDe` lee `MEJORA_CAMPAMENTO[nivelCampamentoAqui + 1]`; si no existe ese
  nivel, costo cero (la jugada ya la rechazo `mundo/`).
- `nuevaPartida` NO es tuya: vive en `reglas/partida.ts`.
- Tu pieza no importa `mundo/` ni `combate/`.
- Llegar a cordura 0 no hace nada en este corte.

**Tus pruebas rojas:** las 21 del bloque "Terminal 1" de la seccion 10 del contrato. Ninguna quedo cerrada
en la fase 0, salvo la mitad de datos de estas, que ya recibes en verde en `catalogo.test.ts` (las tuyas
prueban el comportamiento, no el dato):

- Lo producido se llama como dice la receta y es un item del catalogo.
- La Forja es receta con campamento 3.
- La durabilidad es un dato por item.
- Una sola tabla de mutaciones con el costo que se cobra.

---

## Terminal 2: Mundo y exploracion

- **Worktree:** `C:\Users\aleja\Work\EvolutionNotebook-RPG-w2`
- **Rama:** `corte2/mundo`
- **Carpeta que escribes:** `app/src/reglas/mundo/` (hoy es un molde: `index.ts`)

**Que portas** (contrato, seccion 9): generar el mapa, mover y lo que se ve, buscar con su tabla y su
sesgo, casillas que se agotan, minar, rellenar el odre, senderos, lugares y viajar, clima, campamento,
trampas, huerto, migraciones.

**Lo que tu `index.ts` tiene que seguir exportando**, con estas firmas (estan en el molde):

`manejadores` (para `mover`, `buscar`, `viajar`, `fundarCampamento`, `mejorarCampamento`, `colocarTrampa`,
`recogerTrampa`, `plantarHuerto`, `cosechar`), `validar`, `avanzarMundo` (paso 3 del turno), `generarMundo`,
`actualizarVista` y `alTerminarCombate`.

Notas que te ahorran una pregunta:

- **Buscar agota la casilla siempre**, tambien si abre un combate. La unica excepcion es la casilla con
  guardian: esa solo se agota al vencerlo, y eso lo hace tu `alTerminarCombate`. Lee el punto 5 de la
  seccion 15.
- Abrir un combate es `abrirCombate` de `comun.ts`, con su `origen`. Crear el campamento es
  `otorgarCampamento` de `comun.ts`, que ademas anota el hito.
- El mapa se genera con `Bioma.terreno` (porcentajes exactos) y `GENERACION_ESPECIALES` (por terreno): una
  tirada 1..100 para el terreno y otra para el especial, por casilla. `generarMundo` recibe solo la
  corriente `mundo`. La casilla de salida queda llanura, sin especial, agotada y vista.
- Al buscar: los pesos del bioma por `SESGO_TERRENO`, se tira un entero entre 1 y la suma, y se recorren
  en `ORDEN_BUSQUEDA`. Lo que rinde cada resultado esta en `RESULTADO_BUSCAR` y `CASILLA_ESPECIAL`.
- Minar pide TENER el item de `requiere`, no tener anotada su receta. Rellenar pide tener un item con
  `contenedor`: el agua turbia sube hasta la capacidad sumada y nunca baja por eso.
- Trampas y migraciones avanzan cuando `partida.turno`, ya incrementado, es par (`AVANCE_MUNDO_CADA`). El
  clima y los huertos, cada turno.
- El dano del clima pasa por `danar` con causa `clima`. El resguardo es `nivelCampamentoAqui`. Un clima de
  duracion n dana n - 1 veces: lee el comentario de `CLIMA_REGLAS`.
- `mover` usa `destinoDe`; si da `null`, el motivo es `borde_del_mapa`. `mundo.lugar` solo se escribe con
  `cambiarLugar`. Recoger una trampa da `Trampa.cantidad` del botin y la trampa no vuelve.
- En cada avance del mundo la trampa primero sube `avances` y, si ya llego al minimo y no hay presa, tira.
- `mejorarCampamento` pide estar en la casilla del campamento: `sin_campamento`, `fuera_del_campamento` o
  `campamento_al_maximo`. El clima corre en cada turno, no cada dos.
- `generarMundo` entrega la casilla de salida ya con `vista: true`; no cuenta con `actualizarVista`.
- Para los topes de hambre y sed lees `derivadas` de `jugador/`. Hoy es un molde que da los valores base;
  en tus pruebas simulalo si necesitas otro valor (la vista con un hacha, por ejemplo).
- Tu pieza no importa `combate/`. No cobras costos: los items de `colocarTrampa`, `plantarHuerto`,
  `fundarCampamento` y `mejorarCampamento` los descuenta el despachador.
- Los lugares no dan nada en este corte. Llegar a un lugar ya no borra el campamento; cambiar de bioma si.

**Tus pruebas rojas:** las 10 del bloque "Terminal 2" de la seccion 10 del contrato. De ellas, la fase 0
ya cerro la mitad de DATOS de dos, que recibes en verde en `catalogo.test.ts`:

- La tabla de busqueda es una distribucion (cada bioma suma 100 y en todos sale un enemigo). Te queda la
  mitad de comportamiento: que `buscar` tire sobre esa tabla con el sesgo del terreno.
- El Guardian de Zona esta en la tabla de enemigos. Te queda que buscar en su casilla abra ese combate.

---

## Terminal 3: Textos

- **Worktree:** `C:\Users\aleja\Work\EvolutionNotebook-RPG-w3`
- **Rama:** `corte2/textos`
- **Carpeta que escribes:** `app/src/textos/` (`es.json`, `en.json`, y lo que agregues)

**Que portas** (contrato, seccion 9): todo el espanol y el ingles: el nombre de cada id, un texto por cada
tipo de suceso (con variantes) y por cada motivo de rechazo (sin variantes), y la funcion que convierte
un suceso en texto.

Notas que te ahorran una pregunta:

- `es.json` y `en.json` ya tienen la estructura por secciones, con todas las claves creadas y vacias. La
  lista de claves que tienen que existir es `CLAVES_DE_TEXTO` (`app/src/reglas/catalogo/textos.ts`); no
  agregas ni quitas claves de esas secciones.
- **La seccion `ui` no se toca**: es la pantalla del corte 1, que tiene 20 pruebas de Playwright. No
  renombres ni borres sus claves.
- `suceso.<tipo>` es un texto o una lista de variantes, con parametros entre llaves (`{enemigo}`, `{dano}`).
  Los parametros de cada suceso y la clase de cada uno estan en `CAMPOS_SUCESO` (`tipos.ts`): un numero
  se pinta tal cual, un id se traduce con la seccion que dice la tabla (`{enemigo}` con `enemigo.<id>`),
  `lista:receta` son nombres separados por coma, y `causa` usa el texto `causa.<tipo>`, que admite el
  parametro de su causa (`{enfermedad}`, `{enemigo}` o `{clima}`). La seccion `origen` nombra los origenes
  de un combate; su redaccion es tuya, cuidando que encaje donde uses `{origen}`. Un campo de la tabla
  puede no usarse en el texto; lo que no puede es usarse uno que no este.
- `equipo` siempre trae item; quitarse algo es otro suceso, `desequipo`.
- La variante llega como un entero grande (`variante`): tu la reduces con el resto de la division entre
  el numero de variantes. `rechazo.<motivo>` es un solo texto.
- La funcion que convierte un suceso en texto vive en tu carpeta y puede importar de
  `app/src/reglas/tipos.ts` y de `app/src/reglas/catalogo/` (tipos y datos, como `CAMPOS_SUCESO`). No
  importa las piezas, `aplicar` ni React.
- Los textos del prototipo estan en `core/narrative.py`, `core/player.py:323-460` y por todo `main.py`. Los
  nombres visibles de items, enemigos, biomas, lugares, senderos y climas salen de `core/world.py` y
  `core/player.py`. Corrige las erratas ("gita", "CONTRAL", "Eregir", "Adversion").
- Si un suceso o un motivo de rechazo cambia durante la ola, quien orquesta te avisa.

**Tus pruebas rojas:** las 3 del bloque "Terminal 3" de la seccion 10, mas la mitad de contenido del
criterio 11.5: **ningun texto vacio** en ninguna seccion de ningun idioma, y que todo parametro entre
llaves de un texto de suceso exista como campo de ese suceso. La mitad de estructura (mismas claves en los
dos idiomas, una clave por id) ya esta en verde en `textos.test.ts`; ese archivo es tuyo desde ahora.
