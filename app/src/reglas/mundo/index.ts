// La pieza Mundo y exploracion (terminal 2): generar el mapa, mover y lo que se ve, buscar con su
// tabla y su sesgo, casillas que se agotan, minar, rellenar el odre, senderos, lugares y viajar,
// clima, campamento, trampas, huerto y migraciones.
//
// Reglas de la pieza (contrato, secciones 3, 9 y 15):
// - `manejadores` es un objeto comun (no se congela) y solo lleva las acciones escritas.
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (energia o items de costos.ts): eso es del despachador.
// - Esta pieza puede LEER `derivadas` de jugador/. No importa combate/.

import type { Accion, Manejador, MotivoRechazo, Partida, TipoAccion } from '../tipos'
import {
  colocarTrampa, cosechar, fundarCampamento, mejorarCampamento, mover, plantarHuerto, recogerTrampa,
  validarColocar, validarCosechar, validarFundar, validarMejorar, validarMover, validarPlantar,
  validarRecoger, viajar,
} from './acciones'
import { buscar, validarBuscar } from './buscar'

export { alTerminarCombate, avanzarMundo } from './avance'
export { actualizarVista, generarMundo } from './mapa'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {
  mover,
  buscar,
  viajar,
  fundarCampamento,
  mejorarCampamento,
  colocarTrampa,
  recogerTrampa,
  plantarHuerto,
  cosechar,
}

export function validar(partida: Partida, accion: Accion): MotivoRechazo | null {
  switch (accion.tipo) {
    case 'mover': return validarMover(partida, accion.direccion)
    case 'buscar': return validarBuscar(partida)
    case 'fundarCampamento': return validarFundar(partida)
    case 'mejorarCampamento': return validarMejorar(partida)
    case 'colocarTrampa': return validarColocar(partida, accion.item)
    case 'recogerTrampa': return validarRecoger(partida)
    case 'plantarHuerto': return validarPlantar(partida)
    case 'cosechar': return validarCosechar(partida)
    default: return null
  }
}
