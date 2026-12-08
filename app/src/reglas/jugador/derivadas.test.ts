// Estadisticas derivadas y el jugador con el que nace la partida (contrato, secciones 3, 5 y 8).
// Las pruebas T1.nn son las del bloque "Terminal 1" de la seccion 10, en su orden.
import { describe, expect, test } from 'vitest'
import { DERIVADAS_BASE, LISTA_CONCEPTOS, SEGUIDOR } from '../catalogo'
import { azares, partidaDePrueba } from '../pruebas/fabrica'
import type { Derivadas, Linaje, SeguidorId } from '../tipos'
import { derivadas, jugadorInicial, manejadores } from '.'

const CENTRO = partidaDePrueba().mundo.posicion

describe('T1.12 la energia maxima de la Mochila se guarda', () => {
  test('con solo tener la Mochila de Cuero la energia maxima es 150, y se calcula: no se guarda', () => {
    const p = partidaDePrueba({ jugador: { inventario: { mochila_cuero: 1 } } })
    expect(derivadas(p).energiaMax).toBe(150)
    // Sobrevive al guardado porque sale del inventario, no de un campo aparte.
    expect(derivadas(JSON.parse(JSON.stringify(p))).energiaMax).toBe(150)
    expect(derivadas(partidaDePrueba()).energiaMax).toBe(100)
  })

  test('el pasivo cuenta una vez por tipo: dos Mochilas siguen dando 150', () => {
    expect(derivadas(partidaDePrueba({ jugador: { inventario: { mochila_cuero: 2 } } })).energiaMax).toBe(150)
  })

  test('descansar llena la energia hasta ese maximo', () => {
    const p = partidaDePrueba({
      jugador: { inventario: { mochila_cuero: 1 }, energia: 100 },
      mundo: { campamento: { ...CENTRO, nivel: 3 } },
    })
    expect(manejadores.descansar, 'manejador de descansar').toBeDefined()
    const r = manejadores.descansar!(p, { tipo: 'descansar' }, azares([]))
    expect(r.partida.jugador.energia).toBe(150)
  })
})

describe('T1.15 las estadisticas derivadas no se acumulan en cada recalculo', () => {
  test('con el seguidor Zorro, calcular dos veces da lo mismo: 120 de hambre y sed maximas', () => {
    const p = partidaDePrueba({ jugador: { seguidor: { id: 'zorro', reloj: 0 } } })
    const antes = JSON.stringify(p)
    expect(derivadas(p).hambreMax).toBe(120)
    expect(derivadas(p).hambreMax).toBe(120)
    expect(derivadas(p).sedMax).toBe(120)
    expect(JSON.stringify(p)).toBe(antes)
    expect(DERIVADAS_BASE.hambreMax).toBe(100)
  })
})

describe('T1.17 el seguidor Cazador Leal da su bono', () => {
  test('el Cazador Leal suma 10 de dano', () => {
    const p = partidaDePrueba({ jugador: { seguidor: { id: 'cazador_leal', reloj: 0 } } })
    expect(derivadas(p).dano).toBe(DERIVADAS_BASE.dano + 10)
  })

  test('todo seguidor con bono lo da, venga de un enemigo o de una oportunidad', () => {
    for (const id of Object.keys(SEGUIDOR) as SeguidorId[]) {
      const bono = SEGUIDOR[id].bono
      if (!bono) continue
      const d = derivadas(partidaDePrueba({ jugador: { seguidor: { id, reloj: 0 } } }))
      for (const [clave, valor] of Object.entries(bono) as [keyof Derivadas, number][]) {
        expect(d[clave], `${id}.${clave}`).toBe((DERIVADAS_BASE[clave] as number) + valor)
      }
    }
  })
})

describe('derivadas: de donde sale cada numero', () => {
  test('el equipo suma por pieza: Peto y Lanza de Obsidiana pesan 15, no 10', () => {
    const p = partidaDePrueba({
      jugador: {
        inventario: { peto_escamoso: 1, lanza_obsidiana: 1 },
        equipo: { cuerpo: 'peto_escamoso', arma: 'lanza_obsidiana' },
      },
    })
    const d = derivadas(p)
    expect(d.energiaPorTurno).toBe(15)
    expect(d.dano).toBe(DERIVADAS_BASE.dano + 67)
    expect(d.defensa).toBe(15)
    expect(d.abrigado).toBe(true)
  })

  test('lo que se tiene sin equipar no cuenta como equipo', () => {
    const d = derivadas(partidaDePrueba({ jugador: { inventario: { lanza_obsidiana: 1, abrigo_basico: 1 } } }))
    expect(d.dano).toBe(DERIVADAS_BASE.dano)
    expect(d.abrigado).toBe(false)
  })

  test('el hacha sube la eficiencia de busqueda', () => {
    const p = partidaDePrueba({ jugador: { inventario: { hacha_primitiva: 1 }, equipo: { arma: 'hacha_primitiva' } } })
    expect(derivadas(p).busqueda).toBeCloseTo(1.6)
  })

  test('las mutaciones del jugador cuentan', () => {
    const p = partidaDePrueba({ jugador: { mutaciones: ['metabolismo', 'piel_gruesa', 'brazos_gorila', 'ojos_buho'] } })
    const d = derivadas(p)
    expect(d.hambreMax).toBe(140)
    expect(d.sedMax).toBe(140)
    expect(d.defensa).toBe(5)
    expect(d.dano).toBe(DERIVADAS_BASE.dano + 3)
    expect(d.busqueda).toBeCloseTo(1.5)
  })

  test('una bendicion activa da su bono', () => {
    const p = partidaDePrueba({ jugador: { bendiciones: [{ id: 'lobo', restan: 3 }, { id: 'bufalo', restan: 1 }] } })
    expect(derivadas(p).dano).toBe(DERIVADAS_BASE.dano + 8)
    expect(derivadas(p).defensa).toBe(15)
  })

  test('derivadas solo lee al jugador: no necesita el mundo', () => {
    const p = partidaDePrueba({ jugador: { seguidor: { id: 'lince', reloj: 0 } } })
    const sinMundo = { ...p, mundo: undefined } as unknown as typeof p
    expect(derivadas(sinMundo)).toEqual(derivadas(p))
  })
})

describe('jugadorInicial', () => {
  const linaje = (mutaciones: Linaje['mutaciones']): Linaje =>
    ({ version: 1, generacion: 3, puntos: 0, mutaciones, arte: [] })

  test('nace con los conceptos marcados inicial y nada mas', () => {
    const iniciales = LISTA_CONCEPTOS.filter((c) => c.inicial).map((c) => c.id)
    expect(iniciales).toEqual(['recoleccion_basica'])
    const j = jugadorInicial(linaje([]))
    expect(j.conceptos).toEqual(iniciales)
    expect(j.hitos).toEqual([])
    expect(j.recetasAnotadas).toEqual([])
    expect(j.inventario).toEqual({})
  })

  test('copia las mutaciones del linaje y nace con los signos en el maximo que ellas dan', () => {
    const l = linaje(['metabolismo'])
    const j = jugadorInicial(l)
    expect(j.mutaciones).toEqual(['metabolismo'])
    expect(j.mutaciones).not.toBe(l.mutaciones)
    expect(j.hambre).toBe(140)
    expect(j.sed).toBe(140)
    expect(j.vida).toBe(100)
    expect(j.energia).toBe(100)
    expect(j.cordura).toBe(100)
  })
})
