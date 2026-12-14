# Contrato entre piezas del corte 2: portar las reglas

Escrito el 2026-12-07 en la laptop personal, sobre `spike/electron` @ `02e986c`. Es lo que tienen que
respetar las tres terminales del corte 2 para que su trabajo encaje sin que dos toquen lo mismo.

Las nueve decisiones de la seccion 2 las aprobo el dueno el 2026-12-07. No se reabren sin motivo nuevo.

**La seccion 15 manda sobre el resto de este documento.** La escribio quien orquesta al cerrar la fase 0
(2026-12-08): resuelve los pendientes de la seccion 13 y cambia varios tipos de las secciones 3, 5, 8 y 9.
Los bloques de codigo de esas secciones ya estan corregidos; la fuente de verdad de los tipos es
`app/src/reglas/tipos.ts`.

Este documento **corrige al relevo** (`docs/2026-12-07-relevo.md`) en dos cosas: el numero de recetas
rotas (seccion 1) y el reparto de las terminales (seccion 9). Donde digan cosas distintas, manda este.

Como leer las fuentes: `core/` esta **medido** corriendo el codigo del prototipo; `main.py` esta **leido**,
no corrido (necesita pygame y una ventana). Cada defecto de la seccion 10 dice cual de las dos.

## 1. Lo que se midio antes de disenar

- **Solo 15 de 42 recetas se pueden fabricar en el juego real.** El relevo decia 32. Las 27 que no:
  - 10 por forma. Nueve piden tres ingredientes o una clave `concept` que el codigo cuenta como
    ingrediente (`core/player.py:516-521`). La decima es la Soga de Fibra, que pide tres unidades de un
    solo item y el codigo solo acepta hasta dos (`core/player.py:517`).
  - 12 tapadas: `manual_craft` reconoce la receta solo por el par de TIPOS de ingrediente y se queda con
    la primera del diccionario (`core/player.py:512-528`). Huesos + Fibra siempre da Cuchillo Oseo; nunca
    Lanza Caza, Hacha, Pico de Hueso, Trampa de Lazo ni Flecha de Madera.
  - 2 que piden dos unidades del mismo item (Cataplasma Hematica, Te de Calendula): la pantalla no deja
    elegir dos veces el mismo, el segundo clic lo deselecciona (`main.py:629-632`).
  - 3 por dependencia: Arco Primitivo pide Soga; Filtro Ceramico y Filtro Purificador piden Carbon.
- **Sin Pico de Hueso no se mina** (`main.py:293`), y Piedra y Carbon solo salen de minar
  (`main.py:246`, `core/world.py:254-255`).
- **La Carne Asada no existe nunca.** Sus tres fuentes son inalcanzables: el huerto (receta tapada, y
  ademas no entrega el item, `core/player.py:343-345`), el bufalo seguidor (pide Correa de Cuero, tapada)
  y el botin del jefe tribal (esa rama no reparte botin, `main.py:430-437`).
- **Tres biomas dan 0 % de enemigos**: Pradera, Taiga y Bosque Templado. La busqueda siempre suma 15 a la
  tirada (`core/world.py:218-219`, llamada sin postura en `main.py:249`), asi que la tirada minima es 16
  y la banda de enemigos de esos biomas termina en 10, 15 y 12. Sus nueve enemigos no aparecen nunca,
  entre ellos Bufalo Solitario, Perro Salvaje, Lobo Gris y Oso Pardo. Ademas las bandas declaradas no
  suman 100: van de 75 (Matorral) a 130 (Selva Tropical).
- **Solo un concepto se puede descubrir** (Espiritualidad, al vencer al jefe tribal cuerpo a cuerpo,
  `main.py:435`). Trampeo y Manejo del Fuego no tienen disparador; Curacion pide un item `Agua` que no
  existe (`main.py:651`).
- **Hay dos turnos que no coinciden**: el contador del jugador (`core/player.py:172`) y el avance del
  mundo (`main.py:729`). En combate no corre ninguno.
- **Las reglas no estan repartidas por archivo.** `main.py` tiene la busqueda, el campamento, el agua, la
  tribu, el combate, el viaje, las oportunidades, el panteon, el avance del mundo, los rituales, las
  trampas y el huerto.

## 2. Decisiones del dueno (aprobadas el 2026-12-07)

| # | Decision | Como queda |
|---|---|---|
| 1 | Como se fabrica | Dos pasos, seccion 6 |
| 2 | Como se descubre cada concepto | Manejo del Fuego al tener campamento por primera vez; Trampeo al fabricar la primera Trampa de Lazo; Curacion al fabricar la primera Cataplasma Hematica; Espiritualidad al meditar por primera vez o al volverse jefe |
| 3 | La Forja | Es receta, se fabrica en campamento nivel 3 y pasa a la Era 2. Se quita el boton de campamento que hacia lo mismo |
| 4 | El mapa | El jugador elige direccion. Buscar explora la casilla donde esta y la agota. El terreno sesga lo que se encuentra. El campamento vive en una casilla. Cambiar de bioma sigue siendo un sendero que se halla |
| 5 | Como se come | Una accion `consumir` para todo lo comestible. La carne cruda se come con riesgo; se cocina en el campamento. Las medicinas son items que se guardan y se usan |
| 6 | Trofeos y seguidores | Familias declaradas en el enemigo, seccion 5. Sabertooth se quita |
| 7 | Muerte y guardado | Se guarda en cada accion aceptada. La partida se borra al morir. El linaje se acredita una sola vez por partida. El campamento ya no es punto de guardado |
| 8 | Que gasta turno | Un solo turno, seccion 7 |
| 9 | Energia y cordura en 0 | Sin energia suficiente la accion se rechaza. Llegar a cordura 0 no tiene consecuencia de regla en este corte; se decide en el corte 3 |

Dos decisiones tecnicas, tomadas por quien escribe este contrato:

- La busqueda pasa a **pesos enteros que suman 100** por bioma, con la regla de conversion de la seccion
  5. Se quitan las "posturas" (explorador, combate, extraccion): nunca se pudieron elegir.
- Las pruebas de reglas corren con **Vitest**, dependencia nueva de desarrollo. Pide Vite 6.4 o mas y
  Node 22.12, 24 o 26 en adelante (comprobado en su `package.json` el 2026-12-07). El repo usa Vite 8 y
  esta maquina tiene Node 26.13. La laptop de Bersa tiene Node 22 segun `app/README.md`: falta confirmar
  que sea 22.12 o posterior.

### Consecuencias que estas decisiones traen, para que no sorprendan

- **Habra mas de 42 recetas.** Cocinar carne, hervir agua y filtrar agua entran como recetas (hoy son
  botones sueltos), porque toda conversion de items pasa por el mismo camino.
- **Curacion se descubre pero todavia no abre nada**: ninguna receta la pide. Queda asi hasta el corte 3.
- **Llegar a un lugar (cenote, cueva) ya no borra el campamento.** El campamento esta en su casilla y solo
  se pierde al cambiar de bioma, porque el mapa se genera de nuevo.
- **Unirse a la tribu sigue dando campamento nivel 3** (`main.py:598-601`), en la casilla donde se esta, y
  cuenta como tener campamento por primera vez.
- **Fundar y mejorar el campamento no gastan turno**, igual que en el prototipo.

### Numeros provisionales que este contrato tuvo que poner

Balance no es de este corte y los numeros son los del prototipo. Pero las decisiones crean cosas que el
prototipo no tenia, y alguien tiene que escribir un numero para que las tres terminales usen el mismo.
Estos son todos; el dueno los puede cambiar con solo decirlo y viven en el catalogo, no en el codigo:

| Que | Numero provisional | Por que hace falta |
|---|---|---|
| Costo de `mover` | hambre 2, sed 2, energia 5; entrar a una casilla de agua, 4 de energia mas | Mover es accion nueva. El recargo del agua existia (`main.py:244`) |
| Costo de cada ronda de combate, de `meditar` y de `ritual` | 0 de hambre, sed y energia | En el prototipo no cobraban nada. Ahora gastan turno (el mundo avanza) pero siguen sin costo |
| Sesgo por terreno al buscar | agua duplica el peso de `agua`; bosque el de `comida`; montana el de `mineral`; se tira sobre la suma que resulte | La decision 4 lo pide y el prototipo no lo tenia |
| Mamut y manada de bufalo (migraciones) | dano 40 y vida 90, los del enemigo mas fuerte que ya existe (Oso Polar); botin de Carne Cruda y Piel como el Bufalo Solitario | El prototipo solo les puso nombre e icono (`core/world.py:306-309`) |
| Capacidad del odre | 3 de agua turbia por odre | El prototipo fijaba el agua turbia en 3 al rellenar (`main.py:266`) |
| Comer carne cruda, blanca o dura | 17 de hambre (la Carne Asada da 35), con 25 % de riesgo de Infeccion | No existia forma de comerlas |

Ojo con uno que no es nuevo pero cambia de sentido: las presas dan de 4 a 40 de Carne Cruda, pensada como
moneda de la tribu. Ahora que se come, el hambre queda facil hasta que se afine.

## 3. La forma: una funcion pura

Las reglas viven en `app/src/reglas/` y no importan React, Electron, el DOM ni el reloj.

```ts
function aplicar(partida: Partida, accion: Accion): Resultado
interface Resultado { partida: Partida; sucesos: Suceso[] }

function validar(partida: Partida, accion: Accion): MotivoRechazo | null
function opciones(partida: Partida): TipoAccion[]   // que botones tiene sentido mostrar
function derivadas(partida: Partida): Derivadas

interface Derivadas {
  dano: number; defensa: number; busqueda: number
  vidaMax: number; hambreMax: number; sedMax: number; energiaMax: number; corduraMax: number
  energiaPorTurno: number    // lo que pesa el equipo en cada turno
  abrigado: boolean
}
```

Reglas de la forma:

1. `aplicar` no modifica lo que recibe: devuelve una partida nueva.
2. **Una accion ilegal no truena.** Devuelve la misma partida, sin tocar el azar, y un solo suceso
   `{ tipo: 'rechazo', motivo }`. Los rechazos tienen UN texto por motivo, sin variantes. Una excepcion
   significa un defecto del programa, nunca una jugada.
3. **Los sucesos son datos**: un `tipo` y parametros con ids y numeros. No llevan texto para mostrar. La
   pieza de Textos los convierte a espanol o ingles.
4. La pantalla manda UNA accion por pulsacion y pinta lo que regresa. No hay reglas en la fase de dibujo.
5. Las estadisticas derivadas **se calculan, no se guardan**. En el prototipo se acumulaban en cada
   recalculo (`core/player.py:167-169`).

### La fase va dentro de la partida

```ts
type Fase =
  | { tipo: 'mapa' }
  | { tipo: 'combate'; enemigo: EnemigoId; vida: number; vidaMax: number; flechasDisparadas: number;
      origen: OrigenCombate }   // 'busqueda' | 'guardian' | 'migracion' | 'oportunidad' | 'tribu'
  | { tipo: 'decision'; sendero?: SenderoId; lugar?: LugarId }
  | { tipo: 'oportunidad'; oportunidad: OportunidadId }
  | { tipo: 'muerto'; causa: CausaMuerte }

type CausaMuerte =
  | { tipo: 'hambre' } | { tipo: 'sed' }
  | { tipo: 'enfermedad'; enfermedad: EnfermedadId }
  | { tipo: 'enemigo'; enemigo: EnemigoId }
  | { tipo: 'clima'; clima: ClimaId }
```

En el prototipo esto eran variables sueltas de `main.py` que no se guardaban (`main.py:140`, `200-202`,
`213-217`): cerrar el juego en pleno combate era un escape. Las pantallas de fabricar y de equipo NO son
fases: son estado de la interfaz.

### Un solo sitio quita vida

Todo dano pasa por una funcion comun, de quien orquesta:

```ts
function danar(partida: Partida, cantidad: number, causa: CausaMuerte): Partida
```

Junto a `danar` vive `contraer(partida, enfermedad)`, el unico sitio que agrega una enfermedad: respeta
las inmunidades de las mutaciones y no la duplica. Lo usan el golpe de un enemigo, el agua sucia, la
carrona y la hipotermia.

Si la vida llega a 0, `danar` pone la fase `muerto` con ESA causa. Gana el primer golpe que la deja en 0,
en el orden del turno de la seccion 7; lo que venga despues en ese turno ya no se aplica. Ninguna pieza
resta vida por su cuenta. En el prototipo el clima restaba vida sin revisar (`main.py:765`) y la muerte
la declaraba despues la funcion de enfermedades, que culpaba a las que el jugador tuviera o dejaba la
lista vacia (`core/player.py:243-245`).

## 4. El azar

```ts
interface EstadoAzar { mundo: number; texto: number }   // dos enteros de 32 bits, van en la partida

interface Azar {
  entero(min: number, max: number): number   // los dos incluidos
  prob(p: number): boolean
  elegir<T>(opciones: readonly T[]): T
  crudo(): number                            // entero de 32 bits sin reducir
}
```

- Generador: **mulberry32**. Su estado es un solo entero, asi que cabe en el JSON de la partida.
- **Dos corrientes.** `mundo` decide lo que pasa. `texto` solo elige variantes de redaccion. Cambiar o
  agregar un texto no cambia ninguna partida.
- Las reglas no saben cuantas variantes tiene un texto. Los sucesos que admiten variantes llevan
  `variante: number` (un `crudo()` de la corriente `texto`) y Textos lo reduce con el resto de la
  division. Los rechazos no llevan variante.
- **Prohibido en `reglas/`: `Math.random`, `Date`, `performance`.** Una prueba lee los archivos y falla
  si aparecen.
- La semilla la da Electron al nacer cada partida. Las reglas nunca leen el reloj.
- Las pruebas usan un azar guionizado (`azarGuionizado([3, 0, 1])`) que devuelve lo que se le dicta. No
  se escriben pruebas que dependan de que salga algo con cierta semilla.

Criterio: la misma semilla con las mismas acciones da la misma partida, byte por byte en JSON.

## 5. Identidad y catalogo

Cada cosa tiene un **id fijo en ASCII** con la forma `^[a-z0-9_]+$` (`cuchillo_oseo`, `bufalo_solitario`).
El nombre visible vive en los textos. Nada se compara por nombre visible ni por subcadena: en el
prototipo la enfermedad al recibir un golpe dependia de que el nombre contuviera "cobra" o "hiena"
(`core/player.py:292-297`).

**Regla del catalogo: todo lo que da un item esta declarado como dato.** Botines, plantas, minerales,
hallazgos, oportunidades, trampas, huerto, lo que rinde cada resultado de buscar y lo que rinde cada
casilla especial. Ninguna regla escribe el id de un item a mano. Asi la prueba de alcanzabilidad de la
seccion 11 se hace recorriendo datos.

```ts
type Ranura = 'cabeza' | 'cuerpo' | 'pies' | 'arma'
type Terreno = 'llanura' | 'agua' | 'bosque' | 'montana'

interface Item {
  id: ItemId
  consumo?: Consumo
  equipo?: { ranura: Ranura; dano?: number; defensa?: number; busqueda?: number;
             energiaPorTurno?: number; abriga?: boolean }
  pasivo?: Partial<Derivadas>        // vale con solo tenerlo: la Mochila de Cuero da energiaMax +50
  usos?: number                      // durabilidad por unidad: antorcha 10, cuenco de barro 15
  contenedor?: { item: ItemId; capacidad: number }   // el odre: agua turbia, 3
  sinUso?: true                      // existe y todavia no sirve para nada
}
interface Consumo {
  hambre?: number; sed?: number; vida?: number; energia?: number; cordura?: number
  cura?: EnfermedadId[]
  riesgo?: { enfermedad: EnfermedadId; prob: number }
}

interface Enemigo {
  id: EnemigoId
  dano: number; vida: number
  botin: { item: ItemId; min: number; max: number }[]
  contagia?: { enfermedad: EnfermedadId; prob: number }
  trofeo?: TrofeoId
  seguidor?: SeguidorId
}
interface Seguidor {
  id: SeguidorId
  bono?: Partial<Derivadas>
  produce?: { item: ItemId; cadaTurnos: number }
}

interface Bioma {
  id: BiomaId
  inicial?: true                     // se puede nacer aqui (los cinco de `core/world.py:141`)
  frio: boolean                      // da hipotermia sin abrigo
  terreno: { agua: number; bosque: number; montana: number }   // porcentajes EXACTOS; el resto es llanura.
                                     // Los especiales son una tabla global por terreno (seccion 15)
  busqueda: PesosBusqueda            // enteros que suman 100
  enemigos: EnemigoId[]; plantas: ItemId[]; lugares: LugarId[]
  senderos: { id: SenderoId; destino: BiomaId }[]
  climas: ClimaId[]
  mineral: ItemId; hallazgoRaro: ItemId
}
interface PesosBusqueda { enemigo: number; lugar: number; sendero: number; oportunidad: number;
                          mineral: number; comida: number; agua: number; nada: number }

interface Trampa { item: ItemId; terreno: Terreno[]; avancesMinimos: number; prob: number; botin: ItemId[]
                   cantidad: number }
```

Los demas tipos del catalogo (`Clima`, `Oportunidad`, `Mutacion`, `Enfermedad`, `Bendicion`, `Concepto`,
`Lugar`, y las tablas de costos, de casillas especiales y de resultados de buscar) los fija quien
orquesta en `tipos.ts` al transcribir el prototipo. Tres reglas para ellos: `Mutacion` lleva costo y
efecto como `Partial<Derivadas>` o una inmunidad; `Concepto` lleva `inicial` o una lista de hitos, y basta
con uno (seccion 8); `Enfermedad` lleva lo que quita por turno.

### Como se convierten las tablas de busqueda del prototipo a pesos

Se toman las bandas declaradas en `core/world.py:4-14` en el orden en que el codigo las recorre (enemigo,
lugar, oportunidad con 8, mineral, comida, agua), **sin** el +15 de la postura, y se cortan al llegar a
100. Lo que sobre hasta 100 es `nada`. La banda `lugar` se parte: la parte entera de su cuarta parte va
a `sendero` y el resto se queda en `lugar` (`core/world.py:230`). Ejemplo, Pradera: enemigo 10, lugar 9,
sendero 3, oportunidad 8, mineral 8, comida 30, agua 20, nada 12.

Al buscar, los pesos del bioma se ajustan por el terreno de la casilla (tabla `sesgoTerreno` del
catalogo, numeros provisionales de la seccion 2). Despues del ajuste ya no suman 100 y no hace falta: se
tira un entero entre 1 y la suma, y se recorren los pesos en el orden del tipo `PesosBusqueda`.

### Notas

- **Trofeo y seguidor son familias.** Varios enemigos apuntan a la misma: `lobo` cubre Lobo Gris, Lobo
  Solitario y Lobo Artico; `oso` cubre Oso Pardo, Oso Negro, Oso Polar y Oso Pardo Feroz; `zorro` es el
  Zorro Artico. Trofeos: `lobo`, `jaguar`, `bufalo`, `mamut`, `oso`, `jefe_tribal`. Seguidores:
  `perro_salvaje`, `lobo`, `zorro`, `lince`, `bufalo`, `cazador_leal` (este no viene de un enemigo, viene
  de una oportunidad).
- **Todos los enemigos estan en el catalogo**, tambien los que el prototipo escribia sueltos en `main.py`:
  Guardian de Zona (`:248`), Jefe Tribal Alpha (`:399`), Guerrero Canibal (`:595`), y los dos de las
  migraciones.
- `frio` sustituye a la lista de nombres `["Tundra", "Taiga"]` (`main.py:747`), que dejaba fuera a Picos
  Alpinos. `temp_mod` no lo leia nadie y no se porta.
- `abriga` sustituye a "defensa de 8 o mas" como abrigo contra el frio (`main.py:748`). Con un item que
  abriga equipado no se contrae hipotermia y la que se tenga se cura en el siguiente turno. En el
  prototipo el Abrigo de Invierno la curaba al fabricarlo (`core/player.py:333-334`).
- La durabilidad es **por item**, no un contador global del jugador (`core/player.py:69-70`): el
  inventario guarda cuantas unidades hay y `usos` cuantos le quedan a la unidad en uso. Al llegar a 0 se
  gasta una unidad y, si quedan mas, los usos vuelven al maximo.
- **La antorcha:** tenerla es llevarla encendida. Mientras haya una con usos, baja un uso por turno y
  quita el recargo de buscar de noche. No hay accion de encender.
- **El odre** es un contenedor. Al encontrar una fuente de agua, el agua turbia del jugador sube hasta la
  capacidad sumada de sus odres; nunca baja por eso. Se pide TENER el odre, no conocer su receta.
- Los suplentes del prototipo se nombran por lo que son: lo que da el huerto no es "Carne Asada"
  (`main.py:1025`) y lo que pesca la nasa no es "Carne Cruda" (`core/world.py:286`). Entran al catalogo
  como items propios.
- El concepto inicial `recoleccion_basica` (`core/player.py:76`) esta en el catalogo, marcado `inicial`, y
  se tiene al nacer sin hito.
- Quedan en el catalogo con `sinUso`, hasta el corte 3: Caparazon, Colmillo y Cuerno; 8 plantas; Pepita de
  Oro y Pedazo de Hielo; el Totem de Piedra; y la **Trampa de Lazo**, que se fabrica (dispara Trampeo) pero
  no se puede colocar, porque el prototipo nunca le dio captura (`core/world.py:283-286` solo conoce Fosa
  y Nasa). La bendicion Aguila (`core/player.py:160`) queda en el catalogo sin nada que la otorgue.

## 6. Fabricar

```ts
interface Receta {
  id: RecetaId
  ingredientes: { item: ItemId; cantidad: number; alternativas?: ItemId[] }[]   // de 1 a 3 tipos
  herramientas?: { cualquiera: ItemId[] }[]    // se exigen y no se gastan; gastan un uso si tienen usos
  concepto?: ConceptoId
  campamento?: 1 | 2 | 3                       // nivel minimo, y estar en su casilla
  produce: { item: ItemId; cantidad: number }[]   // puede ir vacio: la Forja no deja item
  efecto?: { tipo: 'avanzarEra' }
  hito?: HitoId                                // se anota al fabricarla
}
```

Dos acciones:

1. **`idear(items)`**: el jugador pone de 1 a 3 tipos de item, de los que tenga al menos una unidad. El
   cuaderno anota TODAS las recetas que casan con ese conjunto y cuyo concepto ya conozca. El conjunto
   queda registrado. No gasta turno ni materiales.
2. **`fabricar(receta)`**: sobre una receta ya anotada. Ahi se verifican cantidades, herramientas y
   campamento; si falta algo se rechaza con el motivo y **no se consume nada**. En el prototipo el Caldo
   gastaba los ingredientes y despues decia que faltaba el cuenco (`core/player.py:531-534`, `:433`).

Reglas:

- **Cuando casa un conjunto con una receta:** tienen el mismo numero de tipos, y cada ingrediente de la
  receta esta en el conjunto, sea por su item o por una de sus alternativas. Hervir agua pide agua turbia
  y fibra con carbon como alternativa: la revelan tanto {agua turbia, fibra} como {agua turbia, carbon}.
  Las herramientas no cuentan para el conjunto.
- Al fabricar con alternativas se gasta el item principal si alcanza; si no, la primera alternativa que
  alcance. Con `cualquiera`, se usa la primera herramienta de la lista que el jugador tenga: la lista va
  de la mas barata a la mas cara (cuenco de barro antes que el de ceramica, como en
  `core/player.py:425`).
- El **concepto decide si la receta se revela**. Herramienta y campamento solo deciden si se puede
  fabricar: una receta se puede conocer antes de tener con que hacerla.
- **Al ganar un concepto se revisan los conjuntos ya ideados** y se anotan las recetas que ahora si
  aplican, con un suceso que lo avisa. Sin esto, quien ideo Huesos + Fibra el primer turno nunca veria la
  Trampa de Fosa al aprender Trampeo.
- Lo que la receta produce entra al inventario con su propio id y **sumando**. Se acabaron los nombres que
  no casaban ("Filtro Grava" que daba "Filtros Grava", `core/player.py:363-375`) y las medicinas que se
  aplicaban al fabricarlas sin dejar item (`core/player.py:383-401`).
- Los hitos de fabricacion (`fabrico_trampa_lazo`, `fabrico_cataplasma`) son el campo `hito` de la receta:
  la regla no escribe ningun id a mano. La Forja solo se fabrica en la Era 1; despues se rechaza.
- **Conocer una receta ya no abre nada mas.** En el prototipo minar pedia tener anotado el Pico
  (`main.py:293`) y rellenar el odre pedia tener anotado el Odre (`main.py:265`). Ahora se pide TENER el
  item.

## 7. El turno

Hay **un solo turno**. Una accion gasta turno o no lo gasta; si lo gasta, pasan estas cosas, en este
orden, dentro de la misma llamada a `aplicar`. Entre parentesis, quien escribe cada paso:

1. Se cobra el peso del equipo, `energiaPorTurno` (terminal 1). Si no alcanza, la energia queda en 0: el
   peso del equipo nunca rechaza una accion.
2. Sube el contador de turnos; bajan los relojes de bendiciones y, si hay antorcha encendida, sus usos. En
   la Era 2 la cordura baja 1 por turno (terminal 1).
3. Avanza el mundo (terminal 2). Clima y huertos, cada turno; trampas y migraciones, solo en turnos
   pares, como en el prototipo (`main.py:731-733`). Se quita el avance extra de trampas que daba descansar
   con campamento (`main.py:315`).
4. El seguidor produce si le toca; las enfermedades hacen su dano, en el orden del catalogo; en bioma frio
   y sin abrigo se tira la hipotermia (terminal 1).
5. Hambre en 0 quita vida; despues, sed en 0 quita vida. Son dos golpes separados (terminal 1).

Todo dano de los pasos 3, 4 y 5 pasa por `danar` (seccion 3). Si en algun paso la fase queda en `muerto`,
los pasos siguientes no corren. Si quien mata es la accion misma (el contraataque de un enemigo), no
corre ninguno de los cinco y el contador de turnos no sube.

El peso del equipo se SUMA por pieza. En el prototipo Peto y Lanza de Obsidiana juntos cobraban 10 y no
15, porque estaban en un `if` y un `elif` (`core/player.py:179-182`).

El paso 2 arregla un defecto del prototipo, no cambia la decision 9: la antorcha y la cordura solo bajaban
con la Lanza de Obsidiana equipada, porque ese bloque quedo metido en su rama (`core/player.py:181-188`).
La cordura baja y sube como siempre; lo que no se decide en este corte es que pasa cuando llega a 0.

El dia tiene 20 turnos (dia, atardecer y noche, `core/player.py:278-282`). Buscar de noche sin antorcha
cuesta 30 % mas energia (`core/player.py:272-273`): es parte de la tabla de costos.

Los costos estan en UNA tabla del catalogo (`costos.ts`), transcrita del prototipo: buscar
(`core/player.py:266-276`), descansar segun el nivel de campamento (`core/player.py:249-264`,
`main.py:303-306`), viajar (`main.py:544`), huir (`main.py:531`), fundar el campamento (`main.py:350-355`).
Los que el prototipo no tenia estan en la tabla de provisionales de la seccion 2.

**Quien cobra.** Terminal 1 exporta `costoDe(partida, accion)`, que devuelve hambre, sed, energia e items
que cuesta ESA accion en ESE estado (con la noche, la eficiencia y el agua ya contados), y `cobrar`, que
lo descuenta. El despachador los usa para TODAS las acciones, gasten turno o no: rechaza con `sin_energia`
o `faltan_materiales` si no alcanza, y cobra antes de llamar al manejador. Ningun manejador cobra costos.
Fundar el campamento (25 de energia y 2 de Fibra) pasa por ahi aunque no gaste turno. `costoDe` NO incluye
el peso del equipo: ese es el paso 1 del turno.

**Todo item que una accion consume es costo, esta en `costos.ts` y lo descuenta el despachador.** Un
manejador nunca resta del inventario para pagar: solo agrega lo que la accion produce y mueve el estado.
La lista completa, para que nadie la lea como efecto:

| Accion | Item que consume | Fuente |
|---|---|---|
| `fundarCampamento` | Fibra 2 | `main.py:350-355` |
| `mejorarCampamento` | a nivel 2: Fibra 3 y Huesos 2; a nivel 3: Piel 3 y Fibra 2 | `main.py:361-376` |
| `colocarTrampa` | la trampa que se coloca | `main.py:1002`, `:1008` |
| `plantarHuerto` | el Huerto de Piedra | `main.py:1015` |
| `ritual(ofrenda)` | la ofrenda | `main.py:977`, `:985` |
| `disparar` | una flecha | `main.py:477` |
| `domesticar` | la Correa de Cuero | `main.py:517` |
| `donarTribu` | Carne Cruda 5 | `main.py:403-405` |
| `consumir(item)` | una unidad del item | decision 5 |

Hay dos excepciones, y son las unicas: los ingredientes de una receta, que los consume `fabricar` porque
dependen de las alternativas; y el Cazador Herido, que pide una Carne Asada dentro de `aprovechar`
(`main.py:606-607`) y va declarado en el costo de esa oportunidad en el catalogo.

| Accion | Gasta turno | Fase | Quien la escribe |
|---|---|---|---|
| `mover(direccion)` | si | mapa | terminal 2 |
| `buscar` | si | mapa | terminal 2 |
| `descansar` | si | mapa | terminal 1 |
| `meditar`, `ritual(ofrenda)` | si | mapa, en la casilla del campamento | terminal 1 |
| `viajar` (aceptar un sendero o un lugar) | si | decision | terminal 2 |
| `aprovechar` (una oportunidad) | si | oportunidad | orquestador |
| `atacar`, `disparar`, `cubrir`, `huir`, `domesticar` | si, cada ronda | combate | orquestador |
| `ignorar` | no | decision, oportunidad | orquestador |
| `idear`, `fabricar`, `consumir`, `equipar` | no | mapa | terminal 1 |
| `fundarCampamento`, `mejorarCampamento` | no | mapa | terminal 2 |
| `colocarTrampa`, `recogerTrampa`, `plantarHuerto`, `cosechar` | no | mapa | terminal 2 |
| `donarTribu`, `retarJefe` (abre un combate) | no | mapa | orquestador |

Cambia frente al prototipo: el combate ahora avanza el mundo (el veneno corre mientras se pelea); comer
miel ya no gasta turno; ignorar una oportunidad tampoco.

**Energia:** si una accion cuesta mas energia de la que hay, se rechaza con motivo `sin_energia`.
`descansar` siempre se puede en el mapa. En combate solo `huir` cuesta energia (15): sin ella no se huye,
pero atacar y cubrir cuestan 0 y el peso del equipo no rechaza, asi que nunca se queda sin jugada.

**La casilla del campamento.** Descansar da el beneficio del nivel de campamento solo estando en su
casilla; en cualquier otra se descansa a la intemperie. El resguardo contra el clima tambien exige estar
ahi. Meditar, los rituales y las recetas que piden campamento, igual. El huerto se planta mientras exista
un campamento en el bioma, como en el prototipo (`main.py:1012`); que no sea en agua es regla nueva.

**Casilla agotada.** Buscar en una casilla agotada se rechaza con `casilla_agotada` y no gasta nada.

**Encuentros en el mapa.** Buscar en una casilla con guardian abre combate con el Guardian de Zona
(`main.py:248`); la casilla solo queda agotada si se le vence, no si se huye. Buscar en una casilla donde
hay una migracion abre combate con su enemigo, este agotada o no: la migracion no es contenido de la
casilla. Las dos se ven en el mapa antes de entrar: son una eleccion del jugador.

**Lo que se ve.** Una casilla pasa a `vista` cuando queda a una distancia de 2.5 mas la eficiencia de
busqueda del jugador, la misma formula que el prototipo tenia en el dibujo (`core/ui.py:105-118`). La
calcula terminal 2 en `actualizarVista`, leyendo `derivadas`; el despachador la llama despues de cada
accion aceptada, porque equipar un hacha tambien cambia lo que se ve.

Lo que no se decide en este corte y se porta tal cual, marcado como pendiente del corte 3: llegar a
cordura 0 no hace nada; `cubrir` no da ninguna ventaja; los lugares no dan nada.

## 8. Estado, guardado y linaje

```ts
interface Partida {
  version: 1
  id: string                 // lo da Electron junto con la semilla
  turno: number
  era: 1 | 2                 // un solo campo; en el prototipo estaba duplicado en jugador y mundo
  jugador: Jugador
  mundo: Mundo
  fase: Fase
  azar: EstadoAzar
  cronica: Suceso[]          // los ultimos 5 sucesos narrables, con su variante; nunca el texto armado
}

interface Jugador {
  vida: number; hambre: number; sed: number; energia: number; cordura: number
  inventario: Partial<Record<ItemId, number>>
  usos: Partial<Record<ItemId, number>>
  equipo: Partial<Record<Ranura, ItemId>>
  enfermedades: EnfermedadId[]
  conceptos: ConceptoId[]
  hitos: HitoId[]            // cosas que pasaron por primera vez en esta partida
  conjuntosIdeados: ItemId[][]
  recetasAnotadas: RecetaId[]
  trofeos: TrofeoId[]
  seguidor?: { id: SeguidorId; reloj: number }
  bendiciones: { id: BendicionId; restan: number }[]
  tribu: { miembro: boolean; reputacion: number; jefe: boolean }
  mutaciones: MutacionId[]   // copia de las del linaje al nacer; no cambia durante la partida
}

interface Mundo {
  bioma: BiomaId
  lugar?: LugarId
  lado: number               // 20
  casillas: Casilla[]        // lado * lado, por filas
  posicion: { x: number; y: number }
  campamento?: { x: number; y: number; nivel: 1 | 2 | 3 }
  clima: { estado: 'calma' }
       | { estado: 'aviso'; clima: ClimaId; duracion: number }
       | { estado: 'activo'; clima: ClimaId; restan: number }
  migraciones: { x: number; y: number; enemigo: EnemigoId; restan: number }[]
}

interface Casilla {
  terreno: Terreno
  especial?: 'mineral' | 'planta' | 'guardian'
  vista: boolean
  agotada: boolean           // ya se busco aqui: buscar otra vez no da nada, y lo especial ya se cobro
  trampa?: { item: ItemId; avances: number; botin?: ItemId }   // avances del mundo, no turnos
  huerto?: { crecimiento: number }
}

interface Linaje {
  version: 1
  generacion: number
  puntos: number
  mutaciones: MutacionId[]
  arte: ArteId[]
  ultimaPartidaAcreditada?: string
}
```

**Hitos.** Un hito es algo que paso por primera vez: `tuvo_campamento`, `fabrico_trampa_lazo`,
`fabrico_cataplasma`, `medito`, `fue_jefe`, `llego_era_2`. La pieza que hace que pase anota el hito y nada
mas. Despues de cada accion, una sola funcion de terminal 1 (`revisarConceptos`) compara los hitos con los
disparadores del catalogo y otorga los conceptos que falten. Asi el campamento que regala la tribu tambien
enciende Manejo del Fuego, sin que la pieza de la tribu sepa de conceptos. El arte ancestral del linaje
sale de los mismos hitos al cerrar la partida, con una tabla del catalogo: `fuego` por `tuvo_campamento` o
`medito`, `mano` por `llego_era_2`, `jefe` por `fue_jefe`. Cambia un detalle: el prototipo daba `fuego`
con solo descansar, aun sin campamento (`main.py:309`; los otros, `:386` y `:434`).

Sobre el campamento: es **un solo campo**. En el prototipo `has_camp` y `camp_level` se desincronizaban
al viajar (`main.py:556`) y el campamento no estaba en ninguna casilla.

Tres funciones fuera de `aplicar`. `cerrarPartida` y `comprarMutacion` son de terminal 1; `nuevaPartida` es de
quien orquesta y vive en `reglas/partida.ts` (seccion 15):

```ts
function cerrarPartida(partida: Partida, linaje: Linaje): Linaje   // acredita puntos y arte, sube la generacion
function comprarMutacion(linaje: Linaje, mutacion: MutacionId): Linaje | MotivoRechazo
function nuevaPartida(linaje: Linaje, semilla: number, id: string): Partida
```

Reglas del guardado:

- **Las reglas no tocan el disco.** Producen y consumen `Partida` y `Linaje`. La ruta (la carpeta de datos
  del usuario) y la escritura son de la capa de Electron, que es del corte 3.
- La capa de Electron guardara la partida despues de cada accion aceptada.
- **Al morir, en este orden:** `cerrarPartida`, guardar el linaje, borrar la partida. `cerrarPartida` es
  idempotente: si `partida.id` ya es `ultimaPartidaAcreditada`, devuelve el linaje igual. Asi, cerrar el
  juego en la pantalla de muerte no duplica ni pierde puntos.
- Una partida con `version` que el programa no conoce no se abre y no se borra: se avisa.
- **Una sola tabla** para las mutaciones (costo y efecto) y para la formula de puntos. El texto del boton
  se arma con esa tabla. En el prototipo el boton decia 80 y se cobraban 600 (`main.py:1159` contra
  `:715`), y el HUD decia 10 puntos por concepto cuando se daban 25 (`main.py:874` contra `:674`).

## 9. Reparto

El relevo repartia por archivo de Python. No sirve: la mayor parte de las reglas esta en `main.py` y
varias cosas las tocarian dos terminales. El reparto es por dominio, con una regla: **cada archivo tiene
un solo dueno a la vez.**

### Antes de abrir terminales, quien orquesta deja esto en la rama

| Archivo | Que es |
|---|---|
| `app/src/reglas/tipos.ts` | Todos los tipos de este contrato y las uniones `Accion`, `Suceso`, `MotivoRechazo`, `HitoId` completas, incluidas las de combate, tribu y oportunidades |
| `app/src/reglas/azar.ts` | mulberry32, las dos corrientes y el azar guionizado, con sus pruebas |
| `app/src/reglas/comun.ts` | `danar`, `contraer` y lo que las dos piezas necesiten por igual |
| `app/src/reglas/catalogo/*.ts` | Items, recetas, enemigos, seguidores, biomas, climas, oportunidades, mutaciones, trampas, costos, casillas especiales, resultados de buscar, sesgo por terreno, arte: ids Y datos |
| `app/src/reglas/aplicar.ts` | El despachador, `validar` y `opciones` |
| `app/src/reglas/jugador/index.ts`, `mundo/index.ts` | El molde de cada pieza (abajo), ya compilando |
| `app/package.json`, config de Vitest | `npm run test:reglas`; `npm test` lo corre antes de Playwright |
| `app/src/textos/es.json`, `en.json` | La estructura por secciones (abajo), con las claves ya creadas y vacias |
| Pruebas del catalogo | Las de la seccion 11 que solo miran datos |

El catalogo, los tipos y `comun.ts` los escribe solo quien orquesta. Si una terminal necesita un dato, un
suceso, un motivo de rechazo o un hito nuevo, **lo pide**; no lo agrega.

**Lo que este contrato no fija.** Un contrato no llega a cada detalle. Lo que falte lo decide quien
orquesta al escribir `tipos.ts` y el catalogo, y lo anota aqui antes de abrir terminales. Una terminal
que se tope con un numero, un nombre o una regla que no esta escrita **no la inventa: la pregunta**.

### El molde de cada pieza

Cada pieza tiene un `index.ts` que exporta exactamente esto. Quien orquesta lo crea con la tabla de
manejadores VACIA: una accion sin manejador la rechaza el despachador con `no_implementado`, antes de
cobrar. Asi `aplicar.ts` y `tsc` pasan desde el primer dia. Al abrir la terminal, el archivo pasa a ser
suyo. Son tres moldes: `jugador/`, `mundo/` y `combate/`.

```ts
interface Azares { mundo: Azar; texto: Azar }     // las dos corrientes de la seccion 4
type Manejador = (partida: Partida, accion: Accion, azar: Azares) => Resultado

export const manejadores: Partial<Record<TipoAccion, Manejador>>
export function validar(partida: Partida, accion: Accion): MotivoRechazo | null
export function avanzarTurno(partida: Partida, azar: Azares): Resultado
```

`jugador/` exporta ademas `costoDe`, `cobrar`, `derivadas`, `revisarConceptos`, `jugadorInicial`,
`cerrarPartida` y `comprarMutacion`; en vez de `avanzarTurno` exporta `iniciarTurno` (pasos 1-2) y
`cerrarTurno` (pasos 4-5), porque el mundo avanza en medio. `mundo/` exporta `avanzarMundo` (paso 3),
`generarMundo(bioma, azar)`, que `nuevaPartida` y `viajar` usan, `actualizarVista` y `alTerminarCombate`.
`combate/` solo exporta `manejadores` y `validar`. Al
nacer se elige al azar un bioma marcado `inicial`; la casilla de salida es llanura, agotada y vista. Una pieza puede
LEER lo que la otra exporta (terminal 2 lee `derivadas`); no escribe en su carpeta.

El despachador hace, en orden: `validar` y el costo; `cobrar`; el manejador de la accion; si la accion
gasta turno y nadie murio, los cinco pasos de la seccion 7; `revisarConceptos`; `actualizarVista`. El azar se abre de `partida.azar` al entrar y se guarda de
vuelta al salir.

### Las tres terminales

| Terminal | Carpeta (unica que escribe) | Que porta |
|---|---|---|
| 1. Jugador y fabricacion | `app/src/reglas/jugador/` | Estadisticas derivadas, cobro de costos, relojes, enfermedades (tambien la hipotermia), signos vitales, equipo, idear y fabricar, consumir, descansar, meditar y rituales, hitos y conceptos, bendiciones, seguidor, y las tres funciones del linaje |
| 2. Mundo y exploracion | `app/src/reglas/mundo/` | Generar el mapa, mover y lo que se ve, buscar con su tabla y su sesgo, casillas que se agotan, minar, rellenar el odre, senderos, lugares y viajar, clima, campamento, trampas, huerto, migraciones |
| 3. Textos | `app/src/textos/` | Todo el espanol y el ingles: nombres de cada id, un texto por cada tipo de suceso (con variantes) y por cada motivo de rechazo (sin variantes), la interfaz, y la funcion que convierte un suceso en texto |

### Despues, quien orquesta

Combate, tribu, oportunidades, `ignorar` y la integracion del turno completo. Dependen de las dos primeras
piezas. Sus sucesos ya estan en la union desde el principio, para que Textos pueda cerrar sin esperarlos.

### Estructura de los textos

```text
ui.<clave>                 lo que ya tiene la pantalla del corte 1
item.<id>  receta.<id>  enemigo.<id>  bioma.<id>  lugar.<id>  clima.<id>  concepto.<id>  ...
suceso.<tipo>              un texto o una lista de variantes; parametros entre llaves
rechazo.<motivo>           un solo texto
```

## 10. Las pruebas rojas con las que arranca cada pieza

Cada renglon es un defecto del prototipo que entra primero como prueba que falla. M = medido corriendo
`core/`; L = leido en `main.py`.

### Terminal 1: jugador y fabricacion

| Defecto | Fuente | |
|---|---|---|
| La receta se reconoce por el par de tipos y gana la primera: 12 tapadas | `core/player.py:512-528` | M |
| Recetas de tres claves o con `concept` nunca casan: 9 | `core/player.py:516-521` | M |
| Una receta de un solo item que pide mas de dos unidades nunca casa: la Soga | `core/player.py:517` | M |
| No se pueden elegir dos unidades del mismo item: 2 recetas | `main.py:629-632` | L |
| Fabricar por nombre no se llama nunca y truena con las recetas de concepto | `core/player.py:544-548` | M |
| Lo producido no se llama como la receta, y Odre y Filtro Ceramico asignan en vez de sumar | `core/player.py:363-375` | M |
| Ofrendas, Huerto y Forja no producen nada; la Trampa de Lazo sube un contador que nadie lee | `core/player.py:343-345`, `:360-361` | M |
| Las medicinas se aplican al fabricarlas y no se pueden guardar | `core/player.py:383-401` | M |
| Caldo y Guiso gastan los ingredientes y luego dicen que falta el cuenco | `core/player.py:531-534`, `:433`, `:447` | M |
| Durabilidad global: un segundo cuenco pisa los usos del primero | `core/player.py:69-70`, `:353`, `:414` | M |
| Curar energia no hace nada | `core/player.py:305-311`, `:424` | M |
| La energia maxima de la Mochila no se guarda | `core/player.py:336`, `:562-591` | M |
| Trampeo y Manejo del Fuego no tienen disparador; Curacion pide `Agua` | `main.py:435`, `:651`; `core/player.py:481` | L |
| La antorcha y la cordura solo bajan con la Lanza de Obsidiana equipada | `core/player.py:181-188` | M |
| Las estadisticas derivadas se acumulan en cada recalculo (seguidor Zorro) | `core/player.py:167-169` | M |
| Hipotermia por lista de nombres de bioma (Picos Alpinos queda fuera) y abrigo por defensa | `main.py:747-748` | L |
| El seguidor Cazador Leal no da su bono | `main.py:609` contra `core/player.py:163-170` | L |
| No hay forma de comer carne cruda, blanca ni dura; la Carne Asada es inalcanzable | seccion 1 | M y L |
| La generacion nunca sube | `core/player.py:557-560`, `main.py:683-688` | L |
| Costos de mutaciones distintos entre el boton y el cobro; puntos del HUD distintos de los que se dan | `main.py:182-186`, `:690-718`, `:1159`; `:874` contra `:674` | L |
| Los puntos se pueden cobrar otra vez recargando la partida | `main.py:669-688` | L |

### Terminal 2: mundo y exploracion

| Defecto | Fuente | |
|---|---|---|
| El movimiento es al azar entre 4 direcciones | `main.py:235-239` | L |
| La tabla de busqueda no es una distribucion: 3 biomas con 0 % de enemigos | `core/world.py:218-271`, `main.py:249` | M |
| Las casillas especiales no se agotan; `searched` solo lo lee el dibujo | `main.py:242-248`, `core/ui.py:128` | L |
| Campamento en dos campos que se desincronizan, y fuera de toda casilla | `main.py:556`, `core/world.py:195` | L |
| Las migraciones se dibujan y nadie las maneja | `core/world.py:301-309` | L |
| El clima vive en variables locales y no se guarda | `main.py:213-217` | L |
| El clima quita vida sin revisar y la muerte se le achaca a las enfermedades | `main.py:765`, `:769`; `core/player.py:243-245` | L |
| Minar pide tener ANOTADO el pico, no tenerlo; rellenar el odre, igual | `main.py:293`, `:265` | L |
| Un lugar cuesta turno y campamento y no da nada (se arregla lo del campamento) | `main.py:552-556` | L |
| El Guardian de Zona esta escrito fuera de la tabla de enemigos | `main.py:248` | L |

### Terminal 3: textos

| Defecto | Fuente | |
|---|---|---|
| Mensajes en espanol mezclados con las reglas | `core/player.py:323-460`, todo `main.py` | M y L |
| Erratas: "gita", "CONTRAL", "Eregir", "Adversion" | `core/narrative.py:54`, `main.py:400`, `:1042`, `:635` | L |
| `search()` y `pass_turn()` devuelven `None` y ese `None` sale en el mensaje de viaje | `core/player.py:276`, `main.py:550` | M |

### Quien orquesta (tipos, combate, tribu, turno)

| Defecto | Fuente | |
|---|---|---|
| Dos turnos que no coinciden; el combate no avanza ninguno | `main.py:729`, `core/player.py:172` | L |
| De 6 trofeos solo 2 existen como enemigo; de 5 domesticables, 3 | `main.py:439`, `:485`, `:515` | M |
| La rama del jefe tribal no reparte botin; Espiritualidad solo se gana cuerpo a cuerpo | `main.py:430-437` contra `:483` | L |
| Jefe Tribal y Guerrero Canibal escritos fuera de la tabla; el duelo tribal no fija su vida maxima | `main.py:399`, `:595` | L |
| El estado pendiente no se guarda: salir en combate es un escape | `main.py:140`, `:200-202` | L |
| La cronica guarda el texto ya armado: cambiar de idioma la rompe | `core/player.py:471` | M |
| Con energia 0 se busca igual (el rechazo lo pone el despachador) | `core/player.py:266-276`, `:313-314` | M |
| La enfermedad al recibir un golpe depende de una subcadena del nombre (lo arregla `contraer` y el dato `contagia`) | `core/player.py:292-297` | M |
| Una misma pulsacion aplica la regla varias veces (un clic consumio 20 ofrendas). Aqui se prueba la mitad de reglas: una llamada a `aplicar` consume una | `main.py:964-988` | medido en el relevo |

### Del prototipo, pero no de este corte

Estos dos son de disco y de pantalla. No se pueden poner en rojo ni en verde sin la capa de Electron, asi
que quedan anotados para el corte 3 y **no** cuentan para la seccion 11:

- La partida no se borra al morir y las rutas de guardado son relativas (`main.py:32-49`,
  `core/player.py:82`, `:559`). Lo que si se prueba aqui es que `cerrarPartida` sea idempotente.
- Los botones de campamento se procesan en la fase de dibujo (`main.py:964-1029`).

### Lo que la fase 0 dejo cerrado (2026-12-08)

Las pruebas viven en `app/src/reglas/`. "Mitad" quiere decir que el dato o el despachador ya lo impiden y
falta la regla de la pieza.

| Defecto | Queda | Prueba |
|---|---|---|
| Dos turnos que no coinciden; el combate no avanza ninguno | mitad: un solo turno, y cada ronda de combate lo gasta. Falta verlo con las piezas reales, al integrar | `aplicar.test.ts`, "el turno" |
| De 6 trofeos solo 2 existen como enemigo; de 5 domesticables, 3 | mitad de datos: cada trofeo y cada seguidor tiene quien lo de. Falta otorgarlos (ola 2) | `catalogo.test.ts`, "cada trofeo..." y "cada seguidor..." |
| La rama del jefe no reparte botin; Espiritualidad solo cuerpo a cuerpo | mitad: el jefe tiene botin y `fue_jefe` es un hito de accion. Falta la regla (ola 2) | `catalogo.test.ts`, "el jefe tribal tiene botin..." y "cada hito lo anota algo" |
| Jefe y Guerrero fuera de la tabla; el duelo no fija su vida maxima | mitad: estan en la tabla y `abrirCombate` fija la vida maxima. Falta que `retarJefe` lo use (ola 2) | `catalogo.test.ts`, "cada lista de ids..."; `comun.test.ts`, "abrirCombate fija vida y vida maxima" |
| El estado pendiente no se guarda | cerrado por el tipo: `Fase` es un campo de `Partida`, y la partida entera es lo que se guarda | `partida.test.ts`, "pasar la partida a JSON..." |
| La cronica guarda el texto ya armado | cerrado | `aplicar.test.ts`, "la cronica guarda sucesos narrables..." |
| Con energia 0 se busca igual | mitad: el despachador rechaza con `sin_energia`. Falta que `costoDe` de la terminal 1 de el costo real | `aplicar.test.ts`, "si la energia no alcanza..." |
| La enfermedad depende de una subcadena del nombre | mitad: `contraer` y el dato `contagia`. Falta que el combate los use (ola 2) | `comun.test.ts`, "contraer" y "contagio por dato" |
| Una pulsacion aplica la regla varias veces | cerrado en reglas | `aplicar.test.ts`, "una llamada a aplicar llama al manejador una sola vez" y "se cobra exactamente..." |
| T1: lo producido se llama como la receta; la Forja; durabilidad por item; una tabla de mutaciones | mitad de datos | `catalogo.test.ts`, "recetas bien formadas" y "datos sueltos..." (ahi, "las mutaciones cuestan...") |
| T2: la tabla de busqueda es una distribucion; el Guardian esta en la tabla | mitad de datos | `catalogo.test.ts`, "11.4" y "todo enemigo del catalogo puede aparecer..." |
| T3: estructura de los textos (mismas claves, una por id) | mitad de estructura | `textos/textos.test.ts` |

Tambien quedaron en verde, de la seccion 11: 11.2 y 11.3 (sobre el catalogo), 11.4, la mitad de estructura
de 11.5, la mitad de 11.6 que no depende de las piezas, y 11.7.

## 11. Como se sabe que el corte 2 termino

Todas son pruebas automaticas que corren con `npm test`:

1. **Cada receta se puede fabricar**: con sus ingredientes, su concepto, su herramienta y su campamento,
   `idear` con su conjunto la revela y `fabricar` deja en el inventario lo que declara.
2. **Todo es alcanzable desde una partida nueva**, comprobado recorriendo el catalogo: cada ingrediente y
   cada herramienta tiene una fuente declarada, cada concepto es inicial o tiene al menos un hito que lo
   dispara, cada hito tiene una accion o una receta que lo anota, y siguiendo esas fuentes desde el inicio se llega a todas las recetas. Esta es la
   prueba que habria cazado las 27. Los items marcados `sinUso` quedan fuera.
3. **Los nombres casan**: todo id que el catalogo menciona existe; cada trofeo y cada seguidor tiene al
   menos un enemigo o una oportunidad que lo da, y ese enemigo puede aparecer (en la tabla de un bioma,
   como guardian, como migracion, en una oportunidad o en la tribu).
4. **Cada bioma suma 100** en su tabla de busqueda; con el sesgo de cada terreno ningun peso queda
   negativo; y todo enemigo de su lista puede salir.
5. **Los textos estan completos**: `es.json` y `en.json` tienen las mismas claves, y hay texto para cada
   id del catalogo, cada tipo de suceso y cada motivo de rechazo.
6. **La partida es reproducible**: misma semilla y mismas acciones dan el mismo JSON; pasar la partida a
   JSON y de vuelta no cambia nada.
7. **Las reglas estan limpias**: sin `Math.random`, `Date` ni imports de React o Electron en `reglas/`, y
   sin ids de items escritos fuera del catalogo.
8. Las pruebas rojas de la seccion 10 (sin el ultimo bloque), en verde, y cada una tumbada al menos una
   vez con una rotura a proposito (la forma de trabajo del corte 1).

## 12. Fuera de este corte

- Balance: los numeros son los del prototipo, mas los provisionales de la seccion 2.
- La pantalla: el corte 2 no cambia `App.tsx` mas que para no romperse. Conectar las reglas a la interfaz
  es el corte 3.
- Escribir en disco, el menu, las opciones.
- Dar uso a los items sin uso, a la Trampa de Lazo y al Totem; darle ventaja a `cubrir`, contenido a los
  lugares y consecuencia a la cordura en 0.
- Si el juego es divertido: lo dicen cinco personas en el corte 3.

## 13. Pendientes para quien orquesta, antes de abrir terminales

Este documento paso tres rondas de auditoria independiente (29, 18 y 11 hallazgos). Las tres encontraron
huecos del mismo tipo: una frontera entre piezas escrita en prosa que dos lectores entienden distinto. La
prosa no se puede compilar. Por eso no hubo cuarta ronda: lo que sigue se cierra en `tipos.ts`, el
catalogo y el despachador, donde el compilador y las pruebas atajan lo que la lectura no. La tabla de
items consumidos de la seccion 7 se escribio despues de la tercera ronda y **no tuvo segundo lector**.

Lo que la tercera ronda dejo anotado y hay que resolver al escribir ese codigo:

1. `sinUso` exime de tener uso, no de tener fuente ni de que su receta sea alcanzable: la receta de la
   Trampa de Lazo tiene que seguir en la prueba 11.2, porque de ella depende Trampeo.
2. "Cada ronda de combate cuesta 0" tiene una excepcion, `huir`, que cuesta 15 de energia.
3. `Bioma.terreno` como porcentajes planos pierde condiciones del prototipo: planta solo en bosque,
   guardian nunca en agua, la montana sale de `mineral_chance`, y `roll < n` da n-1 por ciento
   (`core/world.py:168-188`).
4. `Trampa.turnosMinimos` y `Casilla.trampa.turnos` cuentan avances del mundo (uno cada dos turnos), no
   turnos.
5. Tras vencer al guardian o a una migracion: quien agota la casilla y quien quita la migracion de la
   lista. `Fase.combate` no guarda de donde vino el combate; probablemente necesita un campo `origen`.
6. `generarMundo`: tipo de retorno, si recibe una corriente o las dos, la posicion de salida, y que
   `nuevaPartida` llame a `actualizarVista`.
7. Los nombres de las dos mitades del `avanzarTurno` de `jugador/`.
8. Una tabla de datos que diga que accion anota cada hito de accion (`medito`, `fue_jefe`,
   `tuvo_campamento`), para que la prueba 11.2 la pueda recorrer.
9. Si el `validar` de la seccion 3 incluye el chequeo de costo, y que hace el despachador si un manejador
   rechaza despues de cobrar (lo natural: validar todo antes de cobrar, y que un manejador no rechace).
10. Hay un import circular entre `jugador/` y `mundo/` (`nuevaPartida` usa `generarMundo`;
    `actualizarVista` lee `derivadas`). Es solo de funciones y compila, pero conviene que `nuevaPartida`
    viva en `aplicar.ts` o reciba el mundo ya generado.

## 14. Lo que no se comprobo

- `main.py` no se corrio: todo lo marcado L es por lectura.
- `core/ui.py` no se leyo entero: solo las lineas 71-137. Ya salieron de ahi dos reglas escondidas en el
  dibujo (la niebla y el uso de `searched`); puede haber mas.
- El clic que se repite y las muertes del bot ante el Guardian vienen del relevo y no se volvieron a medir.
- La alcanzabilidad de las 15 recetas que si funcionan esta razonada sobre el codigo, no jugada.
- La version exacta de Node en la laptop de Bersa.

## 15. Lo que quedo fijado en la fase 0 (2026-12-08)

Lo escribio quien orquesta al construir la base, despues de pasar el diseno por un refutador independiente
(19 puntos: 15 se sostuvieron, 2 no y 2 estaban mal planteados; los cuatro se corrigieron antes de
escribir codigo). Aprobado por el dueno el 2026-12-07. Donde esta seccion y otra digan cosas distintas,
manda esta; y donde esta seccion y el codigo digan cosas distintas, manda `tipos.ts` y se corrige aqui.

### Los 10 pendientes de la seccion 13

1. **`sinUso`.** Solo exime de tener un uso. Todo item, con marca o sin ella, tiene que tener una fuente, y
   toda receta entra en la prueba 11.2. Cada fuente lleva su **requisito**: lo que se mina pide tener el
   pico, el agua turbia pide tener un contenedor, el botin de una trampa pide la trampa. Hay una prueba
   nueva en los dos sentidos: un item sin la marca tiene al menos un uso en el catalogo, y un item con la
   marca de verdad no lo tiene. Fuentes y usos se calculan recorriendo datos, en `catalogo/alcance.ts`.
2. **Costo de combate.** `atacar`, `disparar`, `cubrir` y `domesticar` cuestan 0 de hambre, sed y energia;
   `huir` cuesta 15 de energia. La flecha y la correa son costo en items, en `costos.ts`.
3. **Terreno.** `Bioma.terreno` guarda los porcentajes exactos de agua, bosque y montana, ya con la
   conversion de `roll < n` (agua = `water_chance` - 1; bosque = 15, o 14 en el Erial; montana =
   `mineral_chance`). Los especiales no dependen del bioma sino del terreno, por el `elif` encadenado de
   `core/world.py:179-188`, y van en la tabla global `GENERACION_ESPECIALES`: llanura y montana, mineral 4 y
   guardian **7**; bosque, mineral 4, planta 5 y guardian 2; agua, mineral 4. El guardian no era 2 % como
   se leia: en llanura y montana entra tambien por la rama donde la planta no aplica.
4. **Trampas.** `Trampa.avancesMinimos` y `Casilla.trampa.avances` cuentan avances del mundo (uno cada dos
   turnos). Valen 10, con probabilidad 0.4. Trampas y migraciones avanzan cuando el turno, ya incrementado
   por `iniciarTurno`, es par; el clima y los huertos, en cada turno.
5. **Origen del combate.** `Fase.combate` lleva `origen`. **Buscar agota la casilla siempre**, tambien si
   abre un combate (decision 4), con una sola excepcion: la casilla con guardian, que solo se agota al
   vencerlo. Regla general: guardian vivo = `especial: 'guardian'` y no agotada. Al terminar un combate,
   `combate/` llama a `alTerminarCombate(partida, origen, enemigo, desenlace)` de `mundo/` ANTES de volver
   la fase a `mapa`, con desenlace `victoria`, `huida` o `domesticado`. Esa funcion es la unica que decide
   que le pasa al mapa: victoria sobre un guardian agota la casilla; victoria o domesticar en una migracion
   la quita de la lista (la primera de esa casilla con ese enemigo; si ya expiro, no hace nada).
6. **`generarMundo(bioma, azar: Azar): Mundo`.** Recibe solo la corriente `mundo` y devuelve un mundo
   completo: lado 20, posicion en el centro (10, 10), la casilla de salida llanura, **sin especial**,
   agotada y vista, clima en calma, sin campamento ni migraciones. La partida nace en el **turno 1**. El
   bioma inicial lo elige `nuevaPartida` con la corriente `mundo`. De la semilla salen los dos enteros con
   `sembrar` (`azar.ts`). `nuevaPartida` llama a `actualizarVista`.
7. **Nombres del turno.** `iniciarTurno` (pasos 1-2) y `cerrarTurno` (pasos 4-5) en `jugador/`;
   `avanzarMundo` (paso 3) en `mundo/`. Los tres con la firma `(partida, azar: Azares) => Resultado`.
8. **Hitos.** Los hitos de receta viven SOLO en `Receta.hito`. La tabla `HITOS_DE_ACCION` lleva los demas:
   `tuvo_campamento` (fundar, o la oportunidad del humo), `medito` (meditar) y `fue_jefe` (vencer al jefe).
   Una prueba impide que un hito aparezca en los dos lados. `tuvo_campamento` tiene un solo escritor:
   `otorgarCampamento` de `comun.ts`.
9. **Validar y costo.** Orden del despachador: la fase; que la accion ya tenga manejador (si no,
   `no_implementado`); el `validar` de la pieza; el costo (`sin_energia`, `faltan_materiales`); `cobrar`; el
   manejador. **El `validar` de una pieza no revisa nada que sea costo**: disparar sin flechas, domesticar
   sin correa o donar sin carne salen con `faltan_materiales`, del despachador. **Un manejador nunca
   rechaza**: si devuelve un suceso `rechazo` despues de cobrar, el despachador truena. El `validar` publico
   de la seccion 3 hace todo lo anterior. Hambre y sed nunca rechazan: se quedan en 0.
10. **Import circular.** `nuevaPartida` vive en `reglas/partida.ts`: llama a `jugadorInicial(linaje)` de
    `jugador/` y a `generarMundo` de `mundo/`. Quien importa a quien, y una prueba lo vigila:
    `catalogo/` y `azar.ts` no importan a nadie de arriba; `comun.ts` importa el catalogo; `jugador/` importa
    catalogo y comun; `mundo/` ademas puede leer `jugador/`; `combate/` puede leer `jugador/` y `mundo/`.

### Lo que el plan de terminales agrego

- **`combate/`** es el tercer molde: `atacar`, `disparar`, `cubrir`, `huir`, `domesticar`, `aprovechar`,
  `ignorar`, `donarTribu` y `retarJefe`. No tiene paso propio en el turno. No escribe en `Mundo` a mano.
- **La fabrica de pruebas** (`reglas/pruebas/fabrica.ts`): `partidaDePrueba(cambios?)` da una partida
  valida y siempre igual (mapa plano de llanura, todo visto y nada agotado, pradera, turno 1) y mezcla los
  cambios en profundidad; `conCasilla` cambia una casilla; `azares(mundo, texto?)` da las dos corrientes
  guionizadas. Sin guion de texto, la corriente `texto` da siempre 0.
- **Valores neutros de los moldes.** `costoDe` da costo cero; `cobrar`, `revisarConceptos`,
  `actualizarVista`, `iniciarTurno`, `cerrarTurno`, `avanzarMundo` y `alTerminarCombate` devuelven la
  partida igual; `derivadas` da los valores base; `generarMundo` un mapa plano de llanura; `validar`, `null`.
  Para probar algo que depende de otra pieza (lo que se ve con un hacha equipada), la terminal simula esa
  funcion en su prueba; no espera a la otra.

### `comun.ts`: lo que dos piezas usan por igual

`danar` y `contraer` (seccion 3); `cuantos`, `darItems`, `quitarItems`; `cambiarEstadistica(partida, cual,
cantidad, tope)`, que recibe el tope por parametro porque `comun.ts` no importa `jugador/` (y no sirve para
bajar la vida); `anotarHito`; `dentro`, `indice` (truena fuera del mapa), `destinoDe(partida, direccion)`,
`casillaEn`, `casillaActual`, `cambiarCasillaActual`; `nivelCampamentoAqui`, que da 0 fuera de la casilla
del campamento; `otorgarCampamento(partida, nivel)`, el unico sitio que crea un campamento;
`cambiarLugar(partida, lugar)`, el unico sitio que escribe `mundo.lugar`; `abrirCombate(partida, enemigo,
origen)`, el unico sitio que abre un combate; `momentoDelDia`.

`contraer` devuelve LA MISMA partida si no hubo contagio: quien llama lo sabe comparando por referencia y
entonces emite el suceso `contrajo`. El suceso `murio` lo agrega el despachador, no quien llama a `danar`.

### Decisiones de catalogo que el contrato no fijaba

- **Mutaciones:** el costo es el que el prototipo cobraba (150, 300, 450, 250, 600), no el del texto.
- **Agua:** `agua_turbia` y `agua_limpia`. Beber limpia da 40 de sed; turbia, 40 con 35 % de disenteria.
  Hervir pide campamento nivel 1 y gasta fibra antes que carbon (el prototipo lo hacia al reves). Filtrar
  con grava gasta un filtro; filtrar con filtro usa primero el purificador permanente y despues el
  ceramico, como el prototipo. El Filtro de Grava da 3 unidades. **El odre nace vacio.** Idear {agua turbia}
  revela filtrar; el filtro es herramienta y no cuenta para el conjunto.
- **Cocinar:** receta con campamento nivel 1; gasta primero carne cruda y despues blanca, dura o pescado.
- **Flechas:** un solo item, `flecha`; las dos recetas dan 5.
- **Huerto y nasa:** `cosecha_huerto` alimenta como la Carne Asada; `pescado` se come y se cocina como la
  carne cruda.
- **Abrigo:** `abriga` lo llevan las tres piezas de cuerpo, tambien el Peto Escamoso, porque en el
  prototipo abrigaba toda defensa de 8 o mas. Cambia un detalle: casco y botas juntos ya no abrigan.
- **La antorcha** es el dato `COSTO_BUSCAR.luz`. El arco es el dato `COMBATE.arco`: disparar pide tenerlo.
- **Combate y tribu:** una tabla (`catalogo/combate.ts`) con los multiplicadores del golpe recibido (1.0,
  0.8, 0.4 y 0.75), el del disparo (1.5), la probabilidad de huir (0.6), el umbral de domesticar (40 % de
  la vida), la flecha recuperada (0.5), el dano minimo para contagiar (mas de 4), el hambre al vencer (15)
  y los numeros de la tribu (reputacion 10, +15 por donar, 100 para retar, emboscada 0.3, cazador 0.7).
- **El jefe tribal reparte su botin** y vencerlo anota `fue_jefe` sea cuerpo a cuerpo o con arco.
- **La bendicion del aguila** queda sin numero y sin ofrenda: el prototipo no le dio ninguno.
- **Sucesos y motivos de rechazo:** las listas completas estan en `tipos.ts` (`TIPOS_SUCESO`, 77;
  `MOTIVOS_RECHAZO`, 32). Los que entran a la cronica son `SUCESOS_NARRABLES`.
- **Textos:** una seccion por clase de id (`item`, `receta`, `enemigo`, `bioma`, `lugar`, `sendero`,
  `clima`, `oportunidad`, `enfermedad`, `concepto`, `trofeo`, `seguidor`, `bendicion`, `mutacion`, `arte`,
  `terreno`, `ranura`, `direccion`, `causa`, `origen`, `suceso`, `rechazo`) mas `ui`. La lista de claves que tienen que existir
  es `CLAVES_DE_TEXTO` (`catalogo/textos.ts`).

### Lo que corrigio la auditoria de la base (ronda 1, 2026-12-08)

Dos revisores independientes leyeron la base contra este contrato y contra el prototipo. El despachador,
`comun.ts`, el azar y la transcripcion del catalogo se sostuvieron. Lo que no estaba escrito, y que dos
terminales habrian resuelto cada una a su modo, queda fijado asi:

- **Direcciones.** La fila `y = 0` es el norte. `DELTA_DIRECCION` (`catalogo/mundo.ts`) da el paso de cada
  direccion (norte `dy -1`, sur `dy +1`, este `dx +1`, oeste `dx -1`), y `destinoDe(partida, direccion)` de
  `comun.ts` da la casilla destino, o `null` en el borde. `mover` hacia el borde se rechaza con
  `borde_del_mapa`.
  Nadie suma o resta coordenadas a mano.
- **Tener y equipar.** Tener un item es tener al menos una unidad en `inventario`. Equipar NO lo saca del
  inventario: `equipo` solo dice cual de los que se tienen esta puesto. Si la ultima unidad de un item
  equipado se gasta, `jugador/` lo quita tambien de `equipo`. Toda regla que diga "pide tener" (el pico
  para minar, el arco para disparar, el contenedor para rellenar) se contesta con `cuantos`.
- **Usos.** En `Jugador.usos`, un item ausente esta al maximo de su catalogo.
- **Lugar.** `mundo.lugar` es una etiqueta: la ponen `viajar` y la tribu al unirse, no cambia al mover y se borra al cambiar de
  bioma. Solo la escribe `cambiarLugar`.
- **Clima.** El clima corre en CADA turno (no cada dos, como trampas y migraciones). El turno en que pasa
  de aviso a activo no dana; despues `restan` baja 1 por turno y dana solo si no llego a 0. Un clima de duracion n dana n - 1 veces, como en el prototipo.
- **Trampas.** Recoger da `Trampa.cantidad` (1) del botin y la trampa NO vuelve al inventario. Los sucesos
  de trampa llevan el campo `trampa`.
- **Vencer.** Vencer a cualquier enemigo, tambien al jefe tribal y por cualquier medio, reparte su botin,
  sube 15 de hambre y recupera flechas. La Manada de Bufalos da el trofeo `bufalo`.
- **Cocinar** es 1 a 1: una carne, una Carne Asada.
- **Costos.** Una accion que no aparece en ninguna tabla de `catalogo/costos.ts` cuesta cero de todo. Son
  siete: `idear`, `fabricar`, `equipar`, `recogerTrampa`, `cosechar`, `ignorar` y `retarJefe`.
- **Motivos.** `no_lo_tienes` es SOLO de `equipar`: `consumir`, `ritual` y `colocarTrampa` cuestan su
  parametro, y no tenerlo lo rechaza el despachador con `faltan_materiales`. `comprarMutacion` (que va por
  fuera de `aplicar`) rechaza con `puntos_insuficientes` o `mutacion_ya_adquirida`.
- **Idear sin resultado** emite el suceso `ideo_nada`. Idear nunca gasta turno ni materiales, salga algo
  o no.
- **Listas cerradas en `tipos.ts`:** `ORIGENES_COMBATE`, `TIPOS_CAUSA_MUERTE` y el tipo `Desenlace`.
- **`CAMPOS_SUCESO`** (`tipos.ts`) dice, por cada suceso, de que clase es cada campo: un numero, la
  variante, la causa de muerte, o un id que se traduce con una seccion de los textos. El compilador obliga
  a que tenga exactamente los campos de cada suceso (salvo en los sucesos sin campos, donde no detecta uno
  de mas). Es de donde Textos saca los parametros.
- **`pedidos()`** del azar guionizado devuelve lo que se le pidio, en orden. El guion decide el resultado
  y por eso no ve la probabilidad: una prueba que quiera fijar que la regla leyo 0.4 y no 0.6 lo afirma
  sobre `pedidos()`.
- **`opciones`** valida enteras las acciones sin parametros. Las que llevan parametro (mover, idear,
  fabricar...) aparecen en cuanto su pieza las tiene escritas: que parametros son validos se pregunta con
  `validar` y la accion completa.
- **`momentoDelDia`**: la posicion 0 del ciclo (turnos 20, 40...) es noche.

### Lo que corrigio la ronda 2 (2026-12-08)

Un tercer revisor leyo solo las correcciones de arriba. No encontro codigo roto ni nada que contradiga al
prototipo sin estar declarado; encontro redaccion que se contradecia y huecos de prueba. Ademas de lo ya
enmendado en la lista anterior:

- **Mejorar el campamento pide estar en su casilla.** `mejorarCampamento` se rechaza con `sin_campamento`
  si el bioma no tiene, con `fuera_del_campamento` si no se esta en su casilla, y con
  `campamento_al_maximo` en el nivel 3. Lo valida `mundo/`. El costo es
  `MEJORA_CAMPAMENTO[nivelCampamentoAqui + 1]`; si ese nivel no existe, `costoDe` da costo cero (la jugada
  ya la rechazo `mundo/`). El prototipo no tenia casilla de campamento, asi que esto es nuevo.
- **Quitarse el equipo** es otro suceso: `equipar` con item emite `equipo` (ranura e item); sin item emite
  `desequipo` (ranura). Rechazos de `equipar`: con item, `no_lo_tienes` si no se tiene y `no_es_equipo` si
  no es equipo o no es de esa ranura; sin item, `no_lo_tienes` si la ranura esta vacia. Ponerse lo que ya
  se trae puesto se acepta.
- **Trampas, el orden.** En cada avance del mundo primero sube `avances`; si ya llego al minimo y no hay
  presa, se tira la probabilidad. El avance 10 ya tira, como en el prototipo.
- **Equipo sin unidades.** Nada queda equipado con cero unidades. Con el catalogo de hoy ningun item
  equipable se gasta, asi que la regla no tiene caso real y no lleva prueba.
- **`derivadas(partida)` solo lee `partida.jugador`.** Por eso `jugadorInicial` puede calcular los maximos
  sin tener un mundo.
- **`manejadores`** de cada pieza es un objeto comun, que se puede modificar: no se congela.
- **Textos y la interfaz.** La seccion `ui` de los textos es la pantalla del corte 1 y en este corte no
  se toca: la pantalla queda fuera de este corte (seccion 12), aunque la fila de Textos de la seccion 9
  diga "la interfaz". La pieza de
  Textos puede importar de `tipos.ts` y del catalogo (tipos y datos); no importa las piezas ni `aplicar`.
- **`partida.test.ts`** prueba `nuevaPartida` con las piezas reales. `aplicar.test.ts` ya no depende de
  ninguna pieza.
- **Pruebas que faltaban:** el orden de las revisiones del punto 9, `opciones` con una accion de
  parametro, la lista de acciones que cuestan cero, y los datos de combate, tribu, cocinar y la manada.

### Respuestas durante la ola 1

Lo que una terminal pregunto y quien orquesta contesto. Vale como el resto de esta seccion.

- **Buscar donde hay una migracion** (Mundo, 2026-12-08; ratificado por el dueno). Abre el combate de la migracion y NO toca la
  casilla: ni pide que no este agotada ni la agota, y no tira la tabla de busqueda ni usa su especial. La
  migracion no es contenido de la casilla (seccion 7). Si ademas hay un guardian, gana la migracion y el
  guardian sigue ahi para la siguiente busqueda. "Buscar agota la casilla siempre" se refiere a la
  busqueda que si usa la casilla: su especial o la tabla, abra combate o no.
- **Buscar en mineral sin tener el pico** agota la casilla igual y el mineral se pierde, como en el
  prototipo (`main.py:242`, `:293-297`).
- **Una casilla guarda a lo mas una de tres cosas:** trampa, huerto o campamento. Fundar donde hay trampa
  o huerto, y plantar o colocar trampa en la casilla del campamento, se rechazan con `casilla_ocupada`.
  Fundar en agua se permite.
- **Los numeros de un suceso son los nominales:** `encontro_comida.hambre`, `encontro_agua.sed` y
  `clima_dano.vida` y `.energia` llevan lo que dice la tabla o lo que se tiro, no lo que de verdad subio
  o bajo despues del tope. Es lo que el prototipo mostraba (`main.py:255`).
- **Cosechar** emite `cosecho` y un `obtuvo` por cada item. Sin huerto en la casilla se rechaza con
  `nada_que_recoger`; con huerto sin terminar, con `huerto_no_listo`.
- **Orden dentro de `avanzarMundo`:** trampas y migraciones (turno par), despues clima, despues huertos,
  como el prototipo (`main.py:729-790`). Si el clima mata, lo que sigue no corre.

- **`pasivo` cuenta una vez por tipo de item** (Jugador, 2026-12-08): dos Mochilas dan energiaMax +50, no
  +100. El prototipo fijaba el maximo en 150 (`core/player.py:336`).
- **Un ritual repetido NO se apila: se renueva.** Decision del dueno del 2026-12-08, que cambia al
  prototipo (`main.py:978-986` agregaba otra entrada y el efecto se sumaba). Si la bendicion de ese ritual
  ya esta activa, su `restan` vuelve al maximo y no se agrega otra entrada: en `bendiciones` hay a lo mas
  una por id. La ofrenda se gasta igual y el suceso `ritual` se emite igual.
- **Hipotermia con abrigo:** en el paso 4, antes del dano de las enfermedades, si hay abrigo equipado la
  hipotermia se quita y se emite `curo`. Ese turno ya no dana.
- **Avisos:** `hambre_baja`, `sed_baja` y `nota_cronica` los emite `cerrarTurno` al final del paso 5, solo
  si sigue vivo, con el turno ya incrementado y los numeros de `AVISOS` (`main.py:736-743`, `:804-807`).
  Los tres llevan variante.
- **`medito.cordura`** lleva el numero del catalogo, igual que los demas numeros nominales.
- **Una enfermedad que no quita vida** (la disenteria) emite igual su `dano_enfermedad`, con `vida: 0`:
  el suceso dice que la enfermedad actuo. El texto de ese suceso tiene que leerse bien con 0.
- **Riesgo al consumir:** la probabilidad se tira siempre y `contraer` decide si hubo contagio, como el
  prototipo (`main.py:268`). La hipotermia, en cambio, solo se tira si no se tiene y no hay abrigo
  (`main.py:747-748`).
- **Orden de los rechazos de `fabricar`:** `receta_no_anotada`, `era_incorrecta`, `faltan_materiales`,
  `falta_herramienta` y al final el campamento (`sin_campamento`, `fuera_del_campamento`,
  `campamento_insuficiente`).
- **`conjuntosIdeados`:** un conjunto ya ideado no se guarda otra vez, y cada conjunto se guarda ordenado
  por el orden de `ITEMS`.

- **`odre_relleno.cantidad`** (Textos, 2026-12-08) son las unidades de agua turbia que se agregaron, no
  el total que queda. Si el odre ya estaba lleno no se emite.
- **`tribu_donacion.reputacion`** es la reputacion nueva, ya sumada, como decia el prototipo
  (`main.py:406`).
- **Dos secciones de texto nuevas**, al final de `CLAVES_DE_TEXTO`: `aviso_clima.<clima>`, el aviso propio
  de cada clima (`core/world.py:125-137`), y `descripcion_oportunidad.<oportunidad>`
  (`core/world.py:45-51`). La funcion de Textos las usa al pintar `clima_aviso` y `avisto_oportunidad`. Con
  ellas son 24 secciones mas `ui`.
- **Erratas "Eregir" y "Adversion":** eran textos de pantalla; no tienen clave en este corte.

- **Dos sucesos partidos en dos** (auditoria de Textos, 2026-12-08), porque el prototipo decia cosas
  distintas y un solo texto no puede:
  - `clima_dano` es el golpe a la intemperie o fuera de la casilla del campamento (vida y energia).
    `clima_dano_leve` (clima y vida) es el golpe EN el campamento cuando su nivel no cubre del todo
    (`main.py:767` contra `:770`). Lo emite `mundo/`: con `nivelCampamentoAqui` de 1 o mas y dano mayor a
    cero, `clima_dano_leve`; con 0, `clima_dano`. La causa de muerte sigue siendo `clima`.
  - `descanso` (nivel 1, 2 o 3) es descansar en la casilla del campamento; `descanso_intemperie` es
    descansar fuera (`main.py:316` contra `:318`). Lo emite `jugador/`. Los dos entran a la cronica.
- **Lo que no se porto de los textos y queda para el corte 3:** los prefijos de generacion de la cronica
  ("Los antiguos decian: ...", `core/narrative.py:84-86`), que piden conocer la generacion al pintar; y el
  bono del ritual, el dano del enemigo al abrir combate y el efecto de lo consumido, que el prototipo
  decia en su mensaje y hoy no son campo de su suceso.

- **El turno del ritual no cuenta para su bendicion** (auditoria de Jugador, 2026-12-08; ratificado por
  el dueno). `ritual` gasta
  turno, y el `iniciarTurno` de esa misma jugada ya baja los relojes; para que la bendicion dure los
  turnos del catalogo (8 el lobo, 10 el bufalo, como en el prototipo, donde el ritual no pasaba turno:
  `main.py:978-988`, `core/player.py:190-196`), el manejador la deja con `restan = turnos + 1`. Al renovar,
  igual. El suceso `ritual` lleva `turnos` del catalogo, que es lo que el jugador recibe.
- **Dos numeros pasaron al catalogo:** `IDEAR` (de 1 a 3 tipos) y `Seguidor.produce.cantidad` (1).

- **Los textos del juego llevan acentos y enes** (decision del dueno, 2026-12-08): `es.json` es texto para
  el jugador. La regla de ASCII de la casa vale para el codigo y para lo que lee una herramienta.
- **Los nombres visibles se pulen** (decision del dueno, 2026-12-08): donde el nombre del prototipo esta
  mal formado ("Lanza Caza", "Leopardo Nieves", "Enjambre Mosquitos", "Pasta Disenteria", "Ir a Pradera")
  se escribe bien, y las oraciones llevan su articulo. Los ids no cambian.

### Respuestas durante la ola 2

Contestadas por quien orquesta a Combate el 2026-12-08. La 5 espera la ratificacion del dueno.

1. **Sucesos al vencer**, en este orden: `golpeo` o `disparo`, `vencio`, `trofeo` (si toca), un `obtuvo`
   por renglon del botin con cantidad mayor a 0, `flechas_recuperadas` (solo si es mayor a 0), `es_jefe`.
   El azar se pide como en el prototipo: un entero por renglon del botin y despues una probabilidad por
   flecha disparada (`main.py:439-457`).
2. **El golpe que mata no contagia.** Si el golpe recibido deja la vida en 0, no se tira el contagio (no
   se pide la probabilidad y no hay `contrajo`): es la regla de la seccion 3.
3. **`domesticar` con dos motivos:** sale `no_domesticable` antes que `enemigo_fuerte`.
   `enemigo_fuerte` es vida >= vidaMax * umbral. Domesticar no recibe golpe de vuelta y no da botin ni
   trofeo. El seguidor nace con `reloj: 0`.
4. **`retarJefe`** emite `reto_jefe` y despues `combate_inicio`; la emboscada, `emboscada` y despues
   `combate_inicio` (origen `oportunidad`). `donarTribu` no tiene tope: se acepta con 100 o mas.
5. **El humo siendo ya miembro o jefe** se porta tal cual (`main.py:597-601`): la reputacion vuelve a
   `reputacionInicial`, `jefe` no se toca, se emite `tribu_union` y el campamento se muda a la casilla.
   Provisional: es del prototipo y castiga al jugador; queda para que el dueno lo ratifique o lo cambie.
6. **Sucesos de `aprovechar`:** `oportunidad_aprovechada`, un `obtuvo` por renglon con cantidad mayor a
   0, `contrajo` (si hubo), y despues lo del especial. Estado y azar en el orden del prototipo: botin,
   sube, riesgo, especial (`main.py:569-617`). El riesgo se tira siempre y `contraer` decide. `sube` no
   emite suceso.
7. **La flecha que se recupera** es el item que cuesta `disparar` (`COSTO_FIJO.disparar.items`): se
   recupera lo que se gasto. No hay dato nuevo en el catalogo.
8. Al vencer, el hambre sube con el tope de `derivadas.hambreMax`.

### Lo que encontro la auditoria de la ola 2 (ronda 1, 2026-12-08)

Tres revisores independientes (codigo contra contrato, calidad de pruebas, frontera) y un segundo
lector que intento refutar cada lote. Volvieron los seis.

- **`cambiarEstadistica` por encima del tope** (medio, de la base): subir una estadistica que ya
  pasaba del tope la bajaba (hambre 118, tope 100, "sube 15" daba 100). Se alcanza al reemplazar
  al seguidor Zorro. Corregido en `comun.ts` (`ddce361`): subir nunca baja y bajar no recorta al
  tope. Esa correccion la hizo quien orquesta y no tuvo segundo lector.
- **Cinco huecos de pruebas en `combate/`** (dos altos, tres medios), devueltos a la terminal: el
  contagio y el riesgo que NO ocurren, el trofeo sobre una lista con otro, el orden
  `flechas_recuperadas` antes de `es_jefe`, y la variante leida de la corriente `texto`.
- **Sin defectos en el codigo de `combate/`** contra el encargo, el contrato y el prototipo.

Quedan para el dueno, sin decidir:

- **Campamento sobre trampa o huerto.** Unirse a la tribu pone el campamento en la casilla donde se
  esta, tenga lo que tenga; la regla "una casilla guarda a lo mas una de tres cosas" solo la hacen
  cumplir fundar, colocar y plantar. Hoy pueden convivir.
- **El reloj del seguidor recien llegado.** Domesticar y aprovechar gastan turno, asi que el cierre
  de esa misma jugada ya cuenta 1: el bufalo produce a los 9 turnos siguientes, no a los 10. Es el
  mismo caso que el ritual, que se resolvio con "el turno del ritual no cuenta".

### Rondas 2 y 3 de la auditoria de la ola 2, e integracion (2026-12-14)

- **Ronda 2** (un revisor independiente sobre las pruebas nuevas): un hueco medio (el contagio solo se
  probaba por `atacar`) y tres bajos (la variante fijada por valor y no por `crudo()`, un bucle sin
  guarda de lista no vacia, tope de hambre y de sed indistinguibles al aprovechar). Las 8 mutaciones
  sobrevivian, ejecutadas por la terminal; cerrados en `e9ec585`.
- **Ronda 3** (otro revisor): un medio (el umbral del contagio con el factor de cada accion) y un
  medio-bajo (el orden golpe y despues `contrajo`). El dueno decidio una vuelta acotada a esos dos;
  cerrados en `43b5f4b`, y las dos mutaciones las ejecuto tambien quien orquesta. Esa ultima vuelta
  NO tuvo revisor independiente.
- **Integrado** en `d39872f` con `npm test` completo en verde sobre ese SHA: 439 pruebas de Vitest,
  y de Playwright 19 pasan y 1 saltada. En las tres rondas el codigo de produccion de `combate/` no
  tuvo defectos ni cambio.
- **`integracion.test.ts`** ya no tiene el atajo de combate: el humo juega combates reales con las
  tres piezas, con 80 semillas (con 40 ninguna partida llegaba a viajar de bioma, porque con combate
  real mueren antes) y tope de 180 segundos. Tiene cinco pruebas del turno real en combate (cada
  ronda gasta un turno: el defecto "el combate no avanza ningun turno" queda cerrado con las piezas
  reales) y cuatro invariantes nuevos.

Pendientes de pruebas, anotados y sin hacer (bajos, de la ronda 3):

- Al vencer, el tope de hambre no se distingue del de sed (`ronda.ts`, `derivadas(p).hambreMax`): en
  el catalogo de hoy los dos topes siempre valen lo mismo. Al aprovechar si esta fijado.
- Dos ramas de fase equivocada que el despachador nunca alcanza no tienen prueba: el `return null`
  de `validar` para `domesticar` fuera de combate, y los `throw` de `ronda.ts` y `oportunidad.ts`.

### Cierre del corte 2 (2026-12-14)

Medido sobre `spike/electron` en `d39872f`, en arbol limpio: `npm test` da 439 pruebas de Vitest en 19
archivos, y de Playwright 19 pasan y 1 saltada (la misma del corte 1). Los ocho criterios de la seccion
11, cada uno con la prueba que lo sostiene:

| Criterio | Prueba |
|---|---|
| 11.1 Cada receta se puede fabricar | `jugador/fabricar.test.ts`: "11.1 idear con el conjunto de sus ingredientes... revela cada receta", "T1.05 cada receta de concepto se fabrica" y "T1.06 cada receta deja en el inventario lo que declara" |
| 11.2 Todo es alcanzable desde una partida nueva | `catalogo/catalogo.test.ts`, bloque "11.2" (biomas, recetas, items, conceptos e hitos, y las fuentes con su requisito) |
| 11.3 Los nombres casan | `catalogo/catalogo.test.ts`, bloque "11.3" (diez pruebas) |
| 11.4 Cada bioma suma 100 | `catalogo/catalogo.test.ts`, bloque "11.4" (siete pruebas) |
| 11.5 Los textos estan completos | `textos/textos.test.ts`, bloques "11.5 estructura" y "11.5 contenido"; y el humo de `integracion.test.ts` narra en es y en cada suceso que las reglas emiten de verdad |
| 11.6 La partida es reproducible | `partida.test.ts` "11.6", `aplicar.test.ts` "11.6", y en `integracion.test.ts` "la misma semilla y las mismas jugadas dan la misma partida, byte por byte" con las tres piezas reales |
| 11.7 Las reglas estan limpias | `limpieza.test.ts`, bloque "11.7" (cinco pruebas) |
| 11.8 Las rojas de la seccion 10, en verde y tumbadas | Las tablas de rotura de cada terminal en su entrega (Jugador, Mundo, Textos, Combate) y las roturas propias de quien orquesta en cada integracion. Del bloque "Quien orquesta", lo que estaba en "mitad" quedo cerrado por `combate/rojas.test.ts` (1, 1b, 2, 2b, 3, 4, 4b) y por "el turno real" de `integracion.test.ts` |

Lo que NO se hizo, con su razon:

- **No se valido en uso con una persona jugando.** El corte 2 no tiene pantalla: `App.tsx` sigue siendo
  la del corte 1. "En uso" aqui fue el humo de 80 partidas por el despachador con las tres piezas.
- **Decisiones del dueno sin tomar** (ninguna frena el corte 3, todas son un renglon): el humo siendo
  ya miembro o jefe (hoy la reputacion vuelve a la inicial, provisional); campamento sobre trampa o
  huerto al unirse a la tribu; si el turno en que llega un seguidor cuenta para su reloj; "Alpha" o
  "Alfa" en el jefe tribal; y cuatro nombres de lugar sin pulir.
- **Pendientes de pruebas, bajos:** el tope de hambre al vencer no se distingue del de sed; dos ramas
  de fase equivocada sin prueba; nada vigila los imports de `textos/`.
- **Anotado para el corte 3:** viajar por sendero borra clima y migraciones sin suceso; `viajar`
  truena si la fase `decision` no trae sendero ni lugar; `rellenar` con un segundo contenedor emitiria
  dos `odre_relleno`; los prefijos de generacion de la cronica; el bono del ritual, el dano del enemigo
  al abrir combate y el efecto de lo consumido no se muestran; llegar a cordura 0 no hace nada, `cubrir`
  no da ventaja y los lugares no dan nada (se portaron tal cual); y lo de disco y pantalla de la seccion
  10 ("Del prototipo, pero no de este corte").
- **Sin segundo lector:** la correccion de `cambiarEstadistica` (`ddce361`), el parche de
  `integracion.test.ts` de la ola 2 y la ultima vuelta de pruebas de Combate (`43b5f4b`).

### Lo que no se comprobo en la fase 0

- Los moldes devuelven valores neutros: las pruebas del despachador usan manejadores de mentira. El turno
  completo con las piezas reales se prueba al integrar la ola 1.
- La alcanzabilidad se calcula sobre el catalogo, no jugando: dice que existe un camino, no que sea
  razonable recorrerlo.
- `main.py` sigue sin correrse y `core/ui.py` sin leerse entero.
