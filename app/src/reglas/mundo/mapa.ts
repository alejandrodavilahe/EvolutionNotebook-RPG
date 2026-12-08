// Generar el mapa y lo que se ve (contrato, secciones 7 y 15).

import { BIOMA, GENERACION_ESPECIALES, LADO_MAPA, VISION_BASE } from '../catalogo'
import { derivadas } from '../jugador'
import type { Azar, Bioma, BiomaId, Casilla, Mundo, Partida, Terreno } from '../tipos'

// El orden en que se recorren los especiales al tirar (catalogo/mundo.ts, GENERACION_ESPECIALES).
const ORDEN_ESPECIALES = ['mineral', 'planta', 'guardian'] as const

// Una tirada 1..100 contra los porcentajes EXACTOS del bioma: primero agua, despues bosque,
// despues montana; lo que sobra es llanura. El orden de las bandas no cambia cuantas casillas
// salen de cada terreno, solo que tirada cae en cual.
export function terrenoDe(tirada: number, t: Bioma['terreno']): Terreno {
  if (tirada <= t.agua) return 'agua'
  if (tirada <= t.agua + t.bosque) return 'bosque'
  if (tirada <= t.agua + t.bosque + t.montana) return 'montana'
  return 'llanura'
}

// Una tirada 1..100 contra la tabla de especiales del terreno, en su orden.
export function especialDe(tirada: number, terreno: Terreno): Casilla['especial'] {
  const tabla = GENERACION_ESPECIALES[terreno]
  let acumulado = 0
  for (const especial of ORDEN_ESPECIALES) {
    acumulado += tabla[especial]
    if (tirada <= acumulado) return especial
  }
  return undefined
}

// Un mundo nuevo para ese bioma. Recibe SOLO la corriente `mundo`. Por cada casilla, por filas,
// una tirada para el terreno y otra para el especial; la de salida (el centro) se tira como las
// demas y despues queda llanura, sin especial, agotada y vista.
export function generarMundo(bioma: BiomaId, azar: Azar): Mundo {
  const lado = LADO_MAPA
  const centro = Math.floor(lado / 2)
  const porcentajes = BIOMA[bioma].terreno
  const casillas: Casilla[] = []
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const terreno = terrenoDe(azar.entero(1, 100), porcentajes)
      const especial = especialDe(azar.entero(1, 100), terreno)
      // Sin la clave `especial` cuando no hay: una clave en undefined no sobrevive al JSON.
      casillas.push(especial ? { terreno, especial, vista: false, agotada: false } : { terreno, vista: false, agotada: false })
    }
  }
  casillas[centro * lado + centro] = { terreno: 'llanura', vista: true, agotada: true }
  return {
    bioma, lado, casillas,
    posicion: { x: centro, y: centro },
    clima: { estado: 'calma' },
    migraciones: [],
  }
}

// Marca `vista` toda casilla a distancia VISION_BASE + busqueda del jugador, o menos
// (core/ui.py:105-118). Lo visto no se olvida. Si no cambia nada devuelve la misma partida.
export function actualizarVista(partida: Partida): Partida {
  const radio = VISION_BASE + derivadas(partida).busqueda
  const { lado, posicion } = partida.mundo
  let casillas: Casilla[] | null = null
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const i = y * lado + x
      if (partida.mundo.casillas[i].vista) continue
      const dx = x - posicion.x
      const dy = y - posicion.y
      if (dx * dx + dy * dy > radio * radio) continue
      casillas ??= partida.mundo.casillas.slice()
      casillas[i] = { ...casillas[i], vista: true }
    }
  }
  return casillas ? { ...partida, mundo: { ...partida.mundo, casillas } } : partida
}
