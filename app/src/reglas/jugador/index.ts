// La pieza Jugador y fabricacion (terminal 1). Exporta lo que el despachador y las otras piezas
// esperan (contrato, seccion 9); el trabajo vive en los modulos de esta carpeta.
//
// Reglas de la pieza:
// - `manejadores` solo lleva las acciones ya escritas, y es un objeto comun: no se congela.
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (energia o items de costos.ts): eso es del despachador.
// - Esta pieza no importa mundo/ ni combate/.

import type { Accion, Derivadas, Manejador, MotivoRechazo, Partida, TipoAccion } from '../tipos'
import { consumir, descansar, equipar, meditar, ritual, validarCampamento, validarConsumir, validarEquipar, validarRitual } from './acciones'
import { calcular } from './calculo'
import { fabricar, idear, validarFabricar, validarIdear } from './fabricacion'

export { cobrar, costoDe } from './costos'
export { revisarConceptos } from './fabricacion'
export { cerrarPartida, comprarMutacion, jugadorInicial } from './linaje'
export { cerrarTurno, iniciarTurno } from './turno'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {
  descansar, meditar, ritual, idear, fabricar, consumir, equipar,
}

// Lo que impide una jugada de esta pieza. Descansar siempre se puede en el mapa.
export function validar(partida: Partida, accion: Accion): MotivoRechazo | null {
  switch (accion.tipo) {
    case 'meditar': return validarCampamento(partida)
    case 'ritual': return validarRitual(partida, accion.ofrenda)
    case 'idear': return validarIdear(partida, accion.items)
    case 'fabricar': return validarFabricar(partida, accion.receta)
    case 'consumir': return validarConsumir(accion.item)
    case 'equipar': return validarEquipar(partida, accion.ranura, accion.item)
    default: return null
  }
}

// Se calculan, no se guardan. Solo lee `partida.jugador`.
export function derivadas(partida: Partida): Derivadas {
  return calcular(partida.jugador)
}
