// El turno completo con las piezas REALES de jugador/ y mundo/, a traves de `aplicar`. Nada se
// simula aqui: es lo que aplicar.test.ts no puede ver. Es de quien orquesta.
//
// combate/ sigue siendo molde en la ola 1: sus acciones se rechazan con `no_implementado`, asi
// que una partida que entra a combate se quedaria ahi. El humo cuenta el combate y devuelve la
// partida al mapa a mano, como si se hubiera huido, para seguir jugando. Al integrar la ola 2
// ese atajo se quita.

import { describe, expect, test } from 'vitest'
import { aplicar, derivadas } from './aplicar'
import { crearAzar } from './azar'
import {
  ACCION, BENDICION, COSTO_BUSCAR, COSTO_FIJO, DESCANSO, DIRECCIONES, ITEMS, RANURAS, RECARGO_AGUA, RECETAS,
} from './catalogo'
import { linajeInicial, nuevaPartida } from './partida'
import { conCasilla, partidaDePrueba } from './pruebas/fabrica'
import { narrar } from '../textos/narrar'
import { CAMPOS_SUCESO, TIPOS_SUCESO } from './tipos'
import type { Accion, Partida, Suceso } from './tipos'

// Todas las acciones que el jugador podria intentar, legales o no. Las de combate/ van tambien:
// tienen que rechazarse sin tronar.
function candidatas(partida: Partida): Accion[] {
  const tengo = ITEMS.filter((i) => (partida.jugador.inventario[i] ?? 0) > 0)
  return [
    ...DIRECCIONES.map((direccion): Accion => ({ tipo: 'mover', direccion })),
    { tipo: 'buscar' }, { tipo: 'buscar' }, { tipo: 'buscar' }, { tipo: 'descansar' }, { tipo: 'meditar' },
    { tipo: 'viajar' }, { tipo: 'aprovechar' }, { tipo: 'ignorar' }, { tipo: 'fundarCampamento' },
    { tipo: 'mejorarCampamento' }, { tipo: 'recogerTrampa' }, { tipo: 'plantarHuerto' }, { tipo: 'cosechar' },
    { tipo: 'atacar' }, { tipo: 'huir' }, { tipo: 'donarTribu' },
    ...tengo.flatMap((item): Accion[] => [
      { tipo: 'consumir', item }, { tipo: 'ritual', ofrenda: item }, { tipo: 'colocarTrampa', item },
      { tipo: 'idear', items: [item] },
      ...RANURAS.map((ranura): Accion => ({ tipo: 'equipar', ranura, item })),
    ]),
    ...tengo.flatMap((a) => tengo.filter((b) => b !== a).map((b): Accion => ({ tipo: 'idear', items: [a, b] }))),
    ...partida.jugador.recetasAnotadas.map((receta): Accion => ({ tipo: 'fabricar', receta })),
    ...RANURAS.map((ranura): Accion => ({ tipo: 'equipar', ranura })),
  ]
}

// Lo que tiene que ser cierto de CUALQUIER partida, haga lo que haga el jugador.
function revisar(p: Partida, sucesos: Suceso[], rotulo: string, aFondo: boolean): void {
  // Comparar la partida entera es caro: se hace cada tantas jugadas y al final.
  if (aFondo) expect(JSON.parse(JSON.stringify(p)), rotulo).toStrictEqual(p)
  const d = derivadas(p)
  const j = p.jugador
  for (const [cual, valor] of Object.entries({ vida: j.vida, hambre: j.hambre, sed: j.sed, energia: j.energia, cordura: j.cordura })) {
    expect(Number.isFinite(valor) && valor >= 0, `${rotulo}: ${cual} = ${valor}`).toBe(true)
  }
  expect(j.vida, rotulo).toBeLessThanOrEqual(d.vidaMax)
  expect(j.vida === 0, `${rotulo}: vida ${j.vida} y fase ${p.fase.tipo}`).toBe(p.fase.tipo === 'muerto')
  for (const [item, n] of Object.entries(j.inventario)) {
    expect(Number.isInteger(n) && n! > 0, `${rotulo}: inventario.${item} = ${n}`).toBe(true)
  }
  for (const item of Object.values(j.equipo)) expect(j.inventario[item] ?? 0, `${rotulo}: equipado sin tener ${item}`).toBeGreaterThan(0)
  expect(new Set(j.bendiciones.map((b) => b.id)).size, rotulo).toBe(j.bendiciones.length)
  for (const b of j.bendiciones) expect(b.restan, rotulo).toBeGreaterThan(0)
  expect(new Set(j.recetasAnotadas).size, rotulo).toBe(j.recetasAnotadas.length)
  expect(new Set(j.conceptos).size, rotulo).toBe(j.conceptos.length)
  for (const r of j.recetasAnotadas) expect(RECETAS, rotulo).toContain(r)

  const m = p.mundo
  expect(m.casillas, rotulo).toHaveLength(m.lado * m.lado)
  expect(m.casillas[m.posicion.y * m.lado + m.posicion.x].vista, `${rotulo}: la casilla del jugador`).toBe(true)
  expect(m.migraciones.length, rotulo).toBeLessThanOrEqual(2)
  for (const c of m.casillas) expect(Number(!!c.trampa) + Number(!!c.huerto), rotulo).toBeLessThanOrEqual(1)
  expect(p.cronica.length, rotulo).toBeLessThanOrEqual(5)

  // Cada suceso es de un tipo conocido y trae exactamente sus campos.
  for (const s of sucesos) {
    expect(TIPOS_SUCESO, rotulo).toContain(s.tipo)
    const { tipo: _tipo, ...campos } = s
    expect(Object.keys(campos).sort(), `${rotulo}: campos de ${s.tipo}`).toEqual(Object.keys(CAMPOS_SUCESO[s.tipo]).sort())
    // La frontera con Textos: lo que las reglas emiten de verdad se puede narrar en los dos idiomas.
    for (const idioma of ['es', 'en'] as const) {
      const texto = narrar(s, idioma)
      expect(texto.trim().length, `${rotulo}: ${s.tipo} sin texto en ${idioma}`).toBeGreaterThan(0)
      expect(texto, `${rotulo}: ${s.tipo} en ${idioma}`).not.toMatch(/[{}]|undefined|NaN|\[object|-0(?![0-9])/)
    }
  }
}

function jugar(semilla: number, pasos: number) {
  const dado = crearAzar(semilla * 7919 + 1)
  let p = nuevaPartida(linajeInicial(), semilla, `s${semilla}`)
  const vistos = new Set<string>()
  let aceptadas = 0
  let combates = 0
  for (let i = 0; i < pasos && p.fase.tipo !== 'muerto'; i++) {
    if (p.fase.tipo === 'combate') {
      combates++
      p = { ...p, fase: { tipo: 'mapa' } }
    }
    const accion = dado.elegir(candidatas(p))
    const aFondo = i % 10 === 0
    const antes = aFondo ? JSON.stringify(p) : ''
    const r = aplicar(p, accion)
    const rotulo = `semilla ${semilla}, paso ${i}, ${JSON.stringify(accion)}`
    if (aFondo) expect(JSON.stringify(p), `${rotulo}: aplicar cambio su entrada`).toBe(antes)
    const rechazo = r.sucesos.find((s) => s.tipo === 'rechazo')
    if (rechazo) {
      // Un rechazo no cuesta nada: la MISMA partida y un solo suceso.
      expect(r.partida, rotulo).toBe(p)
      expect(r.sucesos, rotulo).toHaveLength(1)
    } else {
      aceptadas++
      // El turno sube 1 si la accion lo gasta y no fue ella la que mato; si no, se queda.
      const esperado = ACCION[accion.tipo].gastaTurno ? [p.turno, p.turno + 1] : [p.turno]
      expect(esperado, `${rotulo}: turno ${p.turno} -> ${r.partida.turno}`).toContain(r.partida.turno)
      if (r.partida.fase.tipo === 'muerto') expect(r.sucesos.filter((s) => s.tipo === 'murio'), rotulo).toHaveLength(1)
    }
    revisar(r.partida, r.sucesos, rotulo, aFondo)
    for (const s of r.sucesos) vistos.add(s.tipo)
    p = r.partida
  }
  revisar(p, [], `semilla ${semilla}, final`, true)
  return { partida: p, vistos, aceptadas, combates }
}

describe('humo: partidas al azar por el despachador, con jugador/ y mundo/ reales', () => {
  const SEMILLAS = Array.from({ length: 40 }, (_, i) => i + 1)
  const LARGO = 60_000   // milisegundos: son miles de jugadas

  test('ninguna accion truena y toda partida sigue siendo valida despues de cada jugada', () => {
    const vistos = new Set<string>()
    const finales = new Map<string, number>()
    let aceptadas = 0
    let combates = 0
    for (const semilla of SEMILLAS) {
      const r = jugar(semilla, 400)
      for (const v of r.vistos) vistos.add(v)
      aceptadas += r.aceptadas
      combates += r.combates
      finales.set(r.partida.fase.tipo, (finales.get(r.partida.fase.tipo) ?? 0) + 1)
    }
    // El humo no es de adorno: de verdad se jugo, y se llego lejos.
    expect(aceptadas).toBeGreaterThan(1000)
    for (const tipo of [
      'movio', 'obtuvo', 'rechazo', 'combate_inicio', 'descanso_intemperie', 'campamento_fundado', 'ideo', 'fabrico',
      'consumio', 'concepto', 'clima_dano', 'contrajo', 'dano_enfermedad', 'viajo_bioma', 'hambre_dano', 'murio',
    ]) {
      expect([...vistos], `nunca salio ${tipo}`).toContain(tipo)
    }
    expect(combates, 'ninguna partida llego a un combate').toBeGreaterThan(0)
  }, LARGO)

  test('la misma semilla y las mismas jugadas dan la misma partida, byte por byte', () => {
    expect(JSON.stringify(jugar(17, 200).partida)).toBe(JSON.stringify(jugar(17, 200).partida))
    expect(JSON.stringify(jugar(17, 200).partida)).not.toBe(JSON.stringify(jugar(18, 200).partida))
  }, LARGO)
})

describe('el turno real', () => {
  test('mover cobra su costo, sube el turno y deja ver la casilla nueva', () => {
    const p = partidaDePrueba({ jugador: { hambre: 50, sed: 50, energia: 50 } })
    const r = aplicar(p, { tipo: 'mover', direccion: 'norte' })
    expect(r.partida.mundo.posicion).toEqual({ x: 10, y: 9 })
    expect(r.partida.turno).toBe(2)
    expect(r.partida.jugador).toMatchObject({
      hambre: 50 - COSTO_FIJO.mover!.hambre, sed: 50 - COSTO_FIJO.mover!.sed, energia: 50 - COSTO_FIJO.mover!.energia,
    })
    expect(r.sucesos.map((s) => s.tipo)).toContain('movio')
  })

  test('entrar al agua cuesta el recargo, y lo cobra el despachador con el costo de jugador/', () => {
    const p = conCasilla(partidaDePrueba({ jugador: { energia: 50 } }), 10, 9, { terreno: 'agua' })
    const alAgua = aplicar(p, { tipo: 'mover', direccion: 'norte' }).partida
    const aTierra = aplicar(p, { tipo: 'mover', direccion: 'sur' }).partida
    expect(aTierra.jugador.energia - alAgua.jugador.energia).toBe(RECARGO_AGUA)
  })

  // Defecto del prototipo: con energia 0 se buscaba igual.
  test('sin energia para buscar se rechaza con sin_energia y no pasa nada', () => {
    const p = partidaDePrueba({ jugador: { energia: COSTO_BUSCAR.energiaBase - 1 } })
    const r = aplicar(p, { tipo: 'buscar' })
    expect(r.sucesos).toEqual([{ tipo: 'rechazo', motivo: 'sin_energia' }])
    expect(r.partida).toBe(p)
  })

  test('mover hacia el borde se rechaza con borde_del_mapa', () => {
    const p = partidaDePrueba({ mundo: { posicion: { x: 0, y: 0 } } })
    expect(aplicar(p, { tipo: 'mover', direccion: 'norte' }).sucesos).toEqual([{ tipo: 'rechazo', motivo: 'borde_del_mapa' }])
  })

  test('descansar a la intemperie: cobra hambre y sed, da energia, quita cordura y gasta el turno', () => {
    const p = partidaDePrueba({ jugador: { hambre: 50, sed: 50, energia: 10, cordura: 50 } })
    const r = aplicar(p, { tipo: 'descansar' })
    expect(r.partida.jugador).toMatchObject({
      hambre: 50 - DESCANSO[0].hambre, sed: 50 - DESCANSO[0].sed,
      energia: 10 + DESCANSO[0].da.energia, cordura: 50 + DESCANSO[0].da.cordura,
    })
    expect(r.partida.turno).toBe(2)
    expect(r.sucesos.map((s) => s.tipo)).toContain('descanso_intemperie')
    expect(r.partida.cronica.map((s) => s.tipo)).toContain('descanso_intemperie')
  })

  test('una accion de combate se rechaza con no_implementado mientras combate/ sea molde', () => {
    const p = partidaDePrueba({ fase: { tipo: 'combate', enemigo: 'coyote', vida: 3, vidaMax: 25, flechasDisparadas: 0, origen: 'busqueda' } })
    expect(aplicar(p, { tipo: 'atacar' }).sucesos).toEqual([{ tipo: 'rechazo', motivo: 'no_implementado' }])
  })

  // El ritual gasta turno y aun asi la bendicion dura los turnos del catalogo (seccion 15).
  test('la bendicion del lobo vale en las 8 jugadas que siguen al ritual y en la novena ya no', () => {
    const b = BENDICION.lobo
    let p = partidaDePrueba({
      jugador: { inventario: { [b.ofrenda!]: 1 }, energia: 100 },
      mundo: { campamento: { x: 10, y: 10, nivel: 1 } },
    })
    const base = derivadas(p).dano
    const r = aplicar(p, { tipo: 'ritual', ofrenda: b.ofrenda! })
    expect(r.sucesos.map((s) => s.tipo)).toContain('ritual')
    p = r.partida
    expect(p.jugador.inventario[b.ofrenda!]).toBeUndefined()
    const danos: number[] = []
    for (let i = 0; i < b.turnos + 1; i++) {
      danos.push(derivadas(p).dano)
      // Se repone lo que el turno gasta para que la partida no muera de hambre a media cuenta.
      p = { ...p, jugador: { ...p.jugador, hambre: 100, sed: 100, energia: 100 } }
      p = aplicar(p, { tipo: 'descansar' }).partida
    }
    expect(danos.slice(0, b.turnos)).toEqual(Array(b.turnos).fill(base + b.bono.dano!))
    expect(danos[b.turnos]).toBe(base)
  })
})
