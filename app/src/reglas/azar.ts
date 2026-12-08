// El azar del juego (contrato, seccion 4): mulberry32, dos corrientes, y un azar guionizado para
// las pruebas. Aqui no se lee el reloj ni el generador del sistema: la semilla llega de fuera.

import type { Azar, Azares, EstadoAzar } from './tipos'

const DOS_32 = 4294967296

// Un Azar sobre un entero de estado. `estado()` devuelve el entero para guardarlo en la partida.
export function crearAzar(semilla: number): Azar & { estado(): number } {
  let a = semilla >>> 0
  const crudo = (): number => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (t ^ (t >>> 14)) >>> 0
  }
  return desdeCrudo(crudo, () => a)
}

function desdeCrudo(crudo: () => number, estado: () => number): Azar & { estado(): number } {
  const entero = (min: number, max: number): number => {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new Error(`azar.entero: rango invalido ${min}..${max}`)
    }
    return min + Math.floor((crudo() / DOS_32) * (max - min + 1))
  }
  return {
    crudo,
    entero,
    prob: (p) => crudo() / DOS_32 < p,
    elegir: (opciones) => {
      if (opciones.length === 0) throw new Error('azar.elegir: lista vacia')
      return opciones[entero(0, opciones.length - 1)]
    },
    estado,
  }
}

// De la semilla que da Electron salen los dos enteros de la partida.
export function sembrar(semilla: number): EstadoAzar {
  return { mundo: semilla >>> 0, texto: (semilla ^ 0x9e3779b9) >>> 0 }
}

// Abre las dos corrientes de una partida. `cerrar()` devuelve el estado para guardarlo de vuelta.
export function abrirAzares(estado: EstadoAzar): { azares: Azares; cerrar(): EstadoAzar } {
  const mundo = crearAzar(estado.mundo)
  const texto = crearAzar(estado.texto)
  return { azares: { mundo, texto }, cerrar: () => ({ mundo: mundo.estado(), texto: texto.estado() }) }
}

// Azar para pruebas: devuelve, en orden, lo que se le dicta. Cada llamada consume un valor:
//   entero(min, max) -> el valor, que tiene que caer en el rango
//   prob(p)          -> el valor tiene que ser 1 (ocurre) o 0 (no ocurre)
//   elegir(lista)    -> el valor es el indice
//   crudo()          -> el valor
// Si el guion se acaba o un valor no cabe, truena: una prueba mal guionizada no pasa por suerte.
// `pedidos()` devuelve, en orden, QUE se le pidio: la probabilidad de cada `prob`, el rango de
// cada `entero` y el tamano de cada `elegir`. El guion no ve el numero del catalogo; la prueba
// si, afirmando sobre `pedidos()` (por ejemplo, que la trampa tiro con 0.4).
export type Pedido =
  | { tipo: 'prob'; p: number } | { tipo: 'entero'; min: number; max: number }
  | { tipo: 'elegir'; opciones: number } | { tipo: 'crudo' }
export interface AzarGuionizado extends Azar { restantes(): number; pedidos(): Pedido[] }
export function azarGuionizado(guion: readonly number[]): AzarGuionizado {
  let i = 0
  const pedidos: Pedido[] = []
  const siguiente = (quien: string): number => {
    if (i >= guion.length) throw new Error(`azarGuionizado: el guion se acabo en ${quien} (llamada ${i + 1})`)
    return guion[i++]
  }
  return {
    crudo: () => { pedidos.push({ tipo: 'crudo' }); return siguiente('crudo') },
    entero: (min, max) => {
      pedidos.push({ tipo: 'entero', min, max })
      const v = siguiente('entero')
      if (!Number.isInteger(v) || v < min || v > max) {
        throw new Error(`azarGuionizado: ${v} no cabe en entero(${min}, ${max})`)
      }
      return v
    },
    prob: (p) => {
      pedidos.push({ tipo: 'prob', p })
      const v = siguiente('prob')
      if (v !== 0 && v !== 1) throw new Error(`azarGuionizado: prob espera 0 o 1 y recibio ${v}`)
      return v === 1
    },
    elegir: (opciones) => {
      pedidos.push({ tipo: 'elegir', opciones: opciones.length })
      const v = siguiente('elegir')
      if (!Number.isInteger(v) || v < 0 || v >= opciones.length) {
        throw new Error(`azarGuionizado: indice ${v} fuera de una lista de ${opciones.length}`)
      }
      return opciones[v]
    },
    restantes: () => guion.length - i,
    pedidos: () => pedidos.slice(),
  }
}

// Las dos corrientes guionizadas. Sin guion de texto, la corriente `texto` da siempre 0: asi una
// prueba de reglas no tiene que contar cuantas variantes se pidieron.
export function azaresGuionizados(mundo: readonly number[], texto?: readonly number[]): Azares & { mundo: AzarGuionizado } {
  const constante: Azar = { crudo: () => 0, entero: (min) => min, prob: () => false, elegir: (o) => o[0] }
  return { mundo: azarGuionizado(mundo), texto: texto ? azarGuionizado(texto) : constante }
}
