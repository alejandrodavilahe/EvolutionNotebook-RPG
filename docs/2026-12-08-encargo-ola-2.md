# Encargo de la ola 2 del corte 2: Combate, tribu y oportunidades

Escrito el 2026-12-08 por la sesion que orquesta (`Orquestador`), al cerrar la ola 1. Una sola terminal.

- **Worktree:** `C:\Users\aleja\Work\EvolutionNotebook-RPG-w1` (el que uso Jugador; ya tiene `npm ci`)
- **Rama:** `corte2/combate`, nacida de `spike/electron` en `2e9c79c`
- **Carpeta que escribes:** `app/src/reglas/combate/` (hoy es un molde: `index.ts`)
- **Base medida ahi:** `npm run typecheck` limpio y `npm run test:reglas` con 17 archivos y 365 pruebas en
  verde.

## Que leer antes de escribir nada

1. `docs/2026-12-08-encargos-ola-1.md`, SOLO la seccion "Reglas comunes a las tres": valen igual para ti
   (donde trabajas, pruebas primero con rotura a proposito, que corres, lo que no este escrito se
   pregunta, las reglas de la forma, como entregas). Donde dice "tu carpeta" es `combate/`.
2. `docs/2026-12-07-contrato-corte-2.md` COMPLETO. La seccion 15 manda sobre las demas, y dentro de ella
   "Respuestas durante la ola 1" trae lo ultimo que se fijo.
3. `app/src/reglas/tipos.ts` (manda sobre el contrato), `comun.ts`, `aplicar.ts`, `pruebas/fabrica.ts`.
4. `app/src/reglas/catalogo/combate.ts`, `enemigos.ts`, `costos.ts`, `acciones.ts` y `jugador.ts`
   (`HITOS_DE_ACCION`).
5. Lo que ya existe y vas a usar: `jugador/index.ts` (`derivadas`) y `mundo/index.ts`
   (`alTerminarCombate`).
6. Del prototipo: `main.py:394-408` (tribu), `main.py:419-540` (combate) y `main.py:585-620`
   (oportunidades), y `core/player.py:284-303` (el golpe recibido).

## Que portas

Nueve acciones, todas en la tabla `manejadores` de `combate/index.ts`, con su `validar`:

| Accion | Fase | Regla |
|---|---|---|
| `atacar` | combate | Golpe con el dano de `derivadas`. Si el enemigo no cae, golpea de vuelta con `COMBATE.factorGolpe.atacar` |
| `disparar` | combate | Pide tener `COMBATE.arco` (`sin_arco`, en `validar`). La flecha es costo: la cobra el despachador. Dano por `COMBATE.factorDisparo`; cuenta `flechasDisparadas`; el enemigo responde con `factorGolpe.disparar` |
| `cubrir` | combate | No golpea; el enemigo pega con `factorGolpe.cubrir`. No da otra ventaja (pendiente del corte 3) |
| `huir` | combate | La energia (15) es costo. Con `COMBATE.probHuir` sale; si falla, golpe con `factorGolpe.huidaFallida` |
| `domesticar` | combate | `no_domesticable` si el enemigo no declara `seguidor`; `enemigo_fuerte` si su vida no esta por debajo de `umbralDomesticar` de su maximo. La correa es costo. Reemplaza al seguidor que hubiera, como el prototipo |
| `aprovechar` | oportunidad | Aplica la oportunidad del catalogo: botin, lo que sube, riesgo de enfermedad (por `contraer`) y los dos especiales (`tribu`, `seguidor`). Energia e items son costo |
| `ignorar` | decision, oportunidad | Vuelve a `mapa` sin gastar turno. Suceso `ignoro` |
| `donarTribu` | mapa | `no_es_miembro`, `ya_es_jefe`. La carne es costo. Suma `TRIBU.reputacionPorDonar` |
| `retarJefe` | mapa | `no_es_miembro`, `ya_es_jefe`, `reputacion_insuficiente`. Abre el combate con `abrirCombate(partida, TRIBU.jefe, 'tribu')` |

**Al vencer** (por golpe o por flecha, a cualquier enemigo, tambien al jefe): reparte el botin del
enemigo, sube `COMBATE.hambreAlVencer` de hambre, recupera flechas (`probRecuperarFlecha` por cada
disparada), da el trofeo de su familia si lo declara y no se tiene ya, y si es el jefe: `tribu.jefe`, el
hito `fue_jefe` (con `anotarHito`; el concepto lo otorga `revisarConceptos`, tu no sabes de conceptos) y
el suceso `es_jefe`.

**El golpe recibido** es `max(1, parte entera de dano del enemigo * factor - defensa)`, pasa por `danar`
con causa `{ tipo: 'enemigo', enemigo }`, y si fue mayor a `COMBATE.danoMinimoContagio` y el enemigo
declara `contagia`, se tira su probabilidad y se llama a `contraer` (compara por referencia para saber si
emites `contrajo`).

**Al terminar un combate**, por victoria, huida o domesticar: llamas a
`alTerminarCombate(partida, origen, enemigo, desenlace)` de `mundo/` ANTES de volver la fase a `mapa`. No
escribes en `Mundo` a mano. Si el jugador muere, no cambias la fase: `danar` ya la dejo en `muerto` y el
despachador agrega `murio`.

**El humo en el horizonte** (`especial: 'tribu'`): con `TRIBU.probEmboscada` abre combate con
`TRIBU.emboscador` y origen `oportunidad` (suceso `emboscada`; el origen `tribu` es el del reto al
jefe: si el contrato o `tipos.ts` dicen otra cosa, mandan ellos y me avisas); si no, entra a la tribu: `miembro`,
reputacion `TRIBU.reputacionInicial`, campamento por `otorgarCampamento(partida, TRIBU.campamentoAlUnirse)`
y etiqueta por `cambiarLugar(partida, TRIBU.lugarAlUnirse)`; suceso `tribu_union`.

**El cazador herido** (`especial: 'seguidor'`): con `CAZADOR.prob` se vuelve seguidor (`seguidor_nuevo`);
si no, `cazador_se_fue`. La Carne Asada es costo declarado en la oportunidad.

Los sucesos y sus campos ya estan en `tipos.ts` (del `combate_inicio` al `es_jefe`). `combate_inicio` lo
emite quien abre el combate: `mundo/` ya lo hace al buscar; tu lo emites en la emboscada y en `retarJefe`
(ademas de `reto_jefe`).

## Las pruebas rojas con las que arrancas

Son las del bloque "Quien orquesta" de la seccion 10 que la fase 0 dejo en "mitad":

| Defecto del prototipo | Lo que tu prueba fija |
|---|---|
| De 6 trofeos solo 2 existian como enemigo; de 5 domesticables, 3 | Vencer a un enemigo de cada familia da su trofeo (una vez); domesticar a uno de cada familia deja su seguidor. Recorre el catalogo, no escribas la lista a mano |
| La rama del jefe no repartia botin; Espiritualidad solo cuerpo a cuerpo | Vencer al jefe con `atacar` Y con `disparar` da lo mismo: botin, hambre, flechas, trofeo, `tribu.jefe` y el hito `fue_jefe` |
| Jefe y Guerrero fuera de la tabla; el duelo no fijaba su vida maxima | `retarJefe` y la emboscada abren con `abrirCombate`: `vida` y `vidaMax` salen del catalogo |
| La enfermedad dependia de una subcadena del nombre | El contagio sale de `Enemigo.contagia` y de `contraer`; un enemigo sin `contagia` no contagia nunca; el umbral es `danoMinimoContagio` |
| El combate no avanzaba ningun turno | Lo cierra quien orquesta al integrar (con `aplicar` y las piezas reales). Tu no pruebas a traves de `aplicar` |

Ademas, una prueba por cada regla de la tabla de arriba y por cada motivo de rechazo, y que cada numero
se lee del catalogo (afirma sobre `pedidos()` del azar guionizado: 0.6 de huir, 0.3 de emboscada, 0.7 del
cazador, 0.5 por flecha, la probabilidad de `contagia` y la del riesgo de cada oportunidad).

## Lo que ya se sabe y te toca cuidar

- **El orden exacto de una ronda** (quien pega primero, cuando se tira el contagio, si la flecha
  recuperada entra antes o despues del botin) se porta del prototipo. Lo que el prototipo no deje claro,
  se pregunta.
- **`validar` no revisa costo.** Disparar sin flechas, domesticar sin correa, donar sin carne, aprovechar
  sin energia o huir sin energia los rechaza el despachador. `sin_arco` si es tuyo: el arco no se gasta.
- **`ignorar` en fase `decision`** tambien es tuyo: solo vuelve a `mapa`. `viajar` es de `mundo/` y hoy
  truena si la fase `decision` no trae ni sendero ni lugar; no abras esa fase tu.
- **Dos sucesos seguidos** que la ola 1 no pudo ver: `oportunidad_aprovechada` seguido de `emboscada`, y
  `combate_inicio` con origen `oportunidad` y `tribu`. Textos ya tiene texto para ambos; que salgan con
  exactamente los campos de `CAMPOS_SUCESO`.
- **El bono del seguidor** ya lo suma `derivadas` de `jugador/` leyendo `jugador.seguidor`: tu solo
  escribes `{ id, reloj }`. Mira en `jugador/turno.ts` con que valor espera nacer `reloj`.
- **Imports:** `combate/` puede leer catalogo, `comun.ts`, `jugador/` y `mundo/`. Nadie te importa a ti
  salvo `aplicar.ts`.
- **No tocas** `integracion.test.ts`: hoy tiene un atajo que devuelve la fase a `mapa` al entrar a combate
  y una prueba de `no_implementado`. Las dos se van al integrar tu rama, y las quita quien orquesta. Mientras
  tanto esa prueba de `no_implementado` se va a poner roja en cuanto registres `atacar`: es lo esperado,
  dilo en tu entrega y no la arregles.

## Como entregas

Como en las reglas comunes: commits en `corte2/combate`, sin merge y sin push a `spike/electron`. Mandale
a `Orquestador`: el SHA, la lista de pruebas con la rotura que tumbo cada una, lo que NO hiciste y por
que, y lo que preguntaste y quedo sin respuesta. Tu encargo trae plan aprobado por el dueno (el contrato
y el plan de terminales): si usas `/ciclo`, declaralo en el paso 1 y haz los pasos 7 y 8 de tu tarea.
