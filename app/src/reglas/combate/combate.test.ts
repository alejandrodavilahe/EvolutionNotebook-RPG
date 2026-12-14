// Las reglas de Combate, tribu y oportunidades, una prueba por regla y por motivo de rechazo
// (encargo de la ola 2; contrato, seccion 15, "Respuestas durante la ola 2"). Se prueban las
// funciones de combate/ directamente; jugador/ y mundo/ son las piezas reales de la ola 1.
// Cada numero se lee del catalogo; las probabilidades se fijan sobre `pedidos()`.

import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  ACCION, CAZADOR, COMBATE, COSTO_FIJO, DERIVADAS_BASE, ENEMIGO, LISTA_ENEMIGOS, LISTA_OPORTUNIDADES, OPORTUNIDAD,
  TIPOS_ACCION, TRIBU, TROFEOS,
} from '../catalogo'
import { abrirCombate, casillaActual, cuantos } from '../comun'
import type { AzarGuionizado } from '../azar'
import * as jugador from '../jugador'
import { derivadas } from '../jugador'
import * as mundo from '../mundo'
import { azares, conCasilla, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import { CAMPOS_SUCESO } from '../tipos'
import type {
  Accion, Azares, EnemigoId, Jugador, Oportunidad, OportunidadId, OrigenCombate, Partida, Resultado, Suceso,
} from '../tipos'
import { manejadores, validar } from '.'

afterEach(() => {
  vi.restoreAllMocks()
})

// Todo suceso que pasa por `correr` se junta aqui, para revisar sus campos al final.
const VISTOS: Suceso[] = []

function correr(p: Partida, accion: Accion, azar: Azares = azares([])): Resultado {
  const m = manejadores[accion.tipo]
  if (!m) throw new Error(`combate/ no tiene manejador para '${accion.tipo}'`)
  const r = m(p, accion, azar)
  VISTOS.push(...r.sucesos)
  return r
}

interface OpcionesCombate { vida?: number; flechasDisparadas?: number; origen?: OrigenCombate; jugador?: Parcial<Jugador> }

// Una partida en combate contra `enemigo`, abierta con `abrirCombate`, con la vida del enemigo y
// las flechas ya disparadas que diga la prueba.
function enCombate(enemigo: EnemigoId, o: OpcionesCombate = {}): Partida {
  const p = abrirCombate(partidaDePrueba({ jugador: o.jugador }), enemigo, o.origen ?? 'busqueda')
  if (p.fase.tipo !== 'combate') throw new Error('abrirCombate no abrio el combate')
  return { ...p, fase: { ...p.fase, vida: o.vida ?? p.fase.vida, flechasDisparadas: o.flechasDisparadas ?? 0 } }
}

const enOportunidad = (oportunidad: OportunidadId, jugador?: Parcial<Jugador>): Partida =>
  partidaDePrueba({ fase: { tipo: 'oportunidad', oportunidad }, jugador })

const miembro = (reputacion: number, jefe = false): Parcial<Jugador> => ({ tribu: { miembro: true, reputacion, jefe } })
const NO_MIEMBRO: Parcial<Jugador> = { tribu: { miembro: false, reputacion: 0, jefe: false } }

const ATACAR: Accion = { tipo: 'atacar' }
const DISPARAR: Accion = { tipo: 'disparar' }
const CUBRIR: Accion = { tipo: 'cubrir' }
const HUIR: Accion = { tipo: 'huir' }
const DOMESTICAR: Accion = { tipo: 'domesticar' }
const APROVECHAR: Accion = { tipo: 'aprovechar' }
const IGNORAR: Accion = { tipo: 'ignorar' }
const DONAR: Accion = { tipo: 'donarTribu' }
const RETAR: Accion = { tipo: 'retarJefe' }

// Los items de costo se leen de la tabla de costos: aqui no se escriben ids de items.
const FLECHA = COSTO_FIJO.disparar!.items![0].item
const CORREA = COSTO_FIJO.domesticar!.items![0].item
const CARNE_DONADA = COSTO_FIJO.donarTribu!.items![0].item
const HUMO = LISTA_OPORTUNIDADES.find((o) => o.especial === 'tribu')!.id
const HERIDO = LISTA_OPORTUNIDADES.find((o) => o.especial === 'seguidor')!.id

// Los enemigos de las pruebas, con lo que de ellos se supone.
const LEON: EnemigoId = 'leon_salvaje'       // dano 30, sin contagia, sin trofeo, sin seguidor
const COYOTE: EnemigoId = 'coyote'           // dano 15, sin contagia, sin trofeo, sin seguidor
const RANA: EnemigoId = 'rana_dardo'         // dano 5, contagia
const LOBO: EnemigoId = 'lobo_gris'          // trofeo y seguidor `lobo`
const PERRO: EnemigoId = 'perro_salvaje'     // seguidor; vida 25
const ESCORPION: EnemigoId = 'escorpion_gigante' // un renglon del botin puede salir en 0

test('los enemigos de las pruebas son lo que las pruebas suponen', () => {
  for (const e of [LEON, COYOTE]) {
    expect(ENEMIGO[e].contagia, e).toBeUndefined()
    expect(ENEMIGO[e].trofeo, e).toBeUndefined()
    expect(ENEMIGO[e].seguidor, e).toBeUndefined()
  }
  expect(ENEMIGO[RANA].contagia).toBeDefined()
  expect(ENEMIGO[LOBO]).toMatchObject({ trofeo: 'lobo', seguidor: 'lobo' })
  expect(ENEMIGO[LOBO].contagia).toBeUndefined()
  expect(ENEMIGO[PERRO].seguidor).toBeDefined()
  expect(ENEMIGO[ESCORPION].botin.some((b) => b.min === 0)).toBe(true)
  expect(ENEMIGO[ESCORPION].contagia).toBeDefined()
})

describe('atacar', () => {
  test('golpea con el dano de derivadas; si el enemigo no cae, golpea de vuelta con factorGolpe.atacar menos la defensa', () => {
    // Brazos de gorila y piel gruesa: dano 11 y defensa 5, distintos de los de base.
    const p = enCombate(LEON, { jugador: { mutaciones: ['brazos_gorila', 'piel_gruesa'] } })
    const d = derivadas(p)
    expect([d.dano, d.defensa]).toEqual([11, 5])
    const azar = azares([1])
    const r = correr(p, ATACAR, azar)
    const entra = Math.floor(ENEMIGO[LEON].dano * COMBATE.factorGolpe.atacar) - d.defensa
    expect(r.sucesos).toEqual([
      { tipo: 'golpeo', enemigo: LEON, dano: d.dano },
      { tipo: 'recibio_golpe', enemigo: LEON, dano: entra },
    ])
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', vida: ENEMIGO[LEON].vida - d.dano })
    expect(r.partida.jugador.vida).toBe(p.jugador.vida - entra)
    expect(azar.mundo.pedidos()).toEqual([])
  })

  // main.py:426: "if current_enemy["hp"] <= 0".
  test('el enemigo cae cuando su vida llega exactamente a 0', () => {
    const r = correr(enCombate(COYOTE, { vida: derivadas(partidaDePrueba()).dano }), ATACAR, azares(ENEMIGO[COYOTE].botin.map((b) => b.min)))
    expect(r.sucesos.map((s) => s.tipo)).toContain('vencio')
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
  })

  test('el golpe que entra es al menos 1, y uno de 1 no tira el contagio', () => {
    const p = enCombate(RANA, { vida: 1000, jugador: { mutaciones: ['piel_gruesa'] } })
    expect(Math.floor(ENEMIGO[RANA].dano * COMBATE.factorGolpe.atacar) - derivadas(p).defensa).toBeLessThanOrEqual(0)
    const azar = azares([1])
    const r = correr(p, ATACAR, azar)
    expect(r.sucesos).toContainEqual({ tipo: 'recibio_golpe', enemigo: RANA, dano: 1 })
    expect(r.partida.jugador.vida).toBe(p.jugador.vida - 1)
    expect(azar.mundo.pedidos()).toEqual([])
  })

  test('el golpe que deja la vida en 0 mata con causa enemigo y la fase queda en muerto', () => {
    const r = correr(enCombate(LEON, { jugador: { vida: 10 } }), ATACAR)
    expect(r.partida.jugador.vida).toBe(0)
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'enemigo', enemigo: LEON } })
    expect(r.sucesos.map((s) => s.tipo)).toEqual(['golpeo', 'recibio_golpe'])
  })

  test('el golpe que mata no contagia: no se pide la probabilidad (respuesta 2 de la ola 2)', () => {
    const serpiente: EnemigoId = 'serpiente_cascabel'
    expect(ENEMIGO[serpiente].contagia).toBeDefined()
    expect(ENEMIGO[serpiente].dano).toBeGreaterThan(COMBATE.danoMinimoContagio)
    const azar = azares([1])
    const r = correr(enCombate(serpiente, { vida: 1000, jugador: { vida: ENEMIGO[serpiente].dano } }), ATACAR, azar)
    expect(r.partida.fase.tipo).toBe('muerto')
    expect(azar.mundo.pedidos()).toEqual([])
    expect(r.partida.jugador.enfermedades).toEqual([])
    expect(r.sucesos.map((s) => s.tipo)).not.toContain('contrajo')
  })

  // Auditoria de la ola 2, ronda 1, hueco 1: todas las pruebas dictaban 1 a esta tirada.
  test('con la tirada del contagio en 0, ningun enemigo que contagia deja enfermedad ni contrajo', () => {
    const contagian = LISTA_ENEMIGOS.filter((e) => e.contagia)
    expect(contagian.length).toBeGreaterThan(5)
    for (const e of contagian) {
      expect(Math.floor(e.dano * COMBATE.factorGolpe.atacar), e.id).toBeGreaterThan(COMBATE.danoMinimoContagio)
      const azar = azares([0])
      const r = correr(enCombate(e.id, { vida: 1000 }), ATACAR, azar)
      expect(azar.mundo.pedidos(), e.id).toEqual([{ tipo: 'prob', p: e.contagia!.prob }])
      expect(r.partida.jugador.enfermedades, e.id).toEqual([])
      expect(r.sucesos.map((s) => s.tipo), e.id).not.toContain('contrajo')
    }
  })

  test('si ya tiene la enfermedad, la probabilidad se tira igual y no hay contrajo', () => {
    const serpiente: EnemigoId = 'serpiente_cascabel'
    const e = ENEMIGO[serpiente].contagia!
    const azar = azares([1])
    const r = correr(enCombate(serpiente, { vida: 1000, jugador: { enfermedades: [e.enfermedad] } }), ATACAR, azar)
    expect(azar.mundo.pedidos()).toHaveLength(1)
    expect(r.partida.jugador.enfermedades).toEqual([e.enfermedad])
    expect(r.sucesos.map((s) => s.tipo)).not.toContain('contrajo')
  })
})

describe('disparar', () => {
  test('sin_arco si no se tiene el arco; con el arco y sin flechas, validar no rechaza: la flecha es costo', () => {
    expect(validar(enCombate(LEON, { jugador: { inventario: { [FLECHA]: 5 } } }), DISPARAR)).toBe('sin_arco')
    expect(validar(enCombate(LEON, { jugador: { inventario: { [COMBATE.arco]: 1 } } }), DISPARAR)).toBeNull()
  })

  test('dano por factorDisparo, cuenta la flecha, y el enemigo responde con factorGolpe.disparar; no toca el inventario', () => {
    const inventario = { [COMBATE.arco]: 1, [FLECHA]: 3 }
    const p = enCombate(LEON, { flechasDisparadas: 2, jugador: { inventario, mutaciones: ['brazos_gorila'] } })
    const dano = Math.floor(derivadas(p).dano * COMBATE.factorDisparo)
    expect(dano).toBe(16)
    const entra = Math.floor(ENEMIGO[LEON].dano * COMBATE.factorGolpe.disparar)
    const r = correr(p, DISPARAR)
    expect(r.sucesos).toEqual([
      { tipo: 'disparo', enemigo: LEON, dano },
      { tipo: 'recibio_golpe', enemigo: LEON, dano: entra },
    ])
    expect(r.partida.fase).toMatchObject({ vida: ENEMIGO[LEON].vida - dano, flechasDisparadas: 3 })
    expect(r.partida.jugador.vida).toBe(p.jugador.vida - entra)
    expect(r.partida.jugador.inventario).toEqual(inventario)
  })
})

describe('cubrir', () => {
  test('no golpea; el enemigo pega con factorGolpe.cubrir menos la defensa y se emite se_cubrio', () => {
    const p = enCombate(LEON, { vida: 40 })
    const entra = Math.floor(ENEMIGO[LEON].dano * COMBATE.factorGolpe.cubrir)
    const r = correr(p, CUBRIR)
    expect(r.sucesos).toEqual([{ tipo: 'se_cubrio', enemigo: LEON, dano: entra }])
    expect(r.partida.fase).toEqual(p.fase)
    expect(r.partida.jugador.vida).toBe(p.jugador.vida - entra)
  })
})

describe('huir', () => {
  test('tira con probHuir; si sale: huyo, alTerminarCombate con huida ANTES de volver al mapa', () => {
    const fases: string[] = []
    const espia = vi.spyOn(mundo, 'alTerminarCombate').mockImplementation((partida) => {
      fases.push(partida.fase.tipo)
      return partida
    })
    const azar = azares([1])
    const r = correr(enCombate(COYOTE, { origen: 'guardian' }), HUIR, azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'prob', p: COMBATE.probHuir }])
    expect(espia).toHaveBeenCalledTimes(1)
    expect(espia.mock.calls[0].slice(1)).toEqual(['guardian', COYOTE, 'huida'])
    expect(fases).toEqual(['combate'])
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
    expect(r.sucesos).toEqual([{ tipo: 'huyo', enemigo: COYOTE, variante: 0 }])
  })

  test('si falla: golpe con factorGolpe.huidaFallida, huida_fallida, sigue el combate y la energia no la toca', () => {
    const p = enCombate(LEON)
    const entra = Math.floor(ENEMIGO[LEON].dano * COMBATE.factorGolpe.huidaFallida)
    const r = correr(p, HUIR, azares([0]))
    expect(r.sucesos).toEqual([{ tipo: 'huida_fallida', enemigo: LEON, dano: entra }])
    expect(r.partida.fase).toEqual(p.fase)
    expect(r.partida.jugador.vida).toBe(p.jugador.vida - entra)
    expect(r.partida.jugador.energia).toBe(p.jugador.energia)
  })

  test('huir de un guardian no agota su casilla (con el alTerminarCombate real)', () => {
    const p = conCasilla(enCombate(COYOTE, { origen: 'guardian' }), 10, 10, { especial: 'guardian' })
    const r = correr(p, HUIR, azares([1]))
    expect(casillaActual(r.partida).agotada).toBe(false)
  })
})

describe('domesticar', () => {
  test('no_domesticable si el enemigo no declara seguidor', () => {
    expect(validar(enCombate(COYOTE, { vida: 1 }), DOMESTICAR)).toBe('no_domesticable')
  })

  test('enemigo_fuerte si su vida no esta por debajo de umbralDomesticar de su maximo', () => {
    const umbral = ENEMIGO[PERRO].vida * COMBATE.umbralDomesticar
    expect(Number.isInteger(umbral)).toBe(true)
    expect(validar(enCombate(PERRO, { vida: umbral }), DOMESTICAR)).toBe('enemigo_fuerte')
    expect(validar(enCombate(PERRO, { vida: umbral - 1 }), DOMESTICAR)).toBeNull()
  })

  test('con los dos motivos sale no_domesticable (respuesta 3 de la ola 2)', () => {
    expect(validar(enCombate(COYOTE), DOMESTICAR)).toBe('no_domesticable')
  })

  test('sin correa validar no rechaza: la correa es costo', () => {
    expect(cuantos(enCombate(PERRO, { vida: 1 }), CORREA)).toBe(0)
    expect(validar(enCombate(PERRO, { vida: 1 }), DOMESTICAR)).toBeNull()
  })

  test('reemplaza al seguidor con reloj 0, sin golpe de vuelta, botin, trofeo ni azar; termina como domesticado', () => {
    const espia = vi.spyOn(mundo, 'alTerminarCombate')
    const p = enCombate(LOBO, { vida: 1, origen: 'migracion', jugador: { seguidor: { id: 'perro_salvaje', reloj: 7 }, inventario: { [CORREA]: 1 } } })
    const azar = azares([1])
    const r = correr(p, DOMESTICAR, azar)
    expect(r.partida.jugador.seguidor).toEqual({ id: ENEMIGO[LOBO].seguidor, reloj: 0 })
    expect(r.sucesos).toEqual([{ tipo: 'domestico', enemigo: LOBO, seguidor: ENEMIGO[LOBO].seguidor }])
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
    expect(r.partida.jugador.vida).toBe(p.jugador.vida)
    expect(r.partida.jugador.trofeos).toEqual([])
    expect(r.partida.jugador.inventario).toEqual({ [CORREA]: 1 })
    expect(azar.mundo.pedidos()).toEqual([])
    expect(espia.mock.calls.map((c) => c.slice(1))).toEqual([['migracion', LOBO, 'domesticado']])
  })

  test('domesticar una migracion la quita del mapa (con el alTerminarCombate real)', () => {
    const p0 = enCombate(LOBO, { vida: 1, origen: 'migracion' })
    const p = { ...p0, mundo: { ...p0.mundo, migraciones: [{ x: 10, y: 10, enemigo: LOBO, restan: 5 }] } }
    expect(correr(p, DOMESTICAR).partida.mundo.migraciones).toEqual([])
  })
})

describe('vencer', () => {
  test('el orden: golpe, vencio, trofeo, un obtuvo por renglon, flechas_recuperadas; el azar, botin y despues flechas', () => {
    const botin = ENEMIGO[LOBO].botin
    const guion = [...botin.map((b) => b.max), 1, 0, 1]
    const azar = azares(guion)
    const r = correr(enCombate(LOBO, { vida: 1, flechasDisparadas: 3 }), ATACAR, azar)
    expect(azar.mundo.pedidos()).toEqual([
      ...botin.map((b) => ({ tipo: 'entero', min: b.min, max: b.max })),
      ...[1, 2, 3].map(() => ({ tipo: 'prob', p: COMBATE.probRecuperarFlecha })),
    ])
    expect(r.sucesos).toEqual([
      { tipo: 'golpeo', enemigo: LOBO, dano: derivadas(r.partida).dano },
      { tipo: 'vencio', enemigo: LOBO, variante: 0 },
      { tipo: 'trofeo', trofeo: ENEMIGO[LOBO].trofeo },
      ...botin.map((b) => ({ tipo: 'obtuvo', item: b.item, cantidad: b.max })),
      { tipo: 'flechas_recuperadas', cantidad: 2 },
    ])
    for (const b of botin) expect(cuantos(r.partida, b.item)).toBe(b.max)
    expect(cuantos(r.partida, FLECHA)).toBe(2)
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
  })

  test('disparar tambien vence, y la flecha que derriba cuenta para recuperar', () => {
    const botin = ENEMIGO[COYOTE].botin
    const azar = azares([...botin.map((b) => b.min), 1])
    const r = correr(enCombate(COYOTE, { vida: 1, jugador: { inventario: { [COMBATE.arco]: 1 } } }), DISPARAR, azar)
    expect(r.sucesos.map((s) => s.tipo)).toEqual(['disparo', 'vencio', 'obtuvo', 'obtuvo', 'obtuvo', 'flechas_recuperadas'])
    expect(azar.mundo.pedidos().filter((x) => x.tipo === 'prob')).toHaveLength(1)
    expect(cuantos(r.partida, FLECHA)).toBe(1)
  })

  test('un renglon del botin que sale en 0 no se anuncia ni entra al inventario', () => {
    const botin = ENEMIGO[ESCORPION].botin
    const guion = botin.map((b) => (b.min === 0 ? 0 : b.max))
    const r = correr(enCombate(ESCORPION, { vida: 1 }), ATACAR, azares(guion))
    const obtuvo = r.sucesos.filter((s) => s.tipo === 'obtuvo')
    expect(obtuvo).toEqual(botin.filter((b) => b.min > 0).map((b) => ({ tipo: 'obtuvo', item: b.item, cantidad: b.max })))
    for (const b of botin.filter((x) => x.min === 0)) expect(b.item in r.partida.jugador.inventario).toBe(false)
  })

  test('sin flechas disparadas no se tira ninguna; si no se recupera ninguna, no hay flechas_recuperadas', () => {
    const minimo = ENEMIGO[COYOTE].botin.map((b) => b.min)
    const sinDisparar = azares([...minimo, 0])
    correr(enCombate(COYOTE, { vida: 1 }), ATACAR, sinDisparar)
    expect(sinDisparar.mundo.pedidos().filter((x) => x.tipo === 'prob')).toEqual([])

    const r = correr(enCombate(COYOTE, { vida: 1, flechasDisparadas: 2 }), ATACAR, azares([...minimo, 0, 0]))
    expect(r.sucesos.map((s) => s.tipo)).not.toContain('flechas_recuperadas')
    expect(cuantos(r.partida, FLECHA)).toBe(0)
  })

  test('sube hambreAlVencer de hambre con el tope de derivadas', () => {
    const minimo = ENEMIGO[COYOTE].botin.map((b) => b.min)
    const conHambre = correr(enCombate(COYOTE, { vida: 1, jugador: { hambre: 40 } }), ATACAR, azares(minimo))
    expect(conHambre.partida.jugador.hambre).toBe(40 + COMBATE.hambreAlVencer)
    const lleno = correr(enCombate(COYOTE, { vida: 1, jugador: { hambre: 95 } }), ATACAR, azares(minimo))
    expect(lleno.partida.jugador.hambre).toBe(derivadas(lleno.partida).hambreMax)
    // El zorro sube el maximo a 120: el tope sale de derivadas, no de 100.
    const zorro = enCombate(COYOTE, { vida: 1, jugador: { hambre: 95, seguidor: { id: 'zorro', reloj: 0 } } })
    expect(derivadas(zorro).hambreMax).toBeGreaterThan(95 + COMBATE.hambreAlVencer)
    expect(correr(zorro, ATACAR, azares(minimo)).partida.jugador.hambre).toBe(95 + COMBATE.hambreAlVencer)
  })

  // El orden literal de la respuesta 1 de la ola 2, con flechas recuperadas: la roja 2 compara dos
  // salidas del mismo vencer y no lo ve (auditoria de la ola 2, ronda 1, hueco 4).
  test('vencer al jefe: tribu.jefe y fue_jefe; sucesos en su orden literal, flechas_recuperadas antes de es_jefe', () => {
    const jefe = TRIBU.jefe
    const botin = ENEMIGO[jefe].botin
    const p = enCombate(jefe, { vida: 1, flechasDisparadas: 2, origen: 'tribu', jugador: miembro(TRIBU.reputacionParaRetar) })
    const r = correr(p, ATACAR, azares([...botin.map((b) => b.min), 1, 1]))
    expect(r.sucesos).toEqual([
      { tipo: 'golpeo', enemigo: jefe, dano: derivadas(p).dano },
      { tipo: 'vencio', enemigo: jefe, variante: 0 },
      { tipo: 'trofeo', trofeo: ENEMIGO[jefe].trofeo },
      ...botin.map((b) => ({ tipo: 'obtuvo', item: b.item, cantidad: b.min })),
      { tipo: 'flechas_recuperadas', cantidad: 2 },
      { tipo: 'es_jefe' },
    ])
    expect(r.partida.jugador.tribu).toEqual({ miembro: true, reputacion: TRIBU.reputacionParaRetar, jefe: true })
    expect(r.partida.jugador.hitos).toEqual(['fue_jefe'])
    expect(r.partida.jugador.conceptos).toEqual(p.jugador.conceptos)   // el concepto lo da revisarConceptos
  })

  // Auditoria de la ola 2, ronda 1, hueco 3: con la lista vacia, `[trofeo]` y `[...lista, trofeo]`
  // dan lo mismo.
  test('con los trofeos de las otras familias ya ganados, vencer agrega el suyo y conserva los demas', () => {
    const conTrofeo = LISTA_ENEMIGOS.filter((x) => x.trofeo)
    // Guarda propia (auditoria, ronda 2, hueco 3): una lista vacia pasaria sin afirmar nada.
    expect(new Set(conTrofeo.map((e) => e.trofeo))).toEqual(new Set(TROFEOS))
    for (const e of conTrofeo) {
      const otros = TROFEOS.filter((t) => t !== e.trofeo)
      const r = correr(enCombate(e.id, { vida: 1, jugador: { trofeos: otros } }), ATACAR, azares(e.botin.map((b) => b.min)))
      expect(r.partida.jugador.trofeos, e.id).toEqual([...otros, e.trofeo])
      expect(r.sucesos, e.id).toContainEqual({ tipo: 'trofeo', trofeo: e.trofeo })
    }
  })

  // comun.ts, ddce361: por encima del tope (el seguidor que subia el maximo ya no esta), subir no baja.
  test('con el hambre por encima del tope, vencer no la baja al tope', () => {
    const p = enCombate(COYOTE, { vida: 1, jugador: { hambre: 118 } })
    expect(derivadas(p).hambreMax).toBeLessThan(118)
    const r = correr(p, ATACAR, azares(ENEMIGO[COYOTE].botin.map((b) => b.min)))
    expect(r.partida.jugador.hambre).toBe(118)
  })

  test('vencer a otro enemigo no toca la tribu ni anota fue_jefe', () => {
    const p = enCombate(COYOTE, { vida: 1, jugador: miembro(50) })
    const r = correr(p, ATACAR, azares(ENEMIGO[COYOTE].botin.map((b) => b.min)))
    expect(r.partida.jugador.tribu).toEqual(p.jugador.tribu)
    expect(r.partida.jugador.hitos).toEqual([])
  })

  test('al vencer, alTerminarCombate recibe victoria con su origen, ANTES de volver al mapa', () => {
    const fases: string[] = []
    const espia = vi.spyOn(mundo, 'alTerminarCombate').mockImplementation((partida) => {
      fases.push(partida.fase.tipo)
      return partida
    })
    correr(enCombate(COYOTE, { vida: 1, origen: 'migracion' }), ATACAR, azares(ENEMIGO[COYOTE].botin.map((b) => b.min)))
    expect(espia.mock.calls.map((c) => c.slice(1))).toEqual([['migracion', COYOTE, 'victoria']])
    expect(fases).toEqual(['combate'])
  })

  test('vencer a un guardian agota su casilla (con el alTerminarCombate real)', () => {
    const p = conCasilla(enCombate(COYOTE, { vida: 1, origen: 'guardian' }), 10, 10, { especial: 'guardian' })
    const r = correr(p, ATACAR, azares(ENEMIGO[COYOTE].botin.map((b) => b.min)))
    expect(casillaActual(r.partida).agotada).toBe(true)
  })
})

describe('aprovechar', () => {
  const comunes = LISTA_OPORTUNIDADES.filter((o) => !o.especial)

  // Lo que deja una oportunidad sin especial, leido del catalogo: el botin sale en su maximo y el
  // riesgo ocurre.
  function esperado(o: Oportunidad, antes: Partida) {
    const botin = o.botin ?? []
    const d = derivadas(antes)
    return {
      pedidos: [
        ...botin.map((b) => ({ tipo: 'entero', min: b.min, max: b.max })),
        ...(o.riesgo ? [{ tipo: 'prob', p: o.riesgo.prob }] : []),
      ],
      sucesos: [
        { tipo: 'oportunidad_aprovechada', oportunidad: o.id },
        ...botin.filter((b) => b.max > 0).map((b) => ({ tipo: 'obtuvo', item: b.item, cantidad: b.max })),
        ...(o.riesgo ? [{ tipo: 'contrajo', enfermedad: o.riesgo.enfermedad }] : []),
      ],
      hambre: Math.min(d.hambreMax, antes.jugador.hambre + (o.sube?.hambre ?? 0)),
      sed: Math.min(d.sedMax, antes.jugador.sed + (o.sube?.sed ?? 0)),
    }
  }

  test('cada oportunidad sin especial: botin, lo que sube y su riesgo, leidos del catalogo', () => {
    expect(comunes.length).toBeGreaterThan(2)
    for (const o of comunes) {
      const p = enOportunidad(o.id, { hambre: 10, sed: 10 })
      const e = esperado(o, p)
      const guion = [...(o.botin ?? []).map((b) => b.max), ...(o.riesgo ? [1] : [])]
      const azar = azares(guion)
      const r = correr(p, APROVECHAR, azar)
      expect(azar.mundo.pedidos(), o.id).toEqual(e.pedidos)
      expect(r.sucesos, o.id).toEqual(e.sucesos)
      expect([r.partida.jugador.hambre, r.partida.jugador.sed], o.id).toEqual([e.hambre, e.sed])
      for (const b of o.botin ?? []) expect(cuantos(r.partida, b.item), `${o.id}: ${b.item}`).toBe(b.max)
      expect(r.partida.jugador.enfermedades, o.id).toEqual(o.riesgo ? [o.riesgo.enfermedad] : [])
      expect(r.partida.fase, o.id).toEqual({ tipo: 'mapa' })
      expect(r.partida.jugador.energia, `${o.id}: la energia es costo`).toBe(p.jugador.energia)
    }
  })

  test('un renglon del botin que sale en 0 no se anuncia', () => {
    const o = comunes.find((x) => x.botin?.some((b) => b.min === 0))!
    const guion = [...o.botin!.map((b) => (b.min === 0 ? 0 : b.max)), ...(o.riesgo ? [0] : [])]
    const r = correr(enOportunidad(o.id), APROVECHAR, azares(guion))
    const ceros = o.botin!.filter((b) => b.min === 0).map((b) => b.item)
    expect(r.sucesos.filter((s) => s.tipo === 'obtuvo' && ceros.includes(s.item))).toEqual([])
  })

  test('lo que sube respeta el tope de derivadas', () => {
    const o = comunes.find((x) => x.sube?.hambre && x.sube?.sed)!
    const r = correr(enOportunidad(o.id, { hambre: 99, sed: 99 }), APROVECHAR, azares([...(o.botin ?? []).map((b) => b.min), ...(o.riesgo ? [0] : [])]))
    expect([r.partida.jugador.hambre, r.partida.jugador.sed]).toEqual([100, 100])
    const zorro = enOportunidad(o.id, { hambre: 99, sed: 99, seguidor: { id: 'zorro', reloj: 0 } })
    const r2 = correr(zorro, APROVECHAR, azares([...(o.botin ?? []).map((b) => b.min), ...(o.riesgo ? [0] : [])]))
    expect([r2.partida.jugador.hambre, r2.partida.jugador.sed]).toEqual([
      Math.min(derivadas(zorro).hambreMax, 99 + o.sube!.hambre!), Math.min(derivadas(zorro).sedMax, 99 + o.sube!.sed!),
    ])
    expect(r2.partida.jugador.hambre).toBeGreaterThan(100)
  })

  // Auditoria de la ola 2, ronda 1, hueco 2: el riesgo en 0 nunca se dictaba.
  test('con el riesgo en 0, ninguna oportunidad con riesgo deja enfermedad ni contrajo', () => {
    const conRiesgo = LISTA_OPORTUNIDADES.filter((o) => o.riesgo)
    expect(conRiesgo.length).toBeGreaterThan(1)
    for (const o of conRiesgo) {
      const azar = azares([...(o.botin ?? []).map((b) => b.min), 0])
      const r = correr(enOportunidad(o.id), APROVECHAR, azar)
      expect(azar.mundo.pedidos().at(-1), o.id).toEqual({ tipo: 'prob', p: o.riesgo!.prob })
      expect(r.partida.jugador.enfermedades, o.id).toEqual([])
      expect(r.sucesos.map((s) => s.tipo), o.id).not.toContain('contrajo')
    }
  })

  test('con hambre y sed por encima del tope, lo que sube no las baja al tope', () => {
    const o = comunes.find((x) => x.sube?.hambre && x.sube?.sed)!
    const p = enOportunidad(o.id, { hambre: 118, sed: 118 })
    expect([derivadas(p).hambreMax, derivadas(p).sedMax].every((m) => m < 118)).toBe(true)
    const r = correr(p, APROVECHAR, azares([...(o.botin ?? []).map((b) => b.min), ...(o.riesgo ? [0] : [])]))
    expect([r.partida.jugador.hambre, r.partida.jugador.sed]).toEqual([118, 118])
  })

  // Auditoria de la ola 2, ronda 2, hueco 4: en el catalogo los dos topes valen siempre lo mismo,
  // asi que la sed con el tope del hambre pasaba. Se simula derivadas con topes distintos.
  test('el hambre sube hasta hambreMax y la sed hasta sedMax (derivadas simulada con topes distintos)', () => {
    const o = comunes.find((x) => x.sube?.hambre && x.sube?.sed)!
    const topes = { hambreMax: 100, sedMax: 150 }
    const espia = vi.spyOn(jugador, 'derivadas').mockReturnValue({ ...DERIVADAS_BASE, ...topes })
    const antes = { hambre: 90, sed: 130 }
    const r = correr(enOportunidad(o.id, antes), APROVECHAR, azares([...(o.botin ?? []).map((b) => b.min), ...(o.riesgo ? [0] : [])]))
    expect(espia).toHaveBeenCalled()
    const esperado = [Math.min(topes.hambreMax, antes.hambre + o.sube!.hambre!), Math.min(topes.sedMax, antes.sed + o.sube!.sed!)]
    expect(esperado).toEqual([topes.hambreMax, topes.sedMax])   // los dos llegan a su tope
    expect([r.partida.jugador.hambre, r.partida.jugador.sed]).toEqual(esperado)
  })

  test('el riesgo se tira siempre: si ya se tiene la enfermedad, se pide la probabilidad y no hay contrajo', () => {
    const o = comunes.find((x) => x.riesgo)!
    const azar = azares([...(o.botin ?? []).map((b) => b.min), 1])
    const r = correr(enOportunidad(o.id, { enfermedades: [o.riesgo!.enfermedad] }), APROVECHAR, azar)
    expect(azar.mundo.pedidos().at(-1)).toEqual({ tipo: 'prob', p: o.riesgo!.prob })
    expect(r.sucesos.map((s) => s.tipo)).not.toContain('contrajo')
  })

  test('el humo, con probEmboscada: emboscada del canibal, origen oportunidad; sucesos aprovechada, emboscada, combate_inicio', () => {
    const azar = azares([1])
    const p = enOportunidad(HUMO)
    const r = correr(p, APROVECHAR, azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'prob', p: TRIBU.probEmboscada }])
    expect(r.sucesos).toEqual([
      { tipo: 'oportunidad_aprovechada', oportunidad: HUMO },
      { tipo: 'emboscada', enemigo: TRIBU.emboscador },
      { tipo: 'combate_inicio', enemigo: TRIBU.emboscador, origen: 'oportunidad', variante: 0 },
    ])
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo: TRIBU.emboscador, origen: 'oportunidad' })
    expect(r.partida.jugador.tribu).toEqual(p.jugador.tribu)
    expect(r.partida.mundo.campamento).toBeUndefined()
  })

  test('el humo sin emboscada: entra a la tribu, campamento nivel 3 aqui, la etiqueta del lugar y tribu_union', () => {
    const r = correr(enOportunidad(HUMO), APROVECHAR, azares([0]))
    expect(r.sucesos).toEqual([{ tipo: 'oportunidad_aprovechada', oportunidad: HUMO }, { tipo: 'tribu_union' }])
    expect(r.partida.jugador.tribu).toEqual({ miembro: true, reputacion: TRIBU.reputacionInicial, jefe: false })
    expect(r.partida.mundo.campamento).toEqual({ x: 10, y: 10, nivel: TRIBU.campamentoAlUnirse })
    expect(r.partida.jugador.hitos).toContain('tuvo_campamento')
    expect(r.partida.mundo.lugar).toBe(TRIBU.lugarAlUnirse)
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
  })

  // PROVISIONAL (respuesta 5 de la ola 2): es del prototipo, main.py:597-601, y espera que el dueno
  // la ratifique o la cambie. La regla vive en un solo sitio: `unirseATribu`, en combate/tribu.ts.
  test('PROVISIONAL: el humo siendo ya miembro o jefe vuelve la reputacion a la inicial y no toca jefe', () => {
    const p0 = enOportunidad(HUMO, miembro(250, true))
    const p = { ...p0, mundo: { ...p0.mundo, campamento: { x: 3, y: 3, nivel: 1 as const } } }
    const r = correr(p, APROVECHAR, azares([0]))
    expect(r.partida.jugador.tribu).toEqual({ miembro: true, reputacion: TRIBU.reputacionInicial, jefe: true })
    expect(r.sucesos).toContainEqual({ tipo: 'tribu_union' })
    expect(r.partida.mundo.campamento).toEqual({ x: 10, y: 10, nivel: TRIBU.campamentoAlUnirse })
  })

  test('el cazador herido, con CAZADOR.prob: se vuelve seguidor con reloj 0 y reemplaza al que hubiera', () => {
    const azar = azares([1])
    const carne = OPORTUNIDAD[HERIDO].items!
    const p = enOportunidad(HERIDO, { seguidor: { id: 'lince', reloj: 4 }, inventario: { [carne[0].item]: 1 } })
    const r = correr(p, APROVECHAR, azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'prob', p: CAZADOR.prob }])
    expect(r.sucesos).toEqual([
      { tipo: 'oportunidad_aprovechada', oportunidad: HERIDO }, { tipo: 'seguidor_nuevo', seguidor: CAZADOR.seguidor },
    ])
    expect(r.partida.jugador.seguidor).toEqual({ id: CAZADOR.seguidor, reloj: 0 })
    expect(r.partida.jugador.inventario).toEqual(p.jugador.inventario)
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
  })

  test('el cazador herido que no se queda: cazador_se_fue y el seguidor no cambia', () => {
    const p = enOportunidad(HERIDO, { seguidor: { id: 'lince', reloj: 4 } })
    const r = correr(p, APROVECHAR, azares([0]))
    expect(r.sucesos).toEqual([{ tipo: 'oportunidad_aprovechada', oportunidad: HERIDO }, { tipo: 'cazador_se_fue' }])
    expect(r.partida.jugador.seguidor).toEqual({ id: 'lince', reloj: 4 })
  })
})

describe('ignorar', () => {
  test('vuelve al mapa desde oportunidad y desde decision, con el suceso ignoro y sin azar', () => {
    const desde: Partida[] = [
      enOportunidad(HUMO),
      partidaDePrueba({ fase: { tipo: 'decision', sendero: 'pradera_a_bosque' } }),
    ]
    for (const p of desde) {
      const azar = azares([1])
      const r = correr(p, IGNORAR, azar)
      expect(r.partida).toEqual({ ...p, fase: { tipo: 'mapa' } })
      expect(r.sucesos).toEqual([{ tipo: 'ignoro' }])
      expect(azar.mundo.pedidos()).toEqual([])
    }
  })
})

describe('donarTribu', () => {
  test('no_es_miembro y ya_es_jefe; sin carne validar no rechaza (es costo) y con 100 o mas se acepta', () => {
    expect(validar(partidaDePrueba({ jugador: NO_MIEMBRO }), DONAR)).toBe('no_es_miembro')
    expect(validar(partidaDePrueba({ jugador: miembro(250, true) }), DONAR)).toBe('ya_es_jefe')
    const p = partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar) })
    expect(cuantos(p, CARNE_DONADA)).toBe(0)
    expect(validar(p, DONAR)).toBeNull()
  })

  test('suma reputacionPorDonar y el suceso lleva la reputacion nueva; no toca el inventario', () => {
    const p = partidaDePrueba({ jugador: { ...miembro(25), inventario: { [CARNE_DONADA]: 7 } } })
    const r = correr(p, DONAR)
    const nueva = 25 + TRIBU.reputacionPorDonar
    expect(r.partida.jugador.tribu).toEqual({ miembro: true, reputacion: nueva, jefe: false })
    expect(r.sucesos).toEqual([{ tipo: 'tribu_donacion', reputacion: nueva }])
    expect(r.partida.jugador.inventario).toEqual(p.jugador.inventario)
  })
})

describe('retarJefe', () => {
  test('no_es_miembro, ya_es_jefe y reputacion_insuficiente, en ese orden', () => {
    expect(validar(partidaDePrueba({ jugador: NO_MIEMBRO }), RETAR)).toBe('no_es_miembro')
    expect(validar(partidaDePrueba({ jugador: miembro(0, true) }), RETAR)).toBe('ya_es_jefe')
    expect(validar(partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar - 1) }), RETAR)).toBe('reputacion_insuficiente')
    expect(validar(partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar) }), RETAR)).toBeNull()
  })

  test('abre el combate con el jefe y origen tribu; sucesos reto_jefe y despues combate_inicio', () => {
    const r = correr(partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar) }), RETAR)
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo: TRIBU.jefe, origen: 'tribu' })
    expect(r.sucesos).toEqual([
      { tipo: 'reto_jefe' },
      { tipo: 'combate_inicio', enemigo: TRIBU.jefe, origen: 'tribu', variante: 0 },
    ])
  })
})

// Auditoria de la ola 2, ronda 1, hueco 5: ninguna prueba pasaba guion a la corriente `texto`, asi
// que una variante fija pasaba igual. Cada suceso con variante lleva el crudo() de `texto`. Ronda 2,
// hueco 2: se fija tambien QUE se le pidio a la corriente (un crudo, no un entero acotado), porque
// con el valor solo, `entero(0, 7)` daba el mismo 7.
const pedidosDeTexto = (azar: Azares) => (azar.texto as AzarGuionizado).pedidos()

describe('la variante sale de la corriente texto', () => {
  test('vencio', () => {
    const azar = azares(ENEMIGO[COYOTE].botin.map((b) => b.min), [7])
    const r = correr(enCombate(COYOTE, { vida: 1 }), ATACAR, azar)
    expect(r.sucesos).toContainEqual({ tipo: 'vencio', enemigo: COYOTE, variante: 7 })
    expect(pedidosDeTexto(azar)).toEqual([{ tipo: 'crudo' }])
  })

  test('huyo', () => {
    const azar = azares([1], [7])
    const r = correr(enCombate(COYOTE), HUIR, azar)
    expect(r.sucesos).toEqual([{ tipo: 'huyo', enemigo: COYOTE, variante: 7 }])
    expect(pedidosDeTexto(azar)).toEqual([{ tipo: 'crudo' }])
  })

  test('combate_inicio del reto al jefe', () => {
    const azar = azares([], [7])
    const r = correr(partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar) }), RETAR, azar)
    expect(r.sucesos).toContainEqual({ tipo: 'combate_inicio', enemigo: TRIBU.jefe, origen: 'tribu', variante: 7 })
    expect(pedidosDeTexto(azar)).toEqual([{ tipo: 'crudo' }])
  })

  test('combate_inicio de la emboscada', () => {
    const azar = azares([1], [7])
    const r = correr(enOportunidad(HUMO), APROVECHAR, azar)
    expect(r.sucesos).toContainEqual({ tipo: 'combate_inicio', enemigo: TRIBU.emboscador, origen: 'oportunidad', variante: 7 })
    expect(pedidosDeTexto(azar)).toEqual([{ tipo: 'crudo' }])
  })
})

// Auditoria de la ola 2, ronda 2, hueco 1: el contagio solo se ejercia por atacar. Aqui, por cada
// otro golpe de vuelta (el factor cambia), cada enemigo que contagia y cuyo golpe con ESE factor
// pasa el umbral: la tirada en 1 contagia y en 0 no. Ronda 3: los sucesos se fijan en su orden
// (el golpe y DESPUES contrajo), y los que con ese factor NO pasan el umbral tambien se corren.
describe('el contagio en cada golpe de vuelta', () => {
  const contagian = LISTA_ENEMIGOS.filter((e) => e.contagia)
  const formas: {
    nombre: string; accion: Accion; factor: number; antes: number[]; golpe: Suceso['tipo'][]; jugador?: Parcial<Jugador>
  }[] = [
    { nombre: 'disparar', accion: DISPARAR, factor: COMBATE.factorGolpe.disparar, antes: [], golpe: ['disparo', 'recibio_golpe'], jugador: { inventario: { [COMBATE.arco]: 1 } } },
    { nombre: 'cubrir', accion: CUBRIR, factor: COMBATE.factorGolpe.cubrir, antes: [], golpe: ['se_cubrio'] },
    // La huida falla con la primera tirada en 0; la segunda es la del contagio.
    { nombre: 'huida fallida', accion: HUIR, factor: COMBATE.factorGolpe.huidaFallida, antes: [0], golpe: ['huida_fallida'] },
  ]
  for (const f of formas) {
    // Auditoria de la ola 2, ronda 3, hueco 1: el umbral se mide sobre el golpe CON el factor de
    // la accion. Con una tirada de sobra en el guion, el que pidiera el contagio contagiaria y caeria
    // por la afirmacion de pedidos, no por el guion agotado.
    test(`${f.nombre}: con el golpe en el umbral o debajo, no se pide la tirada del contagio`, () => {
      const noPasan = contagian.filter((e) => Math.floor(e.dano * f.factor) <= COMBATE.danoMinimoContagio)
      expect(noPasan.length, f.nombre).toBeGreaterThan(0)
      for (const e of noPasan) {
        const azar = azares([...f.antes, 1])
        const r = correr(enCombate(e.id, { vida: 1000, jugador: f.jugador }), f.accion, azar)
        expect(r.partida.fase.tipo, e.id).toBe('combate')
        expect(azar.mundo.pedidos(), e.id).toHaveLength(f.antes.length)
        expect(r.partida.jugador.enfermedades, e.id).toEqual([])
        expect(r.sucesos.map((s) => s.tipo), e.id).toEqual(f.golpe)
      }
    })

    test(`${f.nombre}: con el golpe sobre el umbral, la tirada en 1 contagia y en 0 no`, () => {
      const pasan = contagian.filter((e) => Math.floor(e.dano * f.factor) > COMBATE.danoMinimoContagio)
      expect(pasan.length, f.nombre).toBeGreaterThan(2)
      for (const e of pasan) {
        for (const tirada of [1, 0]) {
          const azar = azares([...f.antes, tirada])
          const r = correr(enCombate(e.id, { vida: 1000, jugador: f.jugador }), f.accion, azar)
          const donde = `${e.id}, tirada ${tirada}`
          expect(r.partida.fase.tipo, donde).toBe('combate')
          expect(azar.mundo.pedidos(), donde).toHaveLength(f.antes.length + 1)
          expect(azar.mundo.pedidos().at(-1), donde).toEqual({ tipo: 'prob', p: e.contagia!.prob })
          expect(r.partida.jugador.enfermedades, donde).toEqual(tirada === 1 ? [e.contagia!.enfermedad] : [])
          // Ronda 3, hueco 2: el orden literal, el golpe primero y contrajo al final.
          expect(r.sucesos.map((s) => s.tipo), donde).toEqual(tirada === 1 ? [...f.golpe, 'contrajo'] : f.golpe)
        }
      }
    })
  }
})

describe('la forma de la pieza', () => {
  test('manejadores tiene exactamente las nueve acciones de combate/', () => {
    const mias = TIPOS_ACCION.filter((t) => ACCION[t].pieza === 'combate')
    expect(mias).toHaveLength(9)
    expect(Object.keys(manejadores).sort()).toEqual([...mias].sort())
  })

  test('validar no revisa costo: sin flechas, sin correa, sin carne ni energia, acepta', () => {
    const sinNada: Parcial<Jugador> = { energia: 0, inventario: { [COMBATE.arco]: 1 } }
    expect(validar(enCombate(LEON, { jugador: sinNada }), DISPARAR)).toBeNull()
    expect(validar(enCombate(PERRO, { vida: 1, jugador: sinNada }), DOMESTICAR)).toBeNull()
    expect(validar(enCombate(LEON, { jugador: sinNada }), HUIR)).toBeNull()
    expect(validar(enOportunidad(HERIDO, sinNada), APROVECHAR)).toBeNull()
    expect(validar(partidaDePrueba({ jugador: { ...sinNada, ...miembro(10) } }), DONAR)).toBeNull()
  })

  test('ningun manejador modifica la partida que recibe', () => {
    const congelar = <T>(x: T): T => {
      if (x && typeof x === 'object') {
        for (const v of Object.values(x)) congelar(v)
        Object.freeze(x)
      }
      return x
    }
    const casos: [Partida, Accion, number[]][] = [
      [enCombate(LOBO, { vida: 1, flechasDisparadas: 1 }), ATACAR, [...ENEMIGO[LOBO].botin.map((b) => b.min), 1]],
      [enCombate(LEON, { jugador: { inventario: { [COMBATE.arco]: 1 } } }), DISPARAR, []],
      [enCombate('serpiente_cascabel', { vida: 1000 }), ATACAR, [1]],
      [enCombate(LEON), CUBRIR, []],
      [enCombate(LEON, { origen: 'guardian' }), HUIR, [1]],
      [enCombate(LEON), HUIR, [0]],
      [enCombate(PERRO, { vida: 1 }), DOMESTICAR, []],
      [enOportunidad(comunesConRiesgo()), APROVECHAR, guionMaximo(comunesConRiesgo())],
      [enOportunidad(HUMO), APROVECHAR, [0]],
      [enOportunidad(HUMO), APROVECHAR, [1]],
      [enOportunidad(HERIDO), APROVECHAR, [1]],
      [enOportunidad(HUMO), IGNORAR, []],
      [partidaDePrueba({ jugador: miembro(10) }), DONAR, []],
      [partidaDePrueba({ jugador: miembro(TRIBU.reputacionParaRetar) }), RETAR, []],
    ]
    for (const [p, accion, guion] of casos) {
      const copia = structuredClone(p)
      congelar(p)
      expect(() => correr(p, accion, azares(guion)), accion.tipo).not.toThrow()
      expect(p, accion.tipo).toEqual(copia)
    }
  })

  // Va al final: revisa todos los sucesos que emitieron las pruebas de arriba.
  test('todo suceso emitido lleva exactamente los campos de CAMPOS_SUCESO', () => {
    expect(new Set(VISTOS.map((s) => s.tipo)).size).toBeGreaterThan(15)
    for (const s of VISTOS) {
      const { tipo, ...campos } = s
      expect(Object.keys(campos).sort(), tipo).toEqual(Object.keys(CAMPOS_SUCESO[tipo]).sort())
    }
  })
})

function comunesConRiesgo(): OportunidadId {
  return LISTA_OPORTUNIDADES.find((o) => !o.especial && o.riesgo && o.botin)!.id
}
function guionMaximo(id: OportunidadId): number[] {
  const o = OPORTUNIDAD[id]
  return [...(o.botin ?? []).map((b) => b.max), ...(o.riesgo ? [1] : [])]
}
