// MOLDE de la pieza Combate, tribu y oportunidades (ola 2). Acciones: atacar, disparar, cubrir,
// huir, domesticar, aprovechar, ignorar, donarTribu y retarJefe. No tiene paso propio en el turno.
//
// Reglas del molde (contrato, seccion 9):
// - `manejadores` solo lleva las acciones YA escritas. Una accion sin manejador la rechaza el
//   despachador con `no_implementado`, antes de cobrar.
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (la flecha, la correa, la carne de la donacion, la
//   energia de huir): eso es del despachador.
// - Esta pieza no escribe en `Mundo` a mano: al terminar un combate llama a `alTerminarCombate`
//   de mundo/, y el campamento de la tribu lo pone `otorgarCampamento` de comun.ts.

import type { Accion, Manejador, MotivoRechazo, Partida, TipoAccion } from '../tipos'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {}

export function validar(_partida: Partida, _accion: Accion): MotivoRechazo | null {
  return null
}
