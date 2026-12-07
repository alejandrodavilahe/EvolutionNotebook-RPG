# Evolution Notebook: prueba de herramienta (corte 1)

Una sola pantalla del cuaderno en Electron + Vite + React + TypeScript. No trae las reglas del juego:
lo que hacen los botones es de utileria. Las reglas siguen en `../core/*.py` hasta que se porten.

La prueba tiene que demostrar cuatro cosas antes de portar nada:

| Que | Como se comprueba | Estado |
|---|---|---|
| Escala a cualquier ventana (disenada a 1280x800; minimo 1000x625 para que la letra no baje de 12 px) | `npm test` | probado |
| Se recorre con teclado y con mando (cruceta y palanca) | `npm test` (mando simulado) | probado; falta un mando fisico |
| Desbloquea un logro de Steam | a mano, en una maquina con Steam | SIN PROBAR |
| El overlay de Steam abre (Shift+Tab) | a mano, en una maquina con Steam | SIN PROBAR |

## Correr

```bash
npm install
npm start        # construye y abre la ventana
npm test         # tipos + build + pruebas de Playwright contra la app real
```

`npm test` deja capturas en `capturas/` para revisar a ojo.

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

Si el punto 2 o el 3 fallan, la decision de herramienta se revisa: la segunda opcion es Godot 4.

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
