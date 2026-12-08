// costoDe y cobrar (contrato, seccion 7): lo que cuesta CADA accion del juego en ESE estado, y
// el descuento. El despachador rechaza con sin_energia o faltan_materiales si no alcanza.
import { describe, expect, test } from 'vitest'
import { COSTO_BUSCAR, COSTO_FIJO, DESCANSO, MEJORA_CAMPAMENTO, OPORTUNIDAD, RECARGO_AGUA } from '../catalogo'
import { conCasilla, partidaDePrueba } from '../pruebas/fabrica'
import type { Accion, Costo } from '../tipos'
import { cobrar, costoDe } from '.'

const CENTRO = partidaDePrueba().mundo.posicion
const NOCHE = 15         // core/player.py:278-282: 14 a 19 es noche
const DIA = 5

const costo = (hambre: number, sed: number, energia: number, items: Costo['items'] = []): Costo => ({ hambre, sed, energia, items })

describe('costoDe de buscar: la eficiencia, la noche y la antorcha', () => {
  test('de dia, sin herramienta: 5, 5 y 25', () => {
    expect(costoDe(partidaDePrueba({ turno: DIA }), { tipo: 'buscar' })).toEqual(costo(COSTO_BUSCAR.hambre, COSTO_BUSCAR.sed, 25))
  })

  test('aun con energia 0 cuesta lo suyo: el despachador lo rechaza', () => {
    expect(costoDe(partidaDePrueba({ turno: DIA, jugador: { energia: 0 } }), { tipo: 'buscar' }).energia).toBe(25)
  })

  test('el hacha divide: parte entera de 25 / 1.6 = 15', () => {
    const p = partidaDePrueba({ turno: DIA, jugador: { inventario: { hacha_primitiva: 1 }, equipo: { arma: 'hacha_primitiva' } } })
    expect(costoDe(p, { tipo: 'buscar' }).energia).toBe(15)
  })

  test('de noche y sin antorcha, 30 % mas: 32; con hacha, 19', () => {
    expect(costoDe(partidaDePrueba({ turno: NOCHE }), { tipo: 'buscar' }).energia).toBe(32)
    const hacha = partidaDePrueba({ turno: NOCHE, jugador: { inventario: { hacha_primitiva: 1 }, equipo: { arma: 'hacha_primitiva' } } })
    expect(costoDe(hacha, { tipo: 'buscar' }).energia).toBe(19)
    expect(costoDe(partidaDePrueba({ turno: 20 }), { tipo: 'buscar' }).energia).toBe(32)
  })

  test('al atardecer (11 a 13) no hay recargo: solo de noche', () => {
    for (const turno of [11, 12, 13]) expect(costoDe(partidaDePrueba({ turno }), { tipo: 'buscar' }).energia, `turno ${turno}`).toBe(25)
  })

  test('con antorcha de noche no hay recargo', () => {
    const p = partidaDePrueba({ turno: NOCHE, jugador: { inventario: { antorcha: 1 }, usos: { antorcha: 1 } } })
    expect(costoDe(p, { tipo: 'buscar' }).energia).toBe(25)
  })
})

describe('costoDe de mover: el recargo del agua', () => {
  test('a llanura cuesta lo fijo; a agua, 4 de energia mas', () => {
    const p = partidaDePrueba()
    const fijo = COSTO_FIJO.mover!
    expect(costoDe(p, { tipo: 'mover', direccion: 'norte' })).toEqual(costo(fijo.hambre, fijo.sed, fijo.energia))
    const agua = conCasilla(p, CENTRO.x + 1, CENTRO.y, { terreno: 'agua' })
    expect(costoDe(agua, { tipo: 'mover', direccion: 'este' }).energia).toBe(fijo.energia + RECARGO_AGUA)
    expect(costoDe(agua, { tipo: 'mover', direccion: 'oeste' }).energia).toBe(fijo.energia)
  })

  test('hacia el borde no hay casilla y no hay recargo (la jugada la rechaza mundo/)', () => {
    const p = partidaDePrueba({ mundo: { posicion: { x: 0, y: 0 } } })
    expect(costoDe(p, { tipo: 'mover', direccion: 'norte' }).energia).toBe(COSTO_FIJO.mover!.energia)
  })
})

describe('costoDe de descansar y del campamento', () => {
  test('descansar cuesta segun el nivel de campamento EN la casilla', () => {
    expect(costoDe(partidaDePrueba(), { tipo: 'descansar' })).toEqual(costo(DESCANSO[0].hambre, DESCANSO[0].sed, 0))
    const enCampamento = partidaDePrueba({ mundo: { campamento: { ...CENTRO, nivel: 1 } } })
    expect(costoDe(enCampamento, { tipo: 'descansar' })).toEqual(costo(DESCANSO[1].hambre, DESCANSO[1].sed, 0))
    const lejos = partidaDePrueba({ mundo: { campamento: { x: 0, y: 0, nivel: 3 } } })
    expect(costoDe(lejos, { tipo: 'descansar' })).toEqual(costo(DESCANSO[0].hambre, DESCANSO[0].sed, 0))
  })

  test('mejorar cuesta los items del nivel siguiente; si no existe, cero', () => {
    const nivel = (n: 1 | 2 | 3) => partidaDePrueba({ mundo: { campamento: { ...CENTRO, nivel: n } } })
    expect(costoDe(nivel(1), { tipo: 'mejorarCampamento' })).toEqual(costo(0, 0, 0, MEJORA_CAMPAMENTO[2]))
    expect(costoDe(nivel(2), { tipo: 'mejorarCampamento' })).toEqual(costo(0, 0, 0, MEJORA_CAMPAMENTO[3]))
    expect(costoDe(nivel(3), { tipo: 'mejorarCampamento' })).toEqual(costo(0, 0, 0))
    expect(costoDe(partidaDePrueba(), { tipo: 'mejorarCampamento' })).toEqual(costo(0, 0, 0))
  })

  test('fundar el campamento: 25 de energia y 2 de fibra', () => {
    expect(costoDe(partidaDePrueba(), { tipo: 'fundarCampamento' })).toEqual(costo(0, 0, 25, [{ item: 'fibra', cantidad: 2 }]))
  })
})

describe('costoDe del resto de las acciones', () => {
  test('las que cuestan su parametro: una unidad de ese item', () => {
    const p = partidaDePrueba()
    expect(costoDe(p, { tipo: 'consumir', item: 'miel' })).toEqual(costo(0, 0, 0, [{ item: 'miel', cantidad: 1 }]))
    expect(costoDe(p, { tipo: 'ritual', ofrenda: 'ofrenda_bufalo' })).toEqual(costo(0, 0, 0, [{ item: 'ofrenda_bufalo', cantidad: 1 }]))
    expect(costoDe(p, { tipo: 'colocarTrampa', item: 'nasa_pesca' })).toEqual(costo(0, 0, 0, [{ item: 'nasa_pesca', cantidad: 1 }]))
  })

  test('aprovechar cuesta lo que diga la oportunidad de la fase', () => {
    const p = partidaDePrueba({ fase: { tipo: 'oportunidad', oportunidad: 'cazador_herido' } })
    const o = OPORTUNIDAD.cazador_herido
    expect(costoDe(p, { tipo: 'aprovechar' })).toEqual(costo(0, 0, o.energia, o.items))
    const sinItems = partidaDePrueba({ fase: { tipo: 'oportunidad', oportunidad: 'arbol_frutal' } })
    expect(costoDe(sinItems, { tipo: 'aprovechar' })).toEqual(costo(0, 0, OPORTUNIDAD.arbol_frutal.energia))
  })

  test('las de costo fijo leen la tabla: viajar, huir, disparar, domesticar, donar, plantar', () => {
    const p = partidaDePrueba()
    for (const tipo of ['viajar', 'huir', 'disparar', 'domesticar', 'donarTribu', 'plantarHuerto', 'meditar', 'atacar', 'cubrir'] as const) {
      const f = COSTO_FIJO[tipo]!
      expect(costoDe(p, { tipo } as Accion), tipo).toEqual(costo(f.hambre, f.sed, f.energia, f.items ?? []))
    }
    expect(costoDe(p, { tipo: 'huir' }).energia).toBe(15)
  })

  test('las siete que no estan en ninguna tabla cuestan cero', () => {
    const p = partidaDePrueba()
    const siete: Accion[] = [
      { tipo: 'idear', items: ['fibra'] }, { tipo: 'fabricar', receta: 'soga_fibra' }, { tipo: 'equipar', ranura: 'arma' },
      { tipo: 'recogerTrampa' }, { tipo: 'cosechar' }, { tipo: 'ignorar' }, { tipo: 'retarJefe' },
    ]
    for (const a of siete) expect(costoDe(p, a), a.tipo).toEqual(costo(0, 0, 0))
  })

  test('no incluye el peso del equipo', () => {
    const p = partidaDePrueba({ jugador: { inventario: { lanza_obsidiana: 1 }, equipo: { arma: 'lanza_obsidiana' } } })
    expect(costoDe(p, { tipo: 'mover', direccion: 'sur' }).energia).toBe(COSTO_FIJO.mover!.energia)
  })

  test('el costo devuelto es una copia: cambiarlo no toca el catalogo', () => {
    const c = costoDe(partidaDePrueba(), { tipo: 'fundarCampamento' })
    c.items[0].cantidad = 99
    c.items.push({ item: 'piel', cantidad: 1 })
    expect(COSTO_FIJO.fundarCampamento!.items).toEqual([{ item: 'fibra', cantidad: 2 }])
  })
})

describe('cobrar', () => {
  test('descuenta hambre, sed, energia e items, y no toca la partida que recibe', () => {
    const p = partidaDePrueba({ jugador: { inventario: { fibra: 3 } } })
    const antes = JSON.stringify(p)
    const r = cobrar(p, costo(5, 6, 25, [{ item: 'fibra', cantidad: 2 }]))
    expect(r.jugador.hambre).toBe(95)
    expect(r.jugador.sed).toBe(94)
    expect(r.jugador.energia).toBe(75)
    expect(r.jugador.inventario).toEqual({ fibra: 1 })
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('hambre y sed se quedan en 0: nunca rechazan', () => {
    const r = cobrar(partidaDePrueba({ jugador: { hambre: 3, sed: 0 } }), costo(8, 8, 0))
    expect(r.jugador.hambre).toBe(0)
    expect(r.jugador.sed).toBe(0)
  })

  test('el item que se acaba sale del inventario, de los usos y del equipo', () => {
    const p = partidaDePrueba({ jugador: { inventario: { antorcha: 1, casco_hueso: 1 }, usos: { antorcha: 4 }, equipo: { cabeza: 'casco_hueso' } } })
    const r = cobrar(p, costo(0, 0, 0, [{ item: 'antorcha', cantidad: 1 }, { item: 'casco_hueso', cantidad: 1 }]))
    expect(r.jugador.inventario).toEqual({})
    expect(r.jugador.usos).toEqual({})
    expect(r.jugador.equipo).toEqual({})
  })

  test('un costo cero devuelve la misma partida', () => {
    const p = partidaDePrueba()
    expect(cobrar(p, costo(0, 0, 0))).toBe(p)
  })
})
