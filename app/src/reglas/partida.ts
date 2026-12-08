// Nacer una partida. Vive aqui, y no en jugador/, para que jugador/ no importe a mundo/
// (contrato, seccion 13, pendiente 10). Es de quien orquesta.

import { abrirAzares, sembrar } from './azar'
import { LISTA_BIOMAS } from './catalogo'
import { jugadorInicial } from './jugador'
import { actualizarVista, generarMundo } from './mundo'
import type { Linaje, Partida } from './tipos'

export const TURNO_INICIAL = 1   // core/player.py:114; de el dependen la paridad y el ciclo del dia

// La semilla y el id los da Electron. Las reglas nunca leen el reloj.
export function nuevaPartida(linaje: Linaje, semilla: number, id: string): Partida {
  const { azares, cerrar } = abrirAzares(sembrar(semilla))
  const iniciales = LISTA_BIOMAS.filter((b) => b.inicial).map((b) => b.id)
  const bioma = azares.mundo.elegir(iniciales)
  const mundo = generarMundo(bioma, azares.mundo)
  const partida: Partida = {
    version: 1,
    id,
    turno: TURNO_INICIAL,
    era: 1,
    jugador: jugadorInicial(linaje),
    mundo,
    fase: { tipo: 'mapa' },
    azar: cerrar(),
    cronica: [],
  }
  return actualizarVista(partida)
}

export function linajeInicial(): Linaje {
  return { version: 1, generacion: 1, puntos: 0, mutaciones: [], arte: [] }
}
