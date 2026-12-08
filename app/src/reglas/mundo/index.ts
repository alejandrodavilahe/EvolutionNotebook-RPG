// MOLDE de la pieza Mundo y exploracion (terminal 2). Al abrir la terminal, esta carpeta es
// suya. Valores neutros: compila y corre, y todavia no hace nada.
//
// Reglas del molde (contrato, seccion 9):
// - `manejadores` solo lleva las acciones YA escritas. Una accion sin manejador la rechaza el
//   despachador con `no_implementado`, antes de cobrar.
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (energia o items de costos.ts): eso es del despachador.
// - Esta pieza puede LEER `derivadas` de jugador/. No importa combate/.

import { LADO_MAPA } from '../catalogo'
import type {
  Accion, Azar, Azares, BiomaId, Casilla, Desenlace, EnemigoId, Manejador, MotivoRechazo, Mundo,
  OrigenCombate, Partida, Resultado, TipoAccion,
} from '../tipos'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {}

export function validar(_partida: Partida, _accion: Accion): MotivoRechazo | null {
  return null
}

// Paso 3 del turno: clima y huertos cada turno; trampas y migraciones cuando el turno, ya
// incrementado por `iniciarTurno`, es par. El dano del clima pasa por `danar`.
export function avanzarMundo(partida: Partida, _azar: Azares): Resultado {
  return { partida, sucesos: [] }
}

// Un mundo completo y nuevo para ese bioma. Recibe SOLO la corriente `mundo`. Posicion en el
// centro; la casilla de salida es llanura, sin especial, agotada y vista; clima en calma; sin
// campamento ni migraciones. `viajar` a otro bioma lo llama igual: el campamento se pierde.
export function generarMundo(bioma: BiomaId, _azar: Azar): Mundo {
  const lado = LADO_MAPA
  const centro = Math.floor(lado / 2)
  const casillas: Casilla[] = Array.from({ length: lado * lado }, () => (
    { terreno: 'llanura', vista: false, agotada: false }
  ))
  casillas[centro * lado + centro] = { terreno: 'llanura', vista: true, agotada: true }
  return {
    bioma, lado, casillas,
    posicion: { x: centro, y: centro },
    clima: { estado: 'calma' },
    migraciones: [],
  }
}

// Marca `vista` lo que queda a VISION_BASE + busqueda del jugador. El despachador la llama
// despues de cada accion aceptada, y `nuevaPartida` al nacer.
export function actualizarVista(partida: Partida): Partida {
  return partida
}

// Lo llama combate/ cuando un combate termina, ANTES de volver la fase a `mapa`. Es el unico
// sitio que decide que le pasa al mapa:
//   victoria sobre un guardian         -> la casilla queda agotada (si se huye, no)
//   victoria o domesticar, migracion   -> esa migracion sale de la lista
// Con origen `busqueda` no hace nada: buscar ya agoto la casilla al abrir el combate.
export function alTerminarCombate(
  partida: Partida, _origen: OrigenCombate, _enemigo: EnemigoId, _desenlace: Desenlace,
): Partida {
  return partida
}
