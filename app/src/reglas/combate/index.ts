// La pieza Combate, tribu y oportunidades (ola 2). Acciones: atacar, disparar, cubrir, huir,
// domesticar, aprovechar, ignorar, donarTribu y retarJefe. No tiene paso propio en el turno.
//
// Reglas de la pieza (contrato, secciones 9 y 15):
// - `manejadores` es un objeto comun (no se congela).
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (la flecha, la correa, la carne de la donacion, la
//   energia de huir y de aprovechar): eso es del despachador.
// - Esta pieza no escribe en `Mundo` a mano: al terminar un combate llama a `alTerminarCombate`
//   de mundo/, y el campamento y el lugar de la tribu los ponen `otorgarCampamento` y `cambiarLugar`.

import { COMBATE, ENEMIGO } from '../catalogo'
import { cuantos } from '../comun'
import type { Accion, Manejador, MotivoRechazo, Partida, TipoAccion } from '../tipos'
import { aprovechar, ignorar } from './oportunidad'
import { atacar, cubrir, disparar, domesticar, huir } from './ronda'
import { donarTribu, retarJefe, validarTribu } from './tribu'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {
  atacar, disparar, cubrir, huir, domesticar, aprovechar, ignorar, donarTribu, retarJefe,
}

export function validar(partida: Partida, accion: Accion): MotivoRechazo | null {
  switch (accion.tipo) {
    case 'disparar':
      // El arco no se gasta: tenerlo es regla. La flecha es costo.
      return cuantos(partida, COMBATE.arco) > 0 ? null : 'sin_arco'
    case 'domesticar': {
      if (partida.fase.tipo !== 'combate') return null
      const { enemigo, vida, vidaMax } = partida.fase
      if (!ENEMIGO[enemigo].seguidor) return 'no_domesticable'
      // El prototipo pedia la vida ESTRICTAMENTE por debajo del umbral (main.py:513).
      if (vida >= vidaMax * COMBATE.umbralDomesticar) return 'enemigo_fuerte'
      return null
    }
    case 'donarTribu':
    case 'retarJefe':
      return validarTribu(partida, accion)
    default:
      return null
  }
}
