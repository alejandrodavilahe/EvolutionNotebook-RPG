// Fabrica de partidas para pruebas. Es de quien orquesta. Con ella ninguna terminal depende de
// `nuevaPartida`, del generador de mapa ni de la pieza de otra.

import { azaresGuionizados } from '../azar'
import { DERIVADAS_BASE, LADO_MAPA } from '../catalogo'
import type { Casilla, Partida } from '../tipos'

export type Parcial<T> = T extends (infer U)[] ? U[] : T extends object ? { [K in keyof T]?: Parcial<T[K]> } : T

// Mezcla en profundidad: los objetos se mezclan clave por clave; las listas y los valores
// simples se reemplazan enteros. `{ jugador: { energia: 0 } }` solo cambia la energia.
function mezclar<T>(base: T, cambios: Parcial<T> | undefined): T {
  if (cambios === undefined) return base
  if (Array.isArray(cambios) || cambios === null || typeof cambios !== 'object') return cambios as T
  if (base === null || typeof base !== 'object' || Array.isArray(base)) return cambios as T
  const salida: Record<string, unknown> = { ...(base as Record<string, unknown>) }
  for (const [clave, valor] of Object.entries(cambios as Record<string, unknown>)) {
    salida[clave] = mezclar(salida[clave], valor as never)
  }
  return salida as T
}

// Una partida valida y siempre igual: mapa plano de llanura de 20 x 20, todo visto y NADA
// agotado (tampoco la casilla del jugador, para poder probar `buscar`), jugador con los valores
// base, sin nada en el inventario, fase `mapa`, turno 1. Bioma: pradera.
export function partidaDePrueba(cambios?: Parcial<Partida>): Partida {
  const lado = LADO_MAPA
  const centro = Math.floor(lado / 2)
  const d = DERIVADAS_BASE
  const base: Partida = {
    version: 1,
    id: 'prueba',
    turno: 1,
    era: 1,
    jugador: {
      vida: d.vidaMax, hambre: d.hambreMax, sed: d.sedMax, energia: d.energiaMax, cordura: d.corduraMax,
      inventario: {}, usos: {}, equipo: {},
      enfermedades: [], conceptos: ['recoleccion_basica'], hitos: [],
      conjuntosIdeados: [], recetasAnotadas: [], trofeos: [],
      bendiciones: [],
      tribu: { miembro: false, reputacion: 0, jefe: false },
      mutaciones: [],
    },
    mundo: {
      bioma: 'pradera',
      lado,
      casillas: Array.from({ length: lado * lado }, (): Casilla => ({ terreno: 'llanura', vista: true, agotada: false })),
      posicion: { x: centro, y: centro },
      clima: { estado: 'calma' },
      migraciones: [],
    },
    fase: { tipo: 'mapa' },
    azar: { mundo: 1, texto: 2 },
    cronica: [],
  }
  return mezclar(base, cambios)
}

// Cambia una casilla del mapa de una partida de prueba.
export function conCasilla(partida: Partida, x: number, y: number, cambios: Partial<Casilla>): Partida {
  const casillas = partida.mundo.casillas.slice()
  const i = y * partida.mundo.lado + x
  casillas[i] = { ...casillas[i], ...cambios }
  return { ...partida, mundo: { ...partida.mundo, casillas } }
}

// Las dos corrientes guionizadas, para llamar a un manejador directamente.
//   const azar = azares([3, 0, 1])     // `mundo` dicta 3, 0, 1; `texto` da siempre 0
// Ver azarGuionizado en ../azar.ts para que consume cada llamada.
export const azares = azaresGuionizados
