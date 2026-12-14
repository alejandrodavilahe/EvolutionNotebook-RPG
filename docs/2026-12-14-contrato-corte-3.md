# Contrato del corte 3: la version jugable

**APROBADO por el dueno el 2026-12-14** ("VoBo"), tal como esta: las 16 decisiones de la seccion 3 van
con su recomendacion. Lo escribio la sesion que orquesta, sobre `spike/electron` en `495e1c3`. Era el
borrador 2.

El borrador 1 paso por tres revisores independientes que intentaron tumbarlo (guardado, cobertura contra
las reglas, y plan). Este borrador ya trae lo que encontraron; la seccion 12 dice que cambio. **Este
segundo borrador no tuvo segundo lector**, y a proposito: la leccion del corte 2 es que un contrato en
prosa no se cierra con mas rondas de lectura, se cierra en codigo (la puerta de la fase 0, seccion 9).

## 1. Que es el corte 3 y como se sabe que termino

Conectar las reglas del corte 2 a una pantalla real. Lo que el relevo pide: "elegir direccion en el mapa,
permadeath real, menu, opciones, guardado en la carpeta del usuario", y que "5 personas lo juegan".

**Resuelto cuando** el dueno puede abrir la app y jugar una partida completa, de la partida nueva a la
muerte, con raton, teclado y mando, en espanol o en ingles; puede cerrar y continuar donde se quedo; al
morir la partida se pierde y el linaje se conserva; y la app queda lista para darsela a cinco personas.

**Fuera:** arte y audio finales, Steam (alta, pagina, logros nuevos, demo), balance de numeros, y
conseguir o conducir a las cinco personas.

## 2. Lo que se midio antes de disenar

Cinco lectores de solo lectura, cada uno con su parte; volvieron los cinco.

- **El prototipo** tenia una sola pagina y siete estados; la unica entrada era el clic. No tenia menu,
  opciones, pausa ni idioma. El mapa era de 200 por 200 pixeles, sin memoria de lo visto, sin icono de
  campamento ni de trampas. No listaba las recetas conocidas. El boton de domesticar atendia clics y
  nunca se dibujaba.
- **La pantalla de hoy** (`App.tsx`, 139 lineas) es utileria del corte 1: no llama a las reglas. Lo que
  vale y se conserva: la hoja de 1280 por 800 que se escala (`scale.ts`), la navegacion por foco con
  flechas, cruceta y palanca (`nav.ts`), el piso de letra de 16 px de diseno, y el canal de Steam.
- **De las 20 pruebas de Playwright, 10 se rompen** al cambiar la pantalla, y son las que protegen
  `nav.ts`. Las 20 dependen de un `beforeEach` que exige el foco en el boton `buscar`.
- **Las pruebas usan hoy la carpeta real del usuario.** En cuanto exista guardado, `npm test` pisaria
  la partida de quien lo corra.
- **Vitest solo incluye `src/reglas` y `src/textos`**, en entorno `node`, sin jsdom. Una pantalla de
  React hoy no tiene donde probarse sin abrir ventanas.
- **Las reglas ya ofrecen casi todo:** `aplicar`, `validar`, `opciones`, `derivadas`, `costoDe`,
  `nuevaPartida`, `cerrarPartida`, `comprarMutacion`, `narrar`. Partida y linaje son JSON puro, con
  `version: 1` y el azar adentro.
- **`cerrarPartida` no mira si la partida esta muerta**, y una partida recien nacida ya vale 228 puntos
  (turno 1, un concepto, era 1). La mutacion mas barata cuesta 150.
- **`aplicar` puede lanzar una excepcion**, y como el azar va en la partida, repetir la jugada vuelve a
  lanzar igual.
- **El estado guarda cosas que el jugador no debe ver:** el especial de casillas no vistas y el botin de
  una trampa antes de recogerla.
- **Electron 45.6.1.** La carpeta es `app.getPath('userData')` y su nombre sale del `name` del
  `package.json`: agregar `productName` al empaquetar la cambia y deja huerfanos los guardados. El
  preload no puede usar `fs`. Ningun evento de cierre cubre el Administrador de tareas ni un corte de luz.
- **Steam arranca hoy con el id de prueba (Spacewar)** siempre que Steam este abierto: a quien pruebe le
  saldria "jugando Spacewar".
- **No hay empaquetador**, y `app/README.md` ya anota dos choques conocidos (la carpeta `dist` y los
  binarios nativos).

Riesgos que este corte hereda y NO resuelve: el Guardian de Zona mato al bot en los turnos 2, 3 y 7; en
el humo de 80 partidas al azar se muere alrededor de la jugada 90, sobre todo de sed. Son bots torpes,
pero nadie ha jugado esto con las reglas nuevas. Por eso la fase 0 incluye una pantalla cruda para que
el dueno juegue antes de construir las pantallas de verdad.

## 3. Decisiones del dueno

Cada una con lo que pasa hoy y una recomendacion. **Si no dices nada de una, va la recomendada.**

| # | Decision | Hoy | Recomendacion |
|---|---|---|---|
| 1 | Como se elige la direccion | El prototipo movia al azar | Una rosa de cuatro botones junto al mapa, y W A S D como atajo (solo en el mapa, sin panel abierto, una pulsacion por paso). Clic en la casilla vecina con el raton. La cruceta y la palanca siguen moviendo el foco |
| 2 | Abandonar una partida viva | Sin regla | Es una muerte con causa propia ("abandono"): pide confirmacion, sube la generacion, queda en los antepasados y **no da puntos**. Si diera puntos, "nueva partida, abandonar" regalaria 228 por vuelta sin jugar |
| 3 | Cordura en 0 | No pasa nada | **Se queda asi en este corte.** Darle dano es un cambio de balance: en la Era 2 la cordura baja sola en cada turno, tambien en combate, y se sumaria al hambre y la sed. Se decide despues de que juegues |
| 4 | Lugares sin contenido | Viajar a un lugar cuesta 8 de hambre, 8 de sed y 20 de energia, y no da nada | Avistar un lugar deja de abrir una decision: se narra y pone la etiqueta, sin costo extra. No pisa la etiqueta del asentamiento de la tribu. Cambia cuatro pruebas y un texto ("Deseas explorar?"), y de paso cierra un defecto anotado de `viajar` |
| 5 | Trampa de Lazo, items sin uso, Totem, Curacion, bendicion del Aguila | Existen y no sirven | Se quedan asi en este corte. Darle captura al Lazo con los numeros de la Fosa la haria mejor que la Fosa (cuesta menos y no pide concepto): es balance |
| 6 | El humo siendo ya miembro o jefe | La reputacion vuelve a 10 y el campamento se muda | No toca la reputacion ni el cargo; el campamento si se muda a esa casilla. Es la unica forma de que un miembro recupere campamento tras viajar |
| 7 | Campamento sobre trampa o huerto al unirse a la tribu | Conviven | El campamento que llega quita la trampa o el huerto de esa casilla, con su suceso |
| 8 | Reloj del seguidor recien llegado | El bufalo produce a los 9 turnos | Lo mismo que el ritual: el turno en que llega no cuenta |
| 9 | "Jefe Tribal Alpha" | Alpha en espanol (dos textos) y en ingles | "Alfa" en espanol, "Alpha" en ingles |
| 10 | Nombres sin pulir | Colina de Viento, Borde de Acantilado, Nido de Condor (lugares) y Guardian de Zona (enemigo). El contrato anterior decia "cuatro" sin nombrarlos: esta lista es mi lectura | Colina del Viento, Borde del Acantilado, Nido del Condor, Guardian de la Zona |
| 11 | Que se ve de guardianes y migraciones | El estado los trae todos | Se ven cuando su casilla ya fue vista. Una migracion que sale de lo visto deja de verse |
| 12 | Comprar mutaciones con una partida en curso | Se puede; no afecta a esa partida | Se permite, y la pantalla dice que vale desde la siguiente partida |
| 13 | Como les llega la app a las cinco personas | No hay empaquetador | Una carpeta comprimida para Windows, sin instalador, con Steam apagado y una hoja de instrucciones (Windows avisara que no reconoce el programa) |
| 14 | Audio | No hay ningun archivo | Sin audio y sin control de volumen |
| 15 | Arte | Dos retratos de Gemini, solo de referencia | Retrato e iconos del mapa en trazos simples propios, provisionales. De aqui sale la lista para el ilustrador |
| 16 | Rama | `spike/electron` | Seguir ahi; `main` no se toca |

No son decisiones, son correcciones al contrato anterior: `cubrir` si da ventaja (recibe el 40 % del
golpe; lo que no hace es atacar). Y los numeros de los sucesos siguen siendo nominales, como se decidio:
el cambio real lo muestra la pantalla comparando la partida de antes con la de despues.

## 4. La forma: cuatro capas y una sola direccion

```
electron/   disco, ventana, semilla.   No sabe de reglas.
   ^  (canal, seccion 7)
juego/      el estado de la app y el unico sitio que llama a aplicar y al guardado.
   ^
vista/      funciones puras: de una Partida, el modelo que una pantalla pinta.
   ^
pantallas/  React. Pinta el modelo y manda UNA accion por pulsacion.
```

- **Las pantallas no reciben la partida.** Ni `Partida`, ni `Jugador`, ni `Mundo`, ni como tipo: reciben
  el modelo de su vista, y de las reglas solo conocen `Accion` y los ids. Asi lo que no se ve no puede
  llegar, y ninguna pantalla puede escribir una regla. Una prueba lee los imports y lo hace cumplir.
- **La vista es lo que se prueba.** Es pura y corre en Vitest sin ventanas: ahi va el "pruebas primero"
  de cada terminal. Cada pantalla tiene su archivo de vista, y su dueno es el de la pantalla.
- **Una pulsacion, una accion.** Mientras una jugada se guarda, `juego/` ignora la siguiente. Y al
  cambiar de pantalla no se acepta entrada hasta que se suelte lo que estaba pulsado; el foco inicial de
  Decision, Oportunidad y las confirmaciones cae en la opcion que no gasta nada.
- **Se muestra despues de guardar.** Si la escritura falla, la partida en pantalla no avanza y se avisa.
- **Lo que paso en la jugada es comun.** Los sucesos de la ultima jugada viven en `juego/` y los pinta
  una pieza de la hoja comun, porque una jugada nace en una pantalla y se lee en otra (buscar abre
  combate; el golpe que mata se lee en la pantalla de muerte).
- **Si las reglas truenan, hay salida.** `juego/` atrapa la excepcion, la escribe en una bitacora en la
  carpeta del usuario y muestra un aviso; la partida queda como estaba. Una barrera hace lo mismo si
  truena una pantalla.
- **Todo texto sale de los textos**, en los dos idiomas. **Sin emojis**: los iconos son SVG propios.

Las firmas (el modelo de cada vista, el estado de `juego/`, como declara una pantalla su foco) no se
fijan aqui en prosa: son codigo de la fase 0, que compila, tiene pruebas y pasa por un revisor antes de
abrir terminales. Solo el canal de disco va escrito aqui (seccion 7).

## 5. Las pantallas

La pantalla del juego se elige por la fase de la partida. Mochila, fabricar y tribu no son fases: son
paneles, estado de la interfaz, y no se guardan.

| Pantalla | Cuando | Que muestra | Que manda |
|---|---|---|---|
| Menu | Al arrancar y al pausar | Continuar (si hay partida), Nueva partida, Linaje, Opciones, Salir; la version | Nada a las reglas |
| Mapa | fase `mapa` | Cabecera (era, generacion, dia y momento, bioma y lugar, clima, enfermedades, seguidor, bendiciones), las cinco barras, el mapa de 20 por 20 con lo visto, la rosa, las acciones de la casilla, la cronica al margen | `mover`, `buscar`, `descansar`, `fundarCampamento`, `mejorarCampamento`, `colocarTrampa`, `recogerTrampa`, `plantarHuerto`, `cosechar`, `meditar`, `ritual` |
| Panel Mochila | Desde el mapa | Inventario por paginas con el efecto de cada cosa; las cuatro ranuras con dano y defensa | `consumir`, `equipar` |
| Panel Fabricar | Desde el mapa | Elegir de 1 a 3 cosas para idear (marcando lo ya probado) y las recetas anotadas, con lo que piden y lo que falta | `idear`, `fabricar` |
| Panel Tribu | Desde el mapa, siendo miembro | Reputacion y lo que falta para retar | `donarTribu`, `retarJefe` |
| Combate | fase `combate` | El enemigo, su vida, flechas, y por opcion el golpe que da y el que recibe | `atacar`, `disparar`, `cubrir`, `huir`, `domesticar` |
| Decision | fase `decision` | El sendero, a donde lleva, lo que cuesta y que se pierde el campamento | `viajar`, `ignorar` |
| Oportunidad | fase `oportunidad` | La descripcion, el costo y el riesgo | `aprovechar`, `ignorar` |
| Muerte | fase `muerto` | La causa, el resumen y los puntos | Nada: pasa al Linaje |
| Linaje | Desde el menu y tras morir | Generacion, puntos, arte, antepasados y las cinco mutaciones | `comprarMutacion` |
| Opciones | Desde el menu | Idioma y pantalla completa | Nada |
| Aviso | Archivo ilegible, de otra version o que no se pudo leer; fallo de disco; fallo de reglas | Que paso, que se puede hacer, y un boton que abre la carpeta de guardado | Nada |

En todas las pantallas de juego: lo que paso en la ultima jugada, narrado.

**Cada boton de accion** dice su costo completo (lo de la accion mas lo que cobra el turno: peso del
equipo, y en la Era 2 la cordura), si gasta turno, y avisa cuando el hambre o la sed no alcanzan y va a
doler. Un boton que no se puede usar sigue recibiendo foco y dice por que: no se apaga con `disabled`,
porque el mando no llega a un boton apagado.

**Mando y teclado.** `nav.ts` se conserva con una sola conexion para toda la app y se le agrega: ambito
(con un panel abierto, el foco no sale del panel), foco inicial declarado por pantalla, a donde cae el
foco cuando su boton desaparece, "atras" (Escape y el boton B) y Start para el menu. Las casillas del
mapa no son botones (son del raton); la rosa si. Las listas largas se paginan.

## 6. Lo que se le agrega a las reglas

Pruebas primero. Lo de la primera tabla no cambia el resultado de ninguna jugada; lo de la segunda si.

| Lectura nueva | Para que |
|---|---|
| `prevision(partida)` en `combate/` | El golpe que da atacar y disparar, y el que entra con cada opcion. Solo el golpe: lo demas del turno lo dice el costo |
| `planDeFabricar(partida, receta)` en `jugador/` | Que ingrediente y herramienta se van a usar, que falta y cuantos usos quedan. (El borrador 1 queria meterlo en `costoDe`: cobraria dos veces) |
| `costoDelTurno(partida)` en `jugador/` | Lo fijo que cobra cerrar un turno: peso del equipo y cordura de la Era 2 |
| `yaIdeado(partida, items)` | Marcar un conjunto ya probado |
| `puntosDe(partida)` | Los puntos que da una partida |
| `leerPartida(dato)` y `leerLinaje(dato)` | Decir si un JSON cargado es `ok`, `ilegible` o de `version_desconocida`. Toleran que falte un campo opcional; revisan que los ids existan en el catalogo |
| `nombre(...)` y `efecto(...)` en `textos/` | Nombres de cosas y de estadisticas, y el efecto de un item, mutacion o bendicion armado desde el catalogo |

| Regla que cambia | De donde sale |
|---|---|
| `abandonar(partida)`: la deja en fase `muerto` con la causa nueva `abandono`; `cerrarPartida` no da puntos por ella | Decision 2 |
| `Linaje.antepasados` (opcional): los ultimos diez, con generacion, turnos, era y causa | Pantalla del linaje |
| Avistar un lugar ya no abre decision; `decision` siempre trae sendero | Decision 4 |
| El humo siendo miembro; el campamento que llega limpia la casilla; el reloj del seguidor | Decisiones 6, 7 y 8 |
| Viajar por sendero avisa con un suceso que se fueron el clima y las migraciones | Defecto anotado en el corte 2 |

## 7. Guardado y permadeath

Tres archivos en una carpeta de nombre fijo dentro de la del usuario: `partida.json`, `linaje.json` y
`opciones.json`. El nombre de la carpeta se fija en el codigo desde la fase 0, para que empaquetar no lo
cambie. Un modulo `electron/guardado.cjs` que recibe la ruta y no importa `electron`, probado en Vitest
contra una carpeta temporal.

- **Escritura:** sincrona, a un temporal de la misma carpeta, forzando a disco y renombrando, con un
  reintento corto si Windows tiene el archivo ocupado. Sincrona para que dos escrituras no se pisen y
  cerrar no se cuele a la mitad. Un fallo se devuelve como dato.
- **Leer distingue tres cosas:** no existe, existe y esta mal, y no se pudo leer. Lo que no se pudo leer
  no se trata como "no hay": se reintenta y se avisa, y no se puede pisar ni apartar.
- **Cuando:** la partida, al nacer y tras cada jugada aceptada. El linaje, al cerrar una partida y al
  comprar una mutacion. Las opciones, al cambiarlas (unas opciones ilegibles se reemplazan por las de
  fabrica).
- **La muerte y el abandono, la misma secuencia:** se escribe la partida ya en fase `muerto`; se llama a
  `cerrarPartida`; se escribe el linaje; se borra la partida.
- **Semilla e id** de cada partida los da el proceso principal. El id es un UUID.
- **Una sola instancia.** En `main.cjs`, en este orden: crear la carpeta, fijarla, pedir el candado,
  arrancar. La segunda instancia enfoca a la primera.
- **Las pruebas no tocan la carpeta real:** cada una lanza la app con su carpeta temporal, por una
  variable de entorno. Sembrar archivos ahi permite probar sin jugar.
- **Sin canal no hay juego.** Si el canal de disco no esta, la app muestra el aviso y no arranca: nunca
  juega "sin guardar". El doble en memoria solo lo inyectan las pruebas, y una misma bateria corre contra
  el doble y contra el modulo real.
- **La forma de los archivos se congela al entregar** a las cinco personas. Un segundo build no puede
  dejarlas sin linaje.
- **Hacer trampa copiando el archivo** queda sin defensa, a sabiendas.

Lo que hace el arranque, entero:

| Partida en disco | Linaje `ok` o no hay | Linaje ilegible, de otra version o sin leer |
|---|---|---|
| No hay | Menu sin Continuar | Aviso. Con ilegible u otra version se puede apartar y empezar; sin leer, solo reintentar |
| Viva | Menu con Continuar | Aviso; no se juega hasta resolver el linaje |
| Viva, y su id ya esta acreditado | Se borra (es un abandono que no termino) | Aviso |
| Muerta | Se termina de cerrar y se muestra la pantalla de muerte | Aviso; no se cierra sobre un linaje vacio |
| Ilegible o de otra version | Aviso: apartar y empezar, o salir | Aviso |
| No se pudo leer | Aviso: reintentar | Aviso |

Un temporal huerfano se borra y nunca se lee. Apartar renombra con fecha y hora, sin pisar un apartado
anterior. Si terminar de cerrar una muerte falla al escribir, no se puede empezar otra partida.

El canal:

```ts
type Leido = { estado: 'no_hay' } | { estado: 'ok'; dato: unknown }
           | { estado: 'ilegible' } | { estado: 'no_leido'; motivo: string }
type Hecho = { ok: true } | { ok: false; motivo: string }
interface Opciones { version: 1; idioma: 'es' | 'en'; pantallaCompleta: boolean }

window.guardado = {
  leer(): Promise<{ partida: Leido; linaje: Leido; opciones: Leido }>
  escribirPartida(p: Partida): Promise<Hecho>
  escribirLinaje(l: Linaje): Promise<Hecho>
  escribirOpciones(o: Opciones): Promise<Hecho>
  borrarPartida(): Promise<Hecho>
  apartar(cual: 'partida' | 'linaje'): Promise<Hecho>
}
window.sistema = {
  semilla(): Promise<{ semilla: number; id: string }>
  pantallaCompleta(activa: boolean): Promise<boolean>
  abrirCarpeta(): Promise<void>
  anotarFallo(texto: string): Promise<void>
  version(): Promise<string>
  salir(): Promise<void>
}
```

`window.steam` se queda como esta, pero Steam solo se inicia si una variable lo pide: apagado por
defecto. `window.shell` desaparece: la pantalla completa tiene un solo camino (F11 y la opcion llaman a
lo mismo y los dos la guardan). El proceso principal no sabe de versiones: entrega el JSON, y
`leerPartida` y `leerLinaje` deciden.

## 8. Los textos

- La seccion `ui` del corte 1 desaparece. Una seccion comun (nombres de las 25 acciones, de las
  estadisticas, "gasta turno", momento del dia) es de la fase 0. Cada pieza de pantalla lleva los suyos
  en dos archivos junto a su codigo, y el indice los junta solo, sin lista a mano.
- Pruebas: las mismas claves en los dos idiomas; ningun texto vacio; en pantallas las claves se escriben
  literales, y toda clave literal existe y toda clave de pantalla se usa.
- Se reemplazan las dos pruebas que hoy fijan `ui` (las 33 claves y "solo `ui` y las del catalogo").

## 9. Reparto

**Fase 0, antes de abrir las tres terminales.** Dos carriles que no se pisan:

- **0a, una terminal (Reglas):** la seccion 6 entera, en `reglas/` y `textos/`. Es pura y corre con
  `npm run test:reglas`.
- **0b, quien orquesta:** `juego/`; el enrutador y un molde vacio por pantalla en ruta fija, para que
  nadie mas toque `App.tsx`; las firmas de `vista/` en codigo con `vista/comun.ts`; la hoja comun
  (cabecera, barras, lo que paso en la jugada, boton de accion); `nav.ts` con lo de la seccion 5 y un
  banco fijo de botones donde viven sus pruebas (sustituye a las 10 que se rompen); el arnes de
  Playwright (carpeta aislada, semilla fija, arrancar en una pantalla dada); el canal declarado con su
  doble; Steam apagado por defecto; la barrera de fallos con bitacora; la seccion comun de textos y su
  indice; la configuracion de pruebas ampliada a `vista/`, `juego/` y `electron/`.
- **Y una pantalla cruda:** las acciones validas como botones planos sobre las reglas reales, con las
  barras y la narracion. Sirve para que el dueno juegue una partida entera antes de construir nada mas, y
  queda despues como herramienta de pruebas.
- **Puerta de la fase 0:** `npm test` en verde, un revisor independiente sobre el codigo, y el dueno
  jugo la pantalla cruda. Si la primera partida dura dos minutos, se sabe aqui y no con cinco personas.

**Ola 1, tres terminales**, cada una en su worktree, duena de sus carpetas y de nada mas:

| Terminal | Es duena de | Que hace |
|---|---|---|
| 1. Mapa | `pantallas/mapa/`, `vista/mapa.ts`, `tests/mapa.spec.ts` | El mapa, la rosa y W A S D, las acciones de la casilla y del campamento, la cronica al margen, los iconos |
| 2. Fases y paneles | `pantallas/combate/`, `pantallas/paneles/`, `vista/combate.ts`, `vista/paneles.ts`, sus `tests/*.spec.ts` | Combate, Decision, Oportunidad, Mochila, Fabricar y Tribu |
| 3. Electron y menus | `electron/` (lo recibe de la fase 0), `pantallas/menu/`, `vista/menu.ts`, sus `tests/*.spec.ts` | Primero: el modulo de guardado, el canal y una prueba de empaquetado (que la carpeta comprimida abra y guarde con otro usuario de Windows). Despues: Menu, Opciones, Aviso, Muerte y Linaje |

Cada pieza trae su CSS junto a su componente; las medidas comunes son de la fase 0. Cada terminal prueba
su vista en Vitest y escribe sus pruebas de Playwright, pero estas las corre solo quien orquesta, porque
abren ventanas que se pelean el foco.

**Ola 2, quien orquesta integra y audita; lo que haya que corregir vuelve a su terminal.** Las pruebas
de la seccion 10, la pasada de legibilidad, la prueba sobre la app empaquetada, la lista de piezas para
el ilustrador, y la partida a mano del dueno con mando fisico antes de armar la carpeta final.

Misma forma de trabajo: pruebas primero, rotura a proposito que caiga por su afirmacion, lo que no este
escrito se pregunta, quien audita no corrige, tres rondas como tope.

**Riesgo del plan:** el 2026-12-08 la cuenta llego a su limite con tres revisores corriendo. Si tres
terminales mas quien orquesta no caben, la ola 1 se hace de dos en dos.

## 10. Como se sabe que el corte 3 termino

Con `npm test`:

1. **La cadena de la muerte**, sobre partidas sembradas: a un golpe de morir, se muere, se ve la pantalla
   de muerte, el linaje queda acreditado, la partida borrada y la siguiente nace en la generacion 2.
   Tramos sembrados aparte para fabricar, fundar campamento y combate.
2. **Un bot que juega por la pantalla** (lee los botones vivos y pulsa) llega de partida nueva a muerte
   con varias semillas sin que nada truene ni quede una pantalla sin salida.
3. **Cerrar y continuar:** lo que se carga es igual a lo que se guardo; la jugada siguiente da el mismo
   resultado que sin haber cerrado; a medio combate se vuelve al mismo combate.
4. **El arranque, fila por fila** de la tabla de la seccion 7, con archivos sembrados: temporal huerfano,
   cero bytes, muerta sin acreditar, muerta ya acreditada, viva ya acreditada, linaje ilegible. Y matar
   el proceso despues de una jugada no la deshace.
5. **Las 25 acciones**, cada una desde una partida sembrada donde es valida: su boton existe, se alcanza
   solo con flechas desde el foco inicial, y pulsarlo la ejecuta. Y para cada una, un estado donde no es
   valida: el boton dice el motivo.
6. **Una pulsacion, una accion:** Enter, A y W sostenidas; doble clic; y la pulsacion repetida que abre
   una decision no la contesta.
7. **Legibilidad:** cada pantalla y panel en su peor caso sembrado (nombres largos, inventario lleno), a
   1280 por 800 y a 1000 por 625, en los dos idiomas: letra de 12 px efectivos o mas, ningun texto mas
   ancho que su caja, nada fuera de la hoja.
8. **Los textos casan** (seccion 8) y cada tipo de suceso tiene texto que se pinta sin llaves sueltas.
9. **Las pantallas no reciben la partida:** una prueba lee sus imports.
10. **`nav.ts`** sobre el banco fijo: foco perdido, palanca, dos mandos, mando sin mapeo, ambito de panel.
11. **La app empaquetada** abre, guarda y continua, y no inicia Steam.

Y a mano, que ninguna prueba sustituye: el dueno juega una partida completa con raton, otra con teclado
y otra con mando fisico.

## 11. Lo que no se comprobo

- No se corrio `main.py`: lo del prototipo sale de leer su codigo.
- Lo de la escritura en Windows (forzar a disco, el renombrado con antivirus) esta dicho de memoria.
- No se midio cuanto pesa una partida guardada ni cuanto tarda escribirla; se mide en la fase 0.
- `steamworks.js` se desarrollo contra Electron 24 y aqui corre el 45; nunca se ha empaquetado.
- Que tres terminales quepan en el limite de la cuenta.
- Que pasa con el foco en Chromium cuando su boton se desmonta: sale de leer `nav.ts`, no de correrlo.

## 12. Lo que cambio del borrador 1 al 2

Los tres revisores volvieron. Resistio: las capas, elegir pantalla por fase, la secuencia de la muerte en
cuatro pasos, el canal sobre Electron 45, que las 25 acciones tienen pantalla, y "mostrar despues de
guardar". No resistio, y se cambio:

- Abandonar daba puntos: se farmeaba en dos clics, y un corte dejaba una partida viva ya acreditada.
- Meter los ingredientes en `costoDe` los cobraria dos veces.
- Cordura con dano y captura para el Lazo eran balance disfrazado de renglon: salen del corte.
- El humo "sin efecto" para un miembro le quitaba su unica forma de recuperar campamento.
- "Las pantallas no importan reglas salvo tipos" no impedia nada: ahora no reciben la partida.
- Las vistas, la narracion de la jugada, el CSS, el indice de textos y las pruebas no tenian dueno.
- Un boton apagado no recibe foco con mando; un panel no retenia el foco.
- El doble disparo peligroso no es durante el guardado sino al cambiar de pantalla.
- Leer no distinguia "no existe" de "no se pudo leer": se podia pisar un linaje sano.
- Faltaba la tabla del arranque, la salida cuando las reglas truenan, apagar Steam y fijar el nombre de
  la carpeta.
- La partida completa con semilla fija seria una prueba fragil: ahora son tramos sembrados y un bot.
- La fase 0 era demasiado para una sola sesion y no tenia puerta; el empaquetado estaba al final siendo
  lo mas desconocido.
