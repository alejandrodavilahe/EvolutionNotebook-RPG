// Consumir, equipar, descansar, meditar y rituales (contrato, secciones 2, 5, 7 y 15).
import { describe, expect, test } from 'vitest'
import { BENDICION, DESCANSO, DERIVADAS_BASE, ITEM, MEDITAR } from '../catalogo'
import { azares, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type { Accion, ItemId, Partida, Resultado } from '../tipos'
import { cobrar, costoDe, derivadas, iniciarTurno, manejadores, validar } from '.'

const CENTRO = partidaDePrueba().mundo.posicion
const EN_CAMPAMENTO = (nivel: 1 | 2 | 3) => ({ campamento: { ...CENTRO, nivel } })

function jugar(p: Partida, accion: Accion, azar = azares([])): Resultado {
  expect(validar(p, accion), `validar(${accion.tipo})`).toBeNull()
  const costo = costoDe(p, accion)
  expect(costo.energia, 'energia').toBeLessThanOrEqual(p.jugador.energia)
  for (const { item, cantidad } of costo.items) expect(p.jugador.inventario[item] ?? 0, item).toBeGreaterThanOrEqual(cantidad)
  const manejador = manejadores[accion.tipo]
  expect(manejador, `manejador de ${accion.tipo}`).toBeDefined()
  return manejador!(cobrar(p, costo), accion, azar)
}

// El manejador solo, sobre la partida que se le da: las pruebas de inmutabilidad lo llaman asi porque
// `cobrar` ya copia la partida, y un manejador que la mutara mutaria la copia sin que se viera.
function manejar(p: Partida, accion: Accion, azar = azares([])): Resultado {
  expect(validar(p, accion), `validar(${accion.tipo})`).toBeNull()
  return manejadores[accion.tipo]!(p, accion, azar)
}

function conItems(inventario: Partial<Record<ItemId, number>>, cambios: Parcial<Partida> = {}): Partida {
  return partidaDePrueba({ ...cambios, jugador: { ...(cambios.jugador ?? {}), inventario } })
}

describe('T1.11 curar energia hace algo', () => {
  test('el Caldo Fortificante da 30 de energia y 25 de vida', () => {
    const r = jugar(conItems({ caldo_fortificante: 1 }, { jugador: { energia: 20, vida: 50 } }), { tipo: 'consumir', item: 'caldo_fortificante' })
    expect(r.partida.jugador.energia).toBe(50)
    expect(r.partida.jugador.vida).toBe(75)
    expect(r.partida.jugador.inventario).toEqual({})
  })

  test('cada signo que un consumible sube, sube, sin pasarse del maximo', () => {
    const r = jugar(conItems({ guiso_miel: 1 }, { jugador: { hambre: 30, sed: 90 } }), { tipo: 'consumir', item: 'guiso_miel' })
    expect(r.partida.jugador.hambre).toBe(90)
    expect(r.partida.jugador.sed).toBe(100)
    const miel = jugar(conItems({ miel: 1 }, { jugador: { cordura: 50 } }), { tipo: 'consumir', item: 'miel' })
    expect(miel.partida.jugador.cordura).toBe(50 + ITEM.miel.consumo!.cordura!)
  })
})

describe('T1.18 se come la carne cruda, blanca y dura, y la Carne Asada se alcanza', () => {
  test('la carne sin cocinar da 17 de hambre con 25 % de Infeccion', () => {
    for (const item of ['carne_cruda', 'carne_blanca', 'carne_dura', 'pescado'] as const) {
      const p = conItems({ [item]: 1 }, { jugador: { hambre: 50 } })
      const sano = azares([0])
      const r = jugar(p, { tipo: 'consumir', item }, sano)
      expect(r.partida.jugador.hambre, item).toBe(67)
      expect(r.partida.jugador.enfermedades, item).toEqual([])
      expect(sano.mundo.pedidos(), item).toEqual([{ tipo: 'prob', p: 0.25 }])
      const enfermo = jugar(p, { tipo: 'consumir', item }, azares([1]))
      expect(enfermo.partida.jugador.enfermedades, item).toEqual(['infeccion'])
      expect(enfermo.sucesos, item).toEqual([{ tipo: 'consumio', item }, { tipo: 'contrajo', enfermedad: 'infeccion' }])
    }
  })

  test('el riesgo se tira siempre; si ya se tiene la enfermedad no se emite contrajo', () => {
    const azar = azares([1])
    const r = jugar(conItems({ carne_cruda: 1 }, { jugador: { enfermedades: ['infeccion'] } }), { tipo: 'consumir', item: 'carne_cruda' }, azar)
    expect(azar.mundo.pedidos()).toHaveLength(1)
    expect(r.partida.jugador.enfermedades).toEqual(['infeccion'])
    expect(r.sucesos).toEqual([{ tipo: 'consumio', item: 'carne_cruda' }])
  })

  test('cocinar en el campamento da una Carne Asada por carne, de la cruda primero', () => {
    const cambios = { jugador: { recetasAnotadas: ['cocinar_carne' as const] }, mundo: EN_CAMPAMENTO(1) }
    const cruda = jugar(conItems({ carne_cruda: 2, carne_blanca: 1 }, cambios), { tipo: 'fabricar', receta: 'cocinar_carne' })
    expect(cruda.partida.jugador.inventario).toEqual({ carne_cruda: 1, carne_blanca: 1, carne_asada: 1 })
    const blanca = jugar(conItems({ carne_blanca: 1 }, cambios), { tipo: 'fabricar', receta: 'cocinar_carne' })
    expect(blanca.partida.jugador.inventario).toEqual({ carne_asada: 1 })
  })

  test('idear con cualquier carne revela cocinar, y fuera del campamento no se cocina', () => {
    const r = jugar(conItems({ carne_dura: 1 }), { tipo: 'idear', items: ['carne_dura'] })
    expect(r.partida.jugador.recetasAnotadas).toEqual(['cocinar_carne'])
    expect(validar(r.partida, { tipo: 'fabricar', receta: 'cocinar_carne' })).toBe('sin_campamento')
  })

  test('la Carne Asada se come: 35 de hambre y 15 de vida', () => {
    const r = jugar(conItems({ carne_asada: 1 }, { jugador: { hambre: 10, vida: 60 } }), { tipo: 'consumir', item: 'carne_asada' })
    expect(r.partida.jugador.hambre).toBe(45)
    expect(r.partida.jugador.vida).toBe(75)
  })
})

describe('consumir', () => {
  test('lo que no es comestible se rechaza; no tenerlo lo cobra el despachador', () => {
    expect(validar(conItems({ fibra: 1 }), { tipo: 'consumir', item: 'fibra' })).toBe('no_es_comestible')
    const p = conItems({})
    expect(validar(p, { tipo: 'consumir', item: 'miel' })).toBeNull()
    expect(costoDe(p, { tipo: 'consumir', item: 'miel' }).items).toEqual([{ item: 'miel', cantidad: 1 }])
  })

  test('la medicina cura lo que dice y emite curo; lo que no se tiene no se cura', () => {
    const r = jugar(conItems({ infusion_eucalipto: 1 }, { jugador: { enfermedades: ['envenenamiento', 'infeccion'] } }), { tipo: 'consumir', item: 'infusion_eucalipto' })
    expect(r.partida.jugador.enfermedades).toEqual(['envenenamiento'])
    expect(r.sucesos).toEqual([{ tipo: 'consumio', item: 'infusion_eucalipto' }, { tipo: 'curo', enfermedad: 'infeccion' }])
    const sano = jugar(conItems({ infusion_eucalipto: 1 }), { tipo: 'consumir', item: 'infusion_eucalipto' })
    expect(sano.sucesos).toEqual([{ tipo: 'consumio', item: 'infusion_eucalipto' }])
  })

  test('el agua turbia da 40 de sed con 35 % de disenteria; con Anticuerpos no se contrae', () => {
    const azar = azares([1])
    const r = jugar(conItems({ agua_turbia: 1 }, { jugador: { sed: 10, mutaciones: ['anticuerpos'] } }), { tipo: 'consumir', item: 'agua_turbia' }, azar)
    expect(r.partida.jugador.sed).toBe(50)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'prob', p: 0.35 }])
    expect(r.partida.jugador.enfermedades).toEqual([])
  })

  // El Zorro da 120 de hambre maxima; si despues se domestica a otro (el prototipo reemplaza al
  // seguidor, main.py:518 y :609), el hambre se queda en 120 con tope 100. Comer no la baja.
  test('subir nunca baja: el hambre por encima del tope se queda donde esta; lo demas sube', () => {
    const r = jugar(conItems({ miel: 1 }, { jugador: { hambre: 120, sed: 50, cordura: 50 } }), { tipo: 'consumir', item: 'miel' })
    expect(derivadas(r.partida).hambreMax).toBe(100)
    expect(r.partida.jugador.hambre).toBe(120)
    expect(r.partida.jugador.sed).toBe(60)
    expect(r.partida.jugador.cordura).toBe(65)
  })

  test('consumir no toca la partida que recibe', () => {
    const p = conItems({ miel: 1 }, { jugador: { hambre: 10 } })
    const antes = JSON.stringify(p)
    expect(manejar(p, { tipo: 'consumir', item: 'miel' }).partida.jugador.hambre).toBeGreaterThan(10)
    expect(JSON.stringify(p)).toBe(antes)
  })
})

describe('equipar', () => {
  test('con item: se pone en su ranura, sigue en el inventario y emite equipo', () => {
    const p = conItems({ lanza_caza: 1 })
    const r = jugar(p, { tipo: 'equipar', ranura: 'arma', item: 'lanza_caza' })
    expect(r.partida.jugador.equipo).toEqual({ arma: 'lanza_caza' })
    expect(r.partida.jugador.inventario).toEqual({ lanza_caza: 1 })
    expect(r.sucesos).toEqual([{ tipo: 'equipo', ranura: 'arma', item: 'lanza_caza' }])
    expect(derivadas(r.partida).dano).toBe(DERIVADAS_BASE.dano + 20)
  })

  test('rechazos con item: no_lo_tienes si no se tiene; no_es_equipo si no es equipo o no es de esa ranura', () => {
    const p = conItems({ casco_hueso: 1, fibra: 1 })
    expect(validar(p, { tipo: 'equipar', ranura: 'arma', item: 'lanza_caza' })).toBe('no_lo_tienes')
    expect(validar(p, { tipo: 'equipar', ranura: 'arma', item: 'casco_hueso' })).toBe('no_es_equipo')
    expect(validar(p, { tipo: 'equipar', ranura: 'arma', item: 'fibra' })).toBe('no_es_equipo')
    expect(validar(p, { tipo: 'equipar', ranura: 'cabeza', item: 'casco_hueso' })).toBeNull()
  })

  test('lo que ni se tiene ni es equipo: primero no_lo_tienes', () => {
    expect(validar(conItems({}), { tipo: 'equipar', ranura: 'arma', item: 'fibra' })).toBe('no_lo_tienes')
  })

  test('ponerse lo que ya se trae se acepta', () => {
    const p = conItems({ casco_hueso: 1 }, { jugador: { equipo: { cabeza: 'casco_hueso' } } })
    const r = jugar(p, { tipo: 'equipar', ranura: 'cabeza', item: 'casco_hueso' })
    expect(r.partida.jugador.equipo).toEqual({ cabeza: 'casco_hueso' })
  })

  test('sin item: se quita lo que haya y emite desequipo; con la ranura vacia, no_lo_tienes', () => {
    const p = conItems({ casco_hueso: 1, botas_piel: 1 }, { jugador: { equipo: { cabeza: 'casco_hueso', pies: 'botas_piel' } } })
    const r = jugar(p, { tipo: 'equipar', ranura: 'cabeza' })
    expect(r.partida.jugador.equipo).toEqual({ pies: 'botas_piel' })
    expect(r.sucesos).toEqual([{ tipo: 'desequipo', ranura: 'cabeza' }])
    expect(validar(r.partida, { tipo: 'equipar', ranura: 'cabeza' })).toBe('no_lo_tienes')
  })

  test('equipar y desequipar no tocan la partida que reciben', () => {
    const p = conItems({ casco_hueso: 1, lanza_caza: 1 }, { jugador: { equipo: { cabeza: 'casco_hueso' } } })
    const antes = JSON.stringify(p)
    expect(manejar(p, { tipo: 'equipar', ranura: 'arma', item: 'lanza_caza' }).partida.jugador.equipo.arma).toBe('lanza_caza')
    expect(manejar(p, { tipo: 'equipar', ranura: 'cabeza' }).partida.jugador.equipo.cabeza).toBeUndefined()
    expect(JSON.stringify(p)).toBe(antes)
  })
})

describe('descansar', () => {
  test('a la intemperie: 30 de energia, la cordura baja 10 y la vida no sube', () => {
    const p = partidaDePrueba({ jugador: { energia: 10, vida: 50, cordura: 50 } })
    const r = jugar(p, { tipo: 'descansar' })
    expect(r.partida.jugador.energia).toBe(10 + DESCANSO[0].da.energia)
    expect(r.partida.jugador.vida).toBe(50)
    expect(r.partida.jugador.cordura).toBe(40)
    expect(r.sucesos).toEqual([{ tipo: 'descanso_intemperie', variante: 0 }])
  })

  test('la variante de cada descanso sale de la corriente texto', () => {
    const fuera = jugar(partidaDePrueba({ jugador: { energia: 10 } }), { tipo: 'descansar' }, azares([], [0.41]))
    expect(fuera.sucesos).toEqual([{ tipo: 'descanso_intemperie', variante: 0.41 }])
    const dentro = jugar(partidaDePrueba({ jugador: { energia: 10 }, mundo: EN_CAMPAMENTO(1) }), { tipo: 'descansar' }, azares([], [0.73]))
    expect(dentro.sucesos).toEqual([{ tipo: 'descanso', nivel: 1, variante: 0.73 }])
  })

  test('en la casilla del campamento da lo de su nivel; en otra casilla, lo de la intemperie', () => {
    const p = partidaDePrueba({ jugador: { energia: 0, vida: 50, cordura: 50 }, mundo: EN_CAMPAMENTO(2) })
    const r = jugar(p, { tipo: 'descansar' })
    expect(r.partida.jugador.energia).toBe(80)
    expect(r.partida.jugador.vida).toBe(70)
    expect(r.partida.jugador.cordura).toBe(70)
    expect(r.sucesos).toEqual([{ tipo: 'descanso', nivel: 2, variante: 0 }])
    const lejos = partidaDePrueba({ jugador: { energia: 0 }, mundo: { campamento: { x: 0, y: 0, nivel: 3 } } })
    expect(jugar(lejos, { tipo: 'descansar' }).sucesos).toEqual([{ tipo: 'descanso_intemperie', variante: 0 }])
  })

  test('descansar no toca la partida que recibe', () => {
    const p = partidaDePrueba({ jugador: { energia: 10, cordura: 50 }, mundo: EN_CAMPAMENTO(2) })
    const antes = JSON.stringify(p)
    expect(manejar(p, { tipo: 'descansar' }).partida.jugador.energia).toBeGreaterThan(10)
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('descansar siempre se puede en el mapa, aun sin energia', () => {
    expect(validar(partidaDePrueba({ jugador: { energia: 0, hambre: 0, sed: 0 } }), { tipo: 'descansar' })).toBeNull()
  })
})

describe('meditar y rituales: en la casilla del campamento', () => {
  test('meditar sube la cordura y anota el hito medito', () => {
    const r = jugar(partidaDePrueba({ jugador: { cordura: 50 }, mundo: EN_CAMPAMENTO(1) }), { tipo: 'meditar' })
    expect(r.partida.jugador.cordura).toBe(50 + MEDITAR.cordura)
    expect(r.partida.jugador.hitos).toEqual(['medito'])
    expect(r.sucesos).toEqual([{ tipo: 'medito', cordura: MEDITAR.cordura }])
  })

  test('el suceso lleva el numero del catalogo aunque la cordura ya este en el tope', () => {
    const r = jugar(partidaDePrueba({ mundo: EN_CAMPAMENTO(1) }), { tipo: 'meditar' })
    expect(r.partida.jugador.cordura).toBe(100)
    expect(r.sucesos).toEqual([{ tipo: 'medito', cordura: MEDITAR.cordura }])
  })

  test('sin campamento o fuera de su casilla se rechaza', () => {
    expect(validar(partidaDePrueba(), { tipo: 'meditar' })).toBe('sin_campamento')
    expect(validar(partidaDePrueba({ mundo: { campamento: { x: 0, y: 0, nivel: 1 } } }), { tipo: 'meditar' })).toBe('fuera_del_campamento')
    const p = conItems({ ofrenda_lobo: 1 }, { mundo: { campamento: { x: 0, y: 0, nivel: 1 } } })
    expect(validar(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' })).toBe('fuera_del_campamento')
  })

  test('meditar y el ritual no tocan la partida que reciben', () => {
    const p = conItems({ ofrenda_lobo: 1 }, { jugador: { cordura: 50, bendiciones: [{ id: 'lobo', restan: 2 }] }, mundo: EN_CAMPAMENTO(1) })
    const antes = JSON.stringify(p)
    expect(manejar(p, { tipo: 'meditar' }).partida.jugador.hitos).toEqual(['medito'])
    expect(manejar(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' }).partida.jugador.bendiciones).toEqual([{ id: 'lobo', restan: BENDICION.lobo.turnos + 1 }])
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('el ritual otorga la bendicion de su ofrenda, y la ofrenda la cobra el despachador', () => {
    const p = conItems({ ofrenda_lobo: 1 }, { mundo: EN_CAMPAMENTO(1) })
    expect(costoDe(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' }).items).toEqual([{ item: 'ofrenda_lobo', cantidad: 1 }])
    const r = jugar(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' })
    expect(r.partida.jugador.bendiciones).toEqual([{ id: 'lobo', restan: BENDICION.lobo.turnos + 1 }])
    expect(r.partida.jugador.inventario).toEqual({})
    expect(r.sucesos).toEqual([{ tipo: 'ritual', bendicion: 'lobo', turnos: BENDICION.lobo.turnos }])
    expect(derivadas(r.partida).dano).toBe(DERIVADAS_BASE.dano + 8)
  })

  // Decision del dueno del 2026-12-08: cambia al prototipo, que apilaba (main.py:978-986).
  test('un ritual repetido no se apila: renueva el reloj, una sola entrada y el bono una vez', () => {
    const p = conItems({ ofrenda_lobo: 2, ofrenda_bufalo: 1 }, { mundo: EN_CAMPAMENTO(1), jugador: { bendiciones: [{ id: 'bufalo', restan: 4 }] } })
    const primero = jugar(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' })
    const conReloj = { ...primero.partida, jugador: { ...primero.partida.jugador, bendiciones: [{ id: 'bufalo' as const, restan: 4 }, { id: 'lobo' as const, restan: 2 }] } }
    const segundo = jugar(conReloj, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' })
    expect(segundo.partida.jugador.bendiciones).toEqual([{ id: 'bufalo', restan: 4 }, { id: 'lobo', restan: BENDICION.lobo.turnos + 1 }])
    expect(segundo.partida.jugador.inventario).toEqual({ ofrenda_bufalo: 1 })
    expect(segundo.sucesos).toEqual([{ tipo: 'ritual', bendicion: 'lobo', turnos: BENDICION.lobo.turnos }])
    expect(derivadas(segundo.partida).dano).toBe(DERIVADAS_BASE.dano + 8)
  })

  // Contrato, seccion 7: el turno del ritual no cuenta para su bendicion. El Lobo dura 8 turnos: tras
  // el ritual y su iniciarTurno le quedan 8; el bono sigue en la 8a jugada que gasta turno despues
  // del ritual y en la 9a ya no esta. Igual al renovar.
  test('la bendicion dura los turnos del catalogo contados despues del ritual, tambien al renovar', () => {
    const duracion = (bendiciones: Partida['jugador']['bendiciones']) => {
      const p = conItems({ ofrenda_lobo: 1 }, { mundo: EN_CAMPAMENTO(1), jugador: { bendiciones } })
      let q = iniciarTurno(jugar(p, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' }).partida, azares([])).partida
      const restanTrasElRitual = q.jugador.bendiciones.find((b) => b.id === 'lobo')?.restan
      // El manejador de cada jugada ve las derivadas antes del iniciarTurno de esa jugada.
      const dano: number[] = []
      for (let jugada = 1; jugada <= BENDICION.lobo.turnos + 1; jugada++) {
        dano.push(derivadas(q).dano)
        q = iniciarTurno(q, azares([])).partida
      }
      return { restanTrasElRitual, dano }
    }
    const conBono = Array(BENDICION.lobo.turnos).fill(DERIVADAS_BASE.dano + 8)
    for (const r of [duracion([]), duracion([{ id: 'lobo', restan: 1 }])]) {
      expect(r.restanTrasElRitual).toBe(BENDICION.lobo.turnos)
      expect(r.dano).toEqual([...conBono, DERIVADAS_BASE.dano])
    }
  })

  test('lo que no es ofrenda se rechaza', () => {
    expect(validar(conItems({ fibra: 1 }, { mundo: EN_CAMPAMENTO(1) }), { tipo: 'ritual', ofrenda: 'fibra' })).toBe('no_es_ofrenda')
  })
})
