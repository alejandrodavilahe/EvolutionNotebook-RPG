# Evolution Notebook: prueba de herramienta (corte 1)

Una sola pantalla del cuaderno en Electron + Vite + React + TypeScript. No trae las reglas del juego:
lo que hacen los botones es de utileria. Las reglas siguen en `../core/*.py` hasta que se porten.

La prueba tenia que demostrar cuatro cosas antes de portar nada. Las cuatro pasaron el 2026-12-07, asi que
la herramienta queda confirmada: Electron + TypeScript.

| Que | Como se comprueba | Estado |
|---|---|---|
| Escala a cualquier ventana (disenada a 1280x800; minimo 1000x625 para que la letra no baje de 12 px) | `npm test` | probado |
| Se recorre con teclado y con mando (cruceta y palanca) | `npm test` (mando simulado) | probado; falta un mando fisico |
| Desbloquea un logro de Steam | a mano, en una maquina con Steam | probado por el dueno el 2026-12-07 (laptop personal) |
| El overlay de Steam abre (Shift+Tab) | a mano, en una maquina con Steam | probado por el dueno el 2026-12-07 (laptop personal) |

## Corte 2: las reglas

Las reglas del juego se portan a `src/reglas/` (funcion pura, sin React ni Electron) y los textos a
`src/textos/`. El contrato esta en `../docs/2026-12-07-contrato-corte-2.md`. La pantalla de este corte 1
todavia no las usa: conectarlas es el corte 3.

```bash
npm run test:reglas   # solo las pruebas de reglas y textos (Vitest, sin ventanas)
npm test              # tipos + Vitest + build + Playwright
```

## Correr

```bash
npm install
npm start        # construye y abre la ventana
npm test         # tipos + build + pruebas de Playwright contra la app real
```

`npm test` deja capturas en `capturas/` para revisar a ojo. Corrido en dos maquinas: Windows a 125 % de
escala con Node 22 (20 de 20) y Windows a 150 % con Node 26 y Steam abierto (19 y 1 saltada, la del caso
sin Steam).

En PowerShell, si `npm` falla con "la ejecucion de scripts esta deshabilitada", usa `npm.cmd start` y
`npm.cmd test`: evita el script bloqueado sin cambiar la politica de la maquina.

## La parte de Steam, a mano

Hace falta una maquina con el cliente de Steam abierto y con sesion iniciada.

1. `npm install && npm start`.
2. Pulsa "Probar logro de Steam". Debe decir "Steam conectado como <tu usuario>. Logro desbloqueado".
   Usa el AppID 480 (Spacewar), el de pruebas de Steamworks, asi que el logro cae en Spacewar.
3. Pulsa Shift+Tab: debe abrir el overlay de Steam encima del cuaderno.
4. Con un mando conectado: la cruceta o la palanca mueven el foco y A elige.
5. Con el overlay abierto, pulsa A en el mando: NO debe pulsar tambien el boton del cuaderno que quedo debajo.
6. Cierra y vuelve a abrir Steam: el logro debe seguir desbloqueado en Spacewar (si no, falta guardar estadisticas).

Para repetir la prueba hay que borrar el logro de Spacewar; esta pantalla no trae boton para eso.

Los puntos 2 y 3 pasaron. Siguen SIN REPORTAR los puntos 4, 5 y 6 (mando fisico, A con el overlay abierto y
que el logro siga guardado tras reiniciar Steam): no bloquean la decision de herramienta, pero hay que
cerrarlos antes de fiarse del mando y de los logros.

Para usar un AppID propio cuando exista: variable de entorno `STEAM_APP_ID`.

## Defecto conocido: la palanca del mando

Decision del dueno, 2026-12-07: se deja como esta y se afina con un mando fisico, no a ciegas.

Si la palanca pasa de una direccion a otra de un tiron (derecha a izquierda, o derecha a abajo) sin que
ninguna lectura caiga por debajo de 0.4, ese segundo empujon se pierde: el foco no se mueve hasta que la
palanca vuelve al centro. No lleva a un boton equivocado. La cruceta no tiene este problema.

Esta es la tercera forma que tomo el mismo asunto (antes: diagonal doble, zigzag al sostener en diagonal).
Cada arreglo cambio un defecto por otro porque se afino contra un mando simulado. La logica esta en
`stickDirection`, en `src/nav.ts`. Al probar con un mando real hay que decidir como debe sentirse y
despues escribir la prueba, no al reves.

## Pendiente para cuando se empaquete (no es de este corte)

- No hay empaquetador. Si se usa electron-builder, su salida por defecto es `dist/`, la misma de Vite.
- `steamworks.js` es un modulo nativo: sus binarios tienen que quedar fuera del asar.
- Falta `restartAppIfNecessary` para cuando el juego se abra fuera de Steam.
- La libreria se desarrollo contra Electron 24 y aqui corre Electron 45: que el overlay dibuje es justo lo que
  contesta la prueba a mano.
