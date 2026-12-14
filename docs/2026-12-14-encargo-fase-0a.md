# Encargo de la fase 0a del corte 3: lo que las pantallas le piden a las reglas

Para la terminal **Reglas**. Manda `docs/2026-12-14-contrato-corte-3.md` (aprobado), sobre todo sus
secciones 3 y 6. Donde este encargo y el contrato no digan algo, **se pregunta a `Orquestador`, no se
inventa**. Si algo de aqui choca con el codigo, tambien se pregunta.

## Donde y como

- Rama `corte3/reglas`, salida de `spike/electron` (el commit que trae este archivo).
- **Eres duena de** `app/src/reglas/**` y `app/src/textos/**`. No tocas nada mas: ni `App.tsx`, ni
  `electron/`, ni la configuracion de pruebas, ni `package.json`.
- **Excepcion dentro de `textos/`:** la seccion `ui` de `es.json` y `en.json` y las pruebas que la fijan
  no se tocan. Las quita quien orquesta al integrar.
- Solo `npm run test:reglas` (en Git Bash, `npm.cmd`). `npm test` completo abre ventanas y lo corre
  quien orquesta.
- Pruebas primero: cada cosa nace con su prueba roja, y antes de entregar una rotura a proposito por
  cada regla nueva, que caiga por su afirmacion y no por un truene.
- Commits en tu rama, sin merge y sin push. Entregas el SHA, lo que hiciste, lo que no, y las roturas
  que probaste.

## A. Lecturas nuevas (no cambian el resultado de ninguna jugada)

Todas puras, sin tocar la partida ni el azar. Los nombres de los campos los propones tu; lo que se fija
es lo que tienen que poder contestar.

1. **`prevision(partida)`**, en `combate/`. Solo en fase `combate` (fuera, `null`). Para atacar y
   disparar: el golpe que le harian al enemigo. Para atacar, disparar, cubrir y huir (si falla): el golpe
   que entraria al jugador. Tiene que salir de las MISMAS funciones que usa la ronda, no de una copia de
   la formula: una prueba compara la prevision contra lo que de verdad pasa al aplicar la accion, en
   varias semillas. Si el golpe real tiene azar, la prevision da el rango y lo dice.
2. **`planDeFabricar(partida, receta)`**, en `jugador/`. Que ingrediente y que herramienta se usarian
   (la alternativa que hoy eligen `elegirIngrediente` y `elegirHerramienta`), cuanto se tiene y cuanto
   falta de cada cosa, los usos que le quedan a la herramienta, y si pide campamento o concepto que no se
   tiene. `costoDe` de `fabricar` NO se toca (sigue en cero: los ingredientes los gasta el manejador).
   Prueba: lo que el plan dice que se gasta es lo que desaparece al fabricar.
3. **`costoDelTurno(partida)`**, en `jugador/`. Lo fijo que cobra cerrar un turno y que no depende del
   azar: el peso del equipo y la cordura de la Era 2. Sale de lo mismo que usa `turno.ts`.
4. **`yaIdeado(partida, items)`**: exportar lo que hoy es privado.
5. **`puntosDe(partida)`**: los puntos que acreditaria esa partida. `cerrarPartida` pasa a usarla.
6. **`leerPartida(dato: unknown)` y `leerLinaje(dato: unknown)`**, en `reglas/guardado.ts`. Devuelven
   `{ estado: 'ok', ... }`, `{ estado: 'ilegible' }` o `{ estado: 'version_desconocida' }`. No lanzan con
   ninguna entrada (`null`, un numero, un objeto a medias). Toleran que falte un campo opcional. Revisan
   que los ids que traiga el archivo existan en el catalogo (un id que ya no existe es `ilegible`, no un
   truene a media partida). Prueba de ida y vuelta: toda partida del humo de integracion, pasada por
   `JSON.stringify` y `leerPartida`, sale `ok` e igual.
7. **`nombre(seccion, id, idioma)`**, en `textos/`: exportar la que hoy es privada en `narrar.ts`.
8. **`efecto(...)`**, en `textos/`: el efecto de un item consumible, un equipable, una mutacion y una
   bendicion, como texto armado desde el catalogo ("+35 hambre, +15 vida"), en los dos idiomas. Ningun
   numero escrito a mano en los textos. Necesita una seccion nueva con los nombres de las estadisticas
   (vida, hambre, sed, energia, cordura, dano, defensa, busqueda).

## B. Reglas que cambian (decisiones del dueno, seccion 3 del contrato)

9. **Abandonar (decision 2).** Causa de muerte nueva `{ tipo: 'abandono' }`, con todo lo que las guardas
   de `tipos.ts` y de los textos piden. `abandonar(partida)`, fuera de `aplicar` (junto a
   `cerrarPartida`): devuelve la partida en fase `muerto` con esa causa; sobre una ya muerta, la devuelve
   igual. `cerrarPartida` con causa `abandono` sube la generacion y acredita el arte, y da **cero** puntos.
10. **`cerrarPartida` solo cierra muertas.** Sobre una partida que no esta en fase `muerto` devuelve el
    linaje igual. Las pruebas que hoy la llaman con una partida viva se ajustan.
11. **Antepasados.** `Linaje.antepasados?`: los ultimos diez, el mas reciente al final, cada uno con la
    generacion que vivio, los turnos, la era y la causa. Los agrega `cerrarPartida`. Opcional en el tipo:
    un linaje sin el campo sigue siendo valido. `Linaje.version` sigue en 1.
12. **Lugares (decision 4).** Avistar un lugar ya no abre decision: pone `mundo.lugar`, emite
    `avisto_lugar` y la fase sigue en `mapa`, sin costo extra sobre el de buscar. Si la etiqueta actual es
    la del asentamiento de la tribu, no se pisa. `Fase.decision` pasa a traer `sendero` obligatorio y sin
    `lugar`; se van la rama de lugar de `viajar`, su costo y el suceso `viajo_lugar`. `avisto_lugar` toma
    su sitio como suceso de la cronica, con variantes (los textos de `viajo_lugar` se adaptan: ya no se
    "viaja", y el que pregunta "Deseas explorar?" deja de preguntar). El peso `lugar` de la busqueda no
    se toca.
13. **El humo siendo ya miembro o jefe (decision 6).** No toca la reputacion ni `jefe`. El campamento si
    se muda a la casilla, con el nivel que da la tribu. Que suceso se emite: propon y pregunta (el texto
    de `tribu_union` dice que te uniste, y aqui ya eras miembro).
14. **Campamento sobre trampa o huerto (decision 7).** Cuando un campamento llega a una casilla por la
    tribu, quita la trampa o el huerto que hubiera, con un suceso que lo diga. Propon el nombre.
15. **Reloj del seguidor (decision 8).** El turno en que llega no cuenta: el bufalo produce a los 10. El
    mismo arreglo que el ritual.
16. **Viajar por sendero** emite un suceso cuando se lleva clima o migraciones activos. Propon el nombre.
17. **Textos (decisiones 9 y 10).** "Alfa" en espanol en los dos sitios, "Alpha" en ingles. Nombres:
    Colina del Viento, Borde del Acantilado, Nido del Condor, Guardian de la Zona, con sus equivalentes
    en ingles. Los ids no cambian.

## C. Lo que NO es de este encargo

- Cordura en 0, Trampa de Lazo, items sin uso, Totem, bendicion del Aguila: se quedan como estan.
- Los numeros nominales de los sucesos: se quedan.
- Que se ve de guardianes y migraciones (decision 11): es de la capa de vista.
- Cualquier numero del catalogo.

## D. Terminado cuando

- `npm run test:reglas` en verde, con las 439 pruebas de hoy mas las nuevas (las que cambien por las
  decisiones 4, 2 y 10 se listan en la entrega, una por una, con el porque).
- El humo de integracion (`integracion.test.ts`) sigue pasando; si hay que tocarlo, se dice que y por que.
- Cada punto de A y B tiene su prueba y su rotura a proposito.
- La entrega dice que quedo sin hacer y que se pregunto.
