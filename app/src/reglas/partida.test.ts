// Nacer una partida. A diferencia de aplicar.test.ts, este archivo usa las piezas REALES:
// `jugadorInicial` de jugador/, y `generarMundo` y `actualizarVista` de mundo/. Mientras una
// terminal tenga a medias una de esas funciones puede verlo en rojo; al entregar tiene que estar
// verde. Es de quien orquesta.

import { describe, expect, test } from 'vitest'
import { LISTA_BIOMAS } from './catalogo'
import { linajeInicial, nuevaPartida } from './partida'

describe('11.6 la partida nace igual con la misma semilla', () => {
  test('la misma semilla da la misma partida, byte por byte', () => {
    const a = nuevaPartida(linajeInicial(), 2026, 'x')
    const b = nuevaPartida(linajeInicial(), 2026, 'x')
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  test('semillas distintas dan azares distintos', () => {
    const a = nuevaPartida(linajeInicial(), 1, 'x')
    const b = nuevaPartida(linajeInicial(), 2, 'x')
    expect(a.azar).not.toEqual(b.azar)
  })

  test('pasar la partida a JSON y de vuelta no cambia nada', () => {
    const a = nuevaPartida(linajeInicial(), 7, 'x')
    // toStrictEqual: una clave en `undefined` se perderia en el JSON, y aqui cuenta como diferencia.
    expect(JSON.parse(JSON.stringify(a))).toStrictEqual(a)
  })

  test('nace en el turno 1, en el mapa, en un bioma inicial, con la casilla de salida agotada y vista', () => {
    const p = nuevaPartida(linajeInicial(), 5, 'x')
    expect(p.turno).toBe(1)
    expect(p.fase).toEqual({ tipo: 'mapa' })
    expect(LISTA_BIOMAS.filter((b) => b.inicial).map((b) => b.id)).toContain(p.mundo.bioma)
    const salida = p.mundo.casillas[p.mundo.posicion.y * p.mundo.lado + p.mundo.posicion.x]
    expect(salida).toEqual({ terreno: 'llanura', vista: true, agotada: true })
    expect(p.mundo.casillas).toHaveLength(p.mundo.lado * p.mundo.lado)
  })
})
