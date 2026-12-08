# Plan de terminales y arranque del corte 2

Escrito el 2026-12-07 en la laptop personal, sobre `spike/electron` @ `93804cf`. Contesta cuantas
terminales necesita el proyecto y deja el arranque listo para una sesion nueva que no tenga la
conversacion donde se decidio.

**Si eres la sesion que va a orquestar, lee en este orden:** `docs/2026-12-07-relevo.md`, despues
`docs/2026-12-07-contrato-corte-2.md` completo, despues este archivo. El contrato manda sobre los otros
dos.

Este plan tuvo una ronda de revision independiente (13 hallazgos, 3 altos) y se corrigio. La correccion
**no tuvo segundo lector**, a proposito: los huecos que quedaban eran otra vez de frontera entre piezas, y
esos se cierran en el codigo de la fase 0, no releyendo prosa (ver la seccion 13 del contrato).

## La respuesta

**Tres terminales a la vez, como maximo, mas la sesion que orquesta.** En el corte 2 son cuatro encargos
de terminal repartidos en dos olas, y antes hay una fase en la que no se abre ninguna.

| Etapa | Terminales abiertas | Quien trabaja |
|---|---|---|
| Fase 0: la base | 0 | Solo quien orquesta |
| Ola 1 | 3 | Jugador, Mundo y Textos, en paralelo |
| Ola 2 | 1 | Combate, tribu y oportunidades, en un worktree de la ola 1 que ya quedo libre |
| Cierre | 0 | Quien orquesta integra y corre todo |

Para los cortes 3 y 4 la cuenta es una estimacion, al final de este archivo: tampoco pasan de tres.

## Con que se midio

Tamano del trabajo por pieza, contado sobre el contrato y el prototipo el 2026-12-07:

| Pieza | Pruebas rojas del contrato (seccion 10) | Volumen |
|---|---|---|
| Jugador y fabricacion | 21 | La mas grande: derivadas, costos, turno, enfermedades, equipo, idear y fabricar, consumir, descansar, rituales, hitos y conceptos, seguidor, linaje |
| Mundo y exploracion | 10 | Mapa de 20 x 20, mover, buscar, clima, campamento, trampas, huerto, migraciones |
| Textos | 3 | Poco de logica, mucho de volumen: nombres en dos idiomas para unos 77 items, 42 recetas o mas, 37 enemigos, 11 biomas, 46 lugares, 25 senderos, 11 climas y 6 oportunidades, mas un texto por suceso. El prototipo tiene 72 mensajes sueltos en `main.py` |
| Quien orquesta | 9 | Catalogo completo, tipos, despachador; despues combate, tribu y oportunidades |

Las pruebas rojas se contaron; las horas no se estimaron.

## Por que tres y no mas

- **El contrato tiene tres carpetas con un solo dueno cada una** (`jugador/`, `mundo/`, `textos/`). Una
  cuarta terminal en la ola 1 obliga a partir una carpeta, o sea a inventar una frontera nueva.
- **Las fronteras son justo lo que fallo.** Los siete hallazgos altos de las tres rondas de auditoria del
  contrato fueron todos de frontera entre piezas. Partir Jugador en dos (que es el doble de Mundo) ahorra
  tiempo de reloj y agrega el riesgo que mas costo.
- **Combate no cabe en la ola 1.** Mundo solo LEE una cosa de Jugador (la eficiencia de busqueda, para lo
  que se ve) y la puede probar con un valor fijo. Combate, en cambio, usa el comportamiento real de las
  dos: el golpe pasa por derivadas, enfermedades y botin de Jugador, y al vencer agota la casilla o quita
  la migracion de Mundo. Con moldes vacios no se puede probar; por eso va despues.
- **El tiempo de reloj no es la restriccion.** El juego se publica en 2028. La restriccion es que lo que
  regrese de cada terminal se pueda auditar antes de integrar, y solo quien orquesta integra.
- **El limite de uso de la cuenta es de todas las sesiones juntas.** Tres terminales y quien orquesta son
  cuatro sesiones largas a la vez, y no se ha corrido asi en este proyecto. Si el limite aprieta, la que
  se pospone es Textos: nadie depende de ella hasta la integracion.

## Por que tres y no menos

Las tres piezas no escriben en los mismos archivos y ninguna espera a otra para empezar, con dos
condiciones que la fase 0 tiene que cumplir (abajo): que los moldes devuelvan valores neutros, y que cada
terminal pruebe sus funciones directamente y no a traves de `aplicar`.

## Fase 0: la base (sin terminales)

La hace quien orquesta, sola, en `spike/electron`. Es un encargo completo del ciclo, con visto bueno del
dueno antes de construir.

1. Resolver los 10 pendientes de la seccion 13 del contrato y anotarlos en el contrato, junto con las tres
   cosas que este plan agrega: la carpeta `combate/`, la fabrica de partidas para pruebas y los valores
   neutros de los moldes.
2. Escribir lo que lista la seccion 9 del contrato: `tipos.ts`, `azar.ts`, `comun.ts`, el catalogo completo
   transcrito del prototipo, `aplicar.ts` con el despachador, Vitest, y la estructura de `es.json` y
   `en.json`.
3. **Tres moldes, no dos:** `jugador/index.ts`, `mundo/index.ts` y `combate/index.ts`, los tres ya
   cableados en `aplicar.ts`. Asi la terminal de la ola 2 no necesita tocar el despachador.
4. **Los moldes devuelven valores neutros, no solo rechazos.** La tabla de manejadores nace vacia y el
   despachador rechaza con `no_implementado` la accion que no tenga manejador (contrato, seccion 15). Las demas funciones exportadas devuelven lo minimo que deja compilar y correr a la
   otra pieza: `costoDe` devuelve costo cero, `cobrar` y `revisarConceptos` devuelven la partida igual,
   `derivadas` devuelve los valores base del catalogo, `actualizarVista` devuelve la partida igual y
   `generarMundo` un mapa plano de llanura.
5. Una fabrica de partidas para pruebas (`app/src/reglas/pruebas/fabrica.ts`, de quien orquesta), para que
   ninguna terminal dependa de `nuevaPartida` ni del generador de mapa de otra.
6. Pasar las claves que ya existen en `es.json` y `en.json` a la seccion `ui` y ajustar `App.tsx` para que
   la pantalla del corte 1 siga pasando sus 20 pruebas. La terminal de Textos no renombra claves de `ui`.
7. Configurar Vitest con una lista explicita: solo `src/reglas/**/*.test.ts` y `src/textos/**/*.test.ts`.
   Las pruebas de Playwright se quedan en `app/tests/` y Vitest no debe recogerlas.
8. Dejar en verde las pruebas que solo miran datos (seccion 11 del contrato: nombres que casan, cada bioma
   suma 100, reglas limpias, alcanzabilidad sobre el catalogo).
9. **Marcar en la seccion 10 del contrato que pruebas rojas quedaron ya cerradas en la fase 0.** Varias se
   arreglan con solo escribir el catalogo, los tipos o `comun.ts`, y la terminal que las tiene asignada las
   recibira en verde: trofeos y domesticables que no existian como enemigo, los enemigos escritos fuera de
   la tabla (Guardian, Jefe Tribal, Canibal), la mitad de datos de la tabla de busqueda, la enfermedad por
   subcadena (`contraer` y `contagia`), la cronica sin texto armado y el estado pendiente dentro de la
   partida. Las que dependen de `aplicar` completo (el rechazo por energia, una pulsacion consume una
   ofrenda) NO se cierran aqui: se cierran al integrar la ola 1.
10. Crear los tres worktrees y sus ramas, y **redactar el encargo de cada terminal**: que lee, que carpeta
    escribe, cuales pruebas rojas le quedan y como pregunta.

**Puerta para pasar a la ola 1:** `npm test` en verde sobre un arbol limpio, y un revisor independiente
sobre el codigo de la fase 0, con el contrato en la mano y sin la conclusion del autor. Esta revision es
la que el contrato dejo pendiente.

Dentro de la fase 0, transcribir el catalogo es trabajo mecanico y se puede repartir entre subagentes de
la misma sesion. Eso no son terminales.

## Ola 1: tres terminales

Los worktrees y las ramas los crea quien orquesta; las terminales las abre el dueno y les pega su encargo.
Cada rama sale del commit que paso la puerta de la fase 0.

| Terminal | Worktree | Rama | Carpeta unica que escribe | Pruebas rojas |
|---|---|---|---|---|
| 1 | `C:\Users\aleja\Work\EvolutionNotebook-RPG-w1` | `corte2/jugador` | `app/src/reglas/jugador/` | las del bloque de terminal 1 que sigan rojas |
| 2 | `C:\Users\aleja\Work\EvolutionNotebook-RPG-w2` | `corte2/mundo` | `app/src/reglas/mundo/` | las del bloque de terminal 2 que sigan rojas |
| 3 | `C:\Users\aleja\Work\EvolutionNotebook-RPG-w3` | `corte2/textos` | `app/src/textos/` | las del bloque de terminal 3 |

Reglas para las tres:

- **Cada terminal lee el contrato completo**, no solo sus secciones: el arreglo de una prueba suya puede
  vivir en una regla comun (el clima de Mundo mata a traves de `danar`, seccion 3).
- Pruebas primero: cada defecto entra como prueba que falla, despues el codigo, despues una rotura a
  proposito que tumbe la prueba por la razon que la nombra.
- **Cada terminal prueba sus funciones directamente**, no a traves de `aplicar`: asi no depende de que la
  otra pieza ya exista. Las pruebas que pasan por el despachador completo son de quien orquesta.
- Lo que no este escrito en el contrato **se pregunta, no se inventa**. Tampoco se toca el catalogo, los
  tipos, `comun.ts` ni `aplicar.ts`: se pide.
- Commit en su rama. Sin merge y sin push a `spike/electron`: eso es de quien orquesta.
- En las terminales solo se corre `npm run test:reglas` (Vitest, sin ventanas). `npm test` completo abre
  ventanas de Electron con Playwright y tres a la vez se pelean el foco: lo corre solo quien orquesta.
- Cada worktree necesita su `npm install` en `app/`. Son unos 480 MB por worktree.

**Como se pregunta y como llega un cambio.** La terminal le manda un mensaje entre sesiones a quien
orquesta (o se lo dice al dueno, que lo pasa). Si la respuesta cambia los tipos o el catalogo, quien
orquesta hace el commit en `spike/electron`, avisa a las tres, y cada terminal trae ese commit a su rama
con un merge de `spike/electron`. Todo suceso o motivo de rechazo nuevo se le avisa a Textos, porque le
agrega trabajo.

Lo que regresa de cada terminal lo audita quien orquesta (o un revisor que ella lance) antes de
integrarlo. A la tercera ronda que siga encontrando, se detiene y se le lleva al dueno.

## Ola 2: una terminal

Cuando Jugador y Mundo ya esten integradas en `spike/electron`. Se reusa un worktree libre, con la rama
`corte2/combate`, y escribe solo en `app/src/reglas/combate/`: combate, tribu, oportunidades e `ignorar`.

El contrato dice que esto es de quien orquesta. Se le encarga a una terminal para que quien orquesta siga
siendo quien audita y no quien escribe; el orden del turno completo dentro del despachador si lo cierra
quien orquesta. Esa terminal recibe solo las pruebas rojas del bloque de quien orquesta que la fase 0 y la
integracion de la ola 1 no hayan cerrado.

## Cierre del corte 2

Quien orquesta, sin terminales: integra, corre `npm test` completo sobre el SHA que se promueve, y
comprueba los ocho criterios de la seccion 11 del contrato.

## Cosas que el dueno todavia tiene que decidir o hacer

- **La rama de integracion.** Hoy es `spike/electron`, que ya no es una prueba de herramienta. `main` sigue
  siendo el prototipo en Python. No urge: se puede seguir en `spike/electron` todo el corte 2 y decidir al
  cierre si pasa a `main`.
- **Los seis numeros provisionales** de la seccion 2 del contrato, si quiere cambiarlos antes de que se
  escriba el catalogo.
- **Las tres pruebas a mano de Steam** que siguen sin reportar (`app/README.md`): A en el mando con el
  overlay abierto, que el logro siga guardado tras reiniciar Steam, y la palanca con un mando fisico.

## Cortes 3 y 4: estimacion, no medicion

No se pueden medir hasta que exista su propio contrato. Lo que se ve desde aqui:

| Corte | Terminales a la vez | De donde sale |
|---|---|---|
| 3. Version jugable | hasta 3 | Dos para pantallas (mapa y campamento; combate, fabricar, equipo y panteon) y una para la capa de Electron (guardar, menu, opciones). Necesita su contrato: que pantallas hay y que le pide cada una a las reglas |
| 4. Camino a Steam | 1 | Empaquetado, Steamworks y logros. El resto del corte no es codigo: arte y audio encargados, alta de socio, pagina, demo |

## Lo que no se comprobo

- Que tres terminales y quien orquesta quepan en el limite de uso de la cuenta.
- Que Vitest recoja o no los archivos `*.spec.ts` de Playwright por defecto: por eso se pide la lista
  explicita, y hay que confirmarlo en su documentacion al configurarlo.
- Los volumenes de la pieza de Textos se contaron sobre los diccionarios del prototipo; los 37 enemigos son
  32 de la tabla mas 5 que el contrato agrega.
- Los cortes 3 y 4, como dice su seccion.
