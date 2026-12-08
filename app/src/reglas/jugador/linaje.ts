// Las funciones del linaje y el jugador con el que nace una partida (contrato, seccion 8). Van por
// fuera de `aplicar`: las llama la capa de Electron (corte 3) y `nuevaPartida` (reglas/partida.ts).

import { ARTE, ARTES, LISTA_CONCEPTOS, MUTACION, PUNTOS } from '../catalogo'
import type { Jugador, Linaje, MotivoRechazo, MutacionId, Partida } from '../tipos'
import { calcular } from './calculo'

// Nace con los conceptos marcados `inicial`, las mutaciones del linaje copiadas y los signos en el
// maximo que dan esas mutaciones.
export function jugadorInicial(linaje: Linaje): Jugador {
  const jugador: Jugador = {
    vida: 0, hambre: 0, sed: 0, energia: 0, cordura: 0,
    inventario: {}, usos: {}, equipo: {},
    enfermedades: [],
    conceptos: LISTA_CONCEPTOS.filter((c) => c.inicial).map((c) => c.id),
    hitos: [],
    conjuntosIdeados: [], recetasAnotadas: [], trofeos: [],
    bendiciones: [],
    tribu: { miembro: false, reputacion: 0, jefe: false },
    mutaciones: [...linaje.mutaciones],
  }
  const d = calcular(jugador)
  return { ...jugador, vida: d.vidaMax, hambre: d.hambreMax, sed: d.sedMax, energia: d.energiaMax, cordura: d.corduraMax }
}

// Acredita puntos y arte y sube la generacion. Idempotente por `partida.id`: cerrar otra vez la
// misma partida (o recargarla) devuelve el linaje igual. Los puntos salen de UNA tabla, PUNTOS
// (en el prototipo el HUD decia 10 por concepto y se daban 25, main.py:874 contra :674).
export function cerrarPartida(partida: Partida, linaje: Linaje): Linaje {
  if (linaje.ultimaPartidaAcreditada === partida.id) return linaje
  const j = partida.jugador
  const ganados = partida.turno * PUNTOS.porTurno + j.conceptos.length * PUNTOS.porConcepto
    + j.trofeos.length * PUNTOS.porTrofeo + partida.era * PUNTOS.porEra
  const nuevos = ARTES.filter((a) => !linaje.arte.includes(a) && ARTE[a].some((h) => j.hitos.includes(h)))
  return {
    ...linaje,
    generacion: linaje.generacion + 1,
    puntos: linaje.puntos + ganados,
    mutaciones: [...linaje.mutaciones],
    arte: [...linaje.arte, ...nuevos],
    ultimaPartidaAcreditada: partida.id,
  }
}

// Cobra exactamente el costo de la tabla MUTACION, que es tambien la que arma el texto del boton.
export function comprarMutacion(linaje: Linaje, mutacion: MutacionId): Linaje | MotivoRechazo {
  if (linaje.mutaciones.includes(mutacion)) return 'mutacion_ya_adquirida'
  const costo = MUTACION[mutacion].costo
  if (linaje.puntos < costo) return 'puntos_insuficientes'
  return { ...linaje, puntos: linaje.puntos - costo, mutaciones: [...linaje.mutaciones, mutacion] }
}
