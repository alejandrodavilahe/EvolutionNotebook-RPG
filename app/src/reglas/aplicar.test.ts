// El despachador, probado con piezas de mentira: asi se prueba SU orden sin esperar a las
// terminales. Antes de cada prueba se VACIAN las tablas de manejadores y se simulan neutras
// todas las funciones de las piezas, para que este archivo siga en verde cuando jugador/, mundo/
// y combate/ dejen de ser moldes. Las pruebas del turno completo con las piezas reales se
// cierran al integrar, en otro archivo.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  ACCION, COSTO_BUSCAR, COSTO_FIJO, CUESTA_SU_PARAMETRO, DESCANSO, HUERTO, LISTA_OPORTUNIDADES,
  MEJORA_CAMPAMENTO, TIPOS_ACCION,
} from './catalogo'
import { aplicar, opciones, validar } from './aplicar'
import { danar } from './comun'
import * as combate from './combate'
import * as jugador from './jugador'
import * as mundo from './mundo'
import { partidaDePrueba } from './pruebas/fabrica'
import type { Accion, Costo, Manejador, Partida, TipoAccion } from './tipos'

const UN_ITEM = HUERTO.item
const PIEZAS = { jugador, mundo, combate }

const GRATIS: Costo = { hambre: 0, sed: 0, energia: 0, items: [] }
const igual = (partida: Partida) => ({ partida, sucesos: [] })

// Las tablas reales se guardan, se vacian y se devuelven al terminar cada prueba.
const guardadas = new Map<Partial<Record<TipoAccion, Manejador>>, Partial<Record<TipoAccion, Manejador>>>()
beforeEach(() => {
  for (const pieza of Object.values(PIEZAS)) {
    guardadas.set(pieza.manejadores, { ...pieza.manejadores })
    for (const tipo of Object.keys(pieza.manejadores) as TipoAccion[]) delete pieza.manejadores[tipo]
    vi.spyOn(pieza, 'validar').mockReturnValue(null)
  }
  vi.spyOn(jugador, 'costoDe').mockReturnValue(GRATIS)
  vi.spyOn(jugador, 'cobrar').mockImplementation((p) => p)
  vi.spyOn(jugador, 'iniciarTurno').mockImplementation(igual)
  vi.spyOn(jugador, 'cerrarTurno').mockImplementation(igual)
  vi.spyOn(jugador, 'revisarConceptos').mockImplementation(igual)
  vi.spyOn(mundo, 'avanzarMundo').mockImplementation(igual)
  vi.spyOn(mundo, 'actualizarVista').mockImplementation((p) => p)
})
afterEach(() => {
  for (const [tabla, original] of guardadas) {
    for (const tipo of Object.keys(tabla) as TipoAccion[]) delete tabla[tipo]
    Object.assign(tabla, original)
  }
  guardadas.clear()
  vi.restoreAllMocks()
})

// Registra un manejador de mentira en la pieza duena de la accion.
function poner(tipo: TipoAccion, manejador: Manejador): void {
  PIEZAS[ACCION[tipo].pieza].manejadores[tipo] = manejador
}

const nada: Manejador = (partida) => ({ partida, sucesos: [] })

describe('una accion ilegal no truena', () => {
  test('fase incorrecta: la MISMA partida, un solo suceso de rechazo', () => {
    const p = partidaDePrueba()
    const r = aplicar(p, { tipo: 'atacar' })
    expect(r.partida).toBe(p)
    expect(r.sucesos).toEqual([{ tipo: 'rechazo', motivo: 'fase_incorrecta' }])
  })

  test('muerto: ninguna accion existe', () => {
    const p = partidaDePrueba({ fase: { tipo: 'muerto', causa: { tipo: 'hambre' } } })
    for (const tipo of TIPOS_ACCION) {
      expect(validar(p, { tipo } as Accion), tipo).toBe('fase_incorrecta')
    }
  })

  test('una accion sin manejador se rechaza con no_implementado, sin cobrar', () => {
    const cobrar = vi.mocked(jugador.cobrar)
    const p = partidaDePrueba()
    const r = aplicar(p, { tipo: 'buscar' })
    expect(r.partida).toBe(p)
    expect(r.sucesos).toEqual([{ tipo: 'rechazo', motivo: 'no_implementado' }])
    expect(cobrar).not.toHaveBeenCalled()
  })

  test('un rechazo no toca el azar', () => {
    const p = partidaDePrueba()
    expect(aplicar(p, { tipo: 'atacar' }).partida.azar).toEqual(p.azar)
  })

  test('el motivo que da el validar de la pieza llega tal cual', () => {
    poner('buscar', nada)
    vi.spyOn(mundo, 'validar').mockReturnValue('casilla_agotada')
    expect(aplicar(partidaDePrueba(), { tipo: 'buscar' }).sucesos)
      .toEqual([{ tipo: 'rechazo', motivo: 'casilla_agotada' }])
  })
})

describe('el costo lo revisa y lo cobra el despachador', () => {
  // Defecto del prototipo: con energia 0 se buscaba igual (core/player.py:266-276, :313-314).
  test('si la energia no alcanza se rechaza con sin_energia y el manejador no corre', () => {
    const manejador = vi.fn(nada)
    poner('buscar', manejador)
    vi.spyOn(jugador, 'costoDe').mockReturnValue({ hambre: 5, sed: 5, energia: 25, items: [] })
    const p = partidaDePrueba({ jugador: { energia: 24 } })
    const r = aplicar(p, { tipo: 'buscar' })
    expect(r.sucesos).toEqual([{ tipo: 'rechazo', motivo: 'sin_energia' }])
    expect(r.partida).toBe(p)
    expect(manejador).not.toHaveBeenCalled()
  })

  test('con la energia justa si pasa', () => {
    poner('buscar', nada)
    vi.spyOn(jugador, 'costoDe').mockReturnValue({ hambre: 5, sed: 5, energia: 25, items: [] })
    const r = aplicar(partidaDePrueba({ jugador: { energia: 25 } }), { tipo: 'buscar' })
    expect(r.sucesos.some((s) => s.tipo === 'rechazo')).toBe(false)
  })

  test('si falta un item del costo se rechaza con faltan_materiales', () => {
    poner('plantarHuerto', nada)
    vi.spyOn(jugador, 'costoDe').mockReturnValue({ hambre: 0, sed: 0, energia: 0, items: [{ item: UN_ITEM, cantidad: 2 }] })
    const p = partidaDePrueba({ jugador: { inventario: { [UN_ITEM]: 1 } } })
    expect(aplicar(p, { tipo: 'plantarHuerto' }).sucesos).toEqual([{ tipo: 'rechazo', motivo: 'faltan_materiales' }])
  })

  test('hambre y sed no rechazan: solo energia e items', () => {
    poner('buscar', nada)
    vi.spyOn(jugador, 'costoDe').mockReturnValue({ hambre: 50, sed: 50, energia: 0, items: [] })
    const r = aplicar(partidaDePrueba({ jugador: { hambre: 0, sed: 0 } }), { tipo: 'buscar' })
    expect(r.sucesos.some((s) => s.tipo === 'rechazo')).toBe(false)
  })

  test('se cobra ANTES de llamar al manejador, y el manejador recibe la partida ya cobrada', () => {
    const cobrada = partidaDePrueba({ jugador: { energia: 1 } })
    vi.spyOn(jugador, 'cobrar').mockReturnValue(cobrada)
    const manejador = vi.fn(nada)
    poner('buscar', manejador)
    aplicar(partidaDePrueba(), { tipo: 'buscar' })
    expect(manejador.mock.calls[0][0]).toBe(cobrada)
  })

  test('se cobra exactamente lo que dijo costoDe para ESA accion, sobre la partida recibida', () => {
    const costo: Costo = { hambre: 5, sed: 5, energia: 25, items: [{ item: UN_ITEM, cantidad: 1 }] }
    const costoDe = vi.spyOn(jugador, 'costoDe').mockReturnValue(costo)
    const cobrar = vi.spyOn(jugador, 'cobrar').mockImplementation((p) => p)
    poner('buscar', nada)
    const p = partidaDePrueba({ jugador: { inventario: { [UN_ITEM]: 1 } } })
    const accion: Accion = { tipo: 'buscar' }
    aplicar(p, accion)
    expect(cobrar).toHaveBeenCalledTimes(1)
    expect(cobrar.mock.calls[0][0]).toBe(p)
    expect(cobrar.mock.calls[0][1]).toBe(costo)
    for (const llamada of costoDe.mock.calls) expect(llamada[1]).toBe(accion)
  })

  test('un manejador que rechaza despues de cobrar es un defecto: truena', () => {
    poner('buscar', (partida) => ({ partida, sucesos: [{ tipo: 'rechazo', motivo: 'casilla_agotada' }] }))
    expect(() => aplicar(partidaDePrueba(), { tipo: 'buscar' })).toThrow(/rechazo despues de cobrar/)
  })
})

describe('el turno', () => {
  function espiarTurno() {
    const orden: string[] = []
    const etapa = (nombre: string) => (partida: Partida) => { orden.push(nombre); return { partida, sucesos: [] } }
    vi.spyOn(jugador, 'iniciarTurno').mockImplementation(etapa('iniciarTurno'))
    vi.spyOn(mundo, 'avanzarMundo').mockImplementation(etapa('avanzarMundo'))
    vi.spyOn(jugador, 'cerrarTurno').mockImplementation(etapa('cerrarTurno'))
    vi.spyOn(jugador, 'revisarConceptos').mockImplementation(etapa('revisarConceptos'))
    vi.spyOn(mundo, 'actualizarVista').mockImplementation((p) => { orden.push('actualizarVista'); return p })
    return orden
  }

  // Defecto del prototipo: dos turnos que no coincidian (main.py:729, core/player.py:172).
  test('una accion que gasta turno corre los pasos en el orden del contrato, una sola vez', () => {
    const orden = espiarTurno()
    poner('buscar', (partida) => { orden.push('manejador'); return { partida, sucesos: [] } })
    aplicar(partidaDePrueba(), { tipo: 'buscar' })
    expect(orden).toEqual(['manejador', 'iniciarTurno', 'avanzarMundo', 'cerrarTurno', 'revisarConceptos', 'actualizarVista'])
  })

  test('una accion que no gasta turno no avanza el mundo, pero si revisa conceptos y vista', () => {
    const orden = espiarTurno()
    poner('equipar', nada)
    aplicar(partidaDePrueba(), { tipo: 'equipar', ranura: 'arma' })
    expect(orden).toEqual(['revisarConceptos', 'actualizarVista'])
  })

  // Defecto del prototipo: el combate no avanzaba ningun turno.
  test('cada ronda de combate gasta turno', () => {
    const orden = espiarTurno()
    poner('atacar', nada)
    const p = partidaDePrueba({ fase: { tipo: 'combate', enemigo: 'coyote', vida: 25, vidaMax: 25, flechasDisparadas: 0, origen: 'busqueda' } })
    aplicar(p, { tipo: 'atacar' })
    expect(orden).toContain('avanzarMundo')
  })

  test('si quien mata es la accion misma, no corre ninguno de los pasos del turno', () => {
    const orden = espiarTurno()
    poner('buscar', (partida) => ({ partida: danar(partida, 999, { tipo: 'enemigo', enemigo: 'coyote' }), sucesos: [] }))
    const r = aplicar(partidaDePrueba(), { tipo: 'buscar' })
    expect(orden).toEqual(['revisarConceptos', 'actualizarVista'])
    expect(r.sucesos).toContainEqual({ tipo: 'murio', causa: { tipo: 'enemigo', enemigo: 'coyote' } })
  })

  test('si se muere a medio turno, los pasos siguientes no corren', () => {
    const orden = espiarTurno()
    vi.spyOn(mundo, 'avanzarMundo').mockImplementation((partida) => {
      orden.push('avanzarMundo')
      return { partida: danar(partida, 999, { tipo: 'clima', clima: 'niebla_densa' }), sucesos: [] }
    })
    poner('buscar', nada)
    const r = aplicar(partidaDePrueba(), { tipo: 'buscar' })
    expect(orden).toEqual(['iniciarTurno', 'avanzarMundo', 'revisarConceptos', 'actualizarVista'])
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'clima', clima: 'niebla_densa' } })
    expect(r.sucesos.filter((s) => s.tipo === 'murio')).toHaveLength(1)
  })

  test('los pasos del turno reciben las mismas dos corrientes de azar que el manejador', () => {
    let delManejador: unknown
    poner('buscar', (partida, _a, azar) => { delManejador = azar; return { partida, sucesos: [] } })
    aplicar(partidaDePrueba(), { tipo: 'buscar' })
    for (const etapa of [jugador.iniciarTurno, mundo.avanzarMundo, jugador.cerrarTurno]) {
      expect(vi.mocked(etapa).mock.calls[0][1]).toBe(delManejador)
    }
  })

  test('cada paso recibe la partida que dejo el anterior, y sus sucesos llegan en orden', () => {
    const marca = (n: number) => (partida: Partida) => ({
      partida: { ...partida, jugador: { ...partida.jugador, cordura: n } },
      sucesos: [{ tipo: 'medito' as const, cordura: n }],
    })
    poner('buscar', marca(1))
    const inicia = vi.spyOn(jugador, 'iniciarTurno').mockImplementation(marca(2))
    const avanza = vi.spyOn(mundo, 'avanzarMundo').mockImplementation(marca(3))
    const cierra = vi.spyOn(jugador, 'cerrarTurno').mockImplementation(marca(4))
    const revisa = vi.spyOn(jugador, 'revisarConceptos').mockImplementation(marca(5))
    const vista = vi.spyOn(mundo, 'actualizarVista').mockImplementation((p) => ({ ...p, jugador: { ...p.jugador, cordura: 6 } }))
    const r = aplicar(partidaDePrueba(), { tipo: 'buscar' })
    expect(inicia.mock.calls[0][0].jugador.cordura).toBe(1)
    expect(avanza.mock.calls[0][0].jugador.cordura).toBe(2)
    expect(cierra.mock.calls[0][0].jugador.cordura).toBe(3)
    expect(revisa.mock.calls[0][0].jugador.cordura).toBe(4)
    expect(vista.mock.calls[0][0].jugador.cordura).toBe(5)
    expect(r.partida.jugador.cordura).toBe(6)
    expect(r.sucesos).toEqual([1, 2, 3, 4, 5].map((n) => ({ tipo: 'medito', cordura: n })))
  })

  // Defecto del prototipo: una pulsacion aplicaba la regla varias veces (un clic consumio 20
  // ofrendas). La mitad de reglas: una llamada a `aplicar` llama al manejador UNA vez.
  test('una llamada a aplicar llama al manejador una sola vez', () => {
    const manejador = vi.fn(nada)
    poner('ritual', manejador)
    aplicar(partidaDePrueba(), { tipo: 'ritual', ofrenda: UN_ITEM })
    expect(manejador).toHaveBeenCalledTimes(1)
  })
})

describe('lo que regresa', () => {
  test('aplicar no modifica la partida que recibe', () => {
    poner('buscar', (partida) => ({ partida: { ...partida, turno: partida.turno + 1 }, sucesos: [] }))
    const p = partidaDePrueba()
    const copia = JSON.stringify(p)
    aplicar(p, { tipo: 'buscar' })
    expect(JSON.stringify(p)).toBe(copia)
  })

  test('el azar que el manejador gasta queda guardado en la partida', () => {
    poner('buscar', (partida, _a, azar) => { azar.mundo.crudo(); azar.texto.crudo(); return { partida, sucesos: [] } })
    const p = partidaDePrueba()
    const r = aplicar(p, { tipo: 'buscar' })
    expect(r.partida.azar.mundo).not.toBe(p.azar.mundo)
    expect(r.partida.azar.texto).not.toBe(p.azar.texto)
  })

  // Defecto del prototipo: la cronica guardaba el texto ya armado (core/player.py:471).
  test('la cronica guarda sucesos narrables, no texto, y solo los ultimos 5', () => {
    poner('buscar', (partida) => ({
      partida,
      sucesos: [
        { tipo: 'busco_nada', variante: 7 },
        { tipo: 'obtuvo', item: UN_ITEM, cantidad: 1 },   // no es narrable
      ],
    }))
    let p = partidaDePrueba()
    for (let i = 0; i < 7; i++) p = aplicar(p, { tipo: 'buscar' }).partida
    expect(p.cronica).toHaveLength(5)
    // El suceso entero, con su variante: es un dato, no una frase.
    for (const s of p.cronica) expect(s).toEqual({ tipo: 'busco_nada', variante: 7 })
  })

  test('opciones solo ofrece acciones de la fase que ya tienen manejador y que validan', () => {
    expect(opciones(partidaDePrueba())).toEqual([])
    poner('buscar', nada)
    poner('atacar', nada)
    expect(opciones(partidaDePrueba())).toEqual(['buscar'])
    vi.spyOn(mundo, 'validar').mockReturnValue('casilla_agotada')
    expect(opciones(partidaDePrueba())).toEqual([])
  })
})

describe('11.6 la partida es reproducible (mitad del despachador)', () => {
  // La mitad de `nuevaPartida` esta en partida.test.ts, que si usa las piezas reales.
  test('misma partida y mismas acciones dan el mismo JSON', () => {
    poner('buscar', (partida, _a, azar) => ({
      partida: { ...partida, turno: partida.turno + azar.mundo.entero(1, 3) },
      sucesos: [{ tipo: 'busco_nada', variante: azar.texto.crudo() }],
    }))
    const jugar = () => {
      let p = partidaDePrueba()
      for (let i = 0; i < 10; i++) p = aplicar(p, { tipo: 'buscar' }).partida
      return p
    }
    expect(JSON.stringify(jugar())).toBe(JSON.stringify(jugar()))
    expect(jugar().azar).not.toEqual(partidaDePrueba().azar)
  })

  // Defecto del prototipo: el estado pendiente no se guardaba; salir en combate era un escape.
  test('la fase va dentro de la partida y sobrevive al JSON', () => {
    const p = partidaDePrueba({ fase: { tipo: 'combate', enemigo: 'coyote', vida: 3, vidaMax: 25, flechasDisparadas: 2, origen: 'guardian' } })
    expect(JSON.parse(JSON.stringify(p)).fase).toEqual(p.fase)
  })
})

// El orden del punto 9 de la seccion 15. De el depende que motivo ve el jugador.
describe('el orden de las revisiones', () => {
  const caro: Costo = { hambre: 0, sed: 0, energia: 9999, items: [{ item: UN_ITEM, cantidad: 1 }] }

  test('la fase va antes que todo: ni el validar de la pieza ni el costo se consultan', () => {
    poner('buscar', nada)
    const v = vi.spyOn(mundo, 'validar').mockReturnValue('casilla_agotada')
    const c = vi.spyOn(jugador, 'costoDe').mockReturnValue(caro)
    const enCombate = partidaDePrueba({ fase: { tipo: 'combate', enemigo: 'coyote', vida: 3, vidaMax: 25, flechasDisparadas: 0, origen: 'busqueda' } })
    expect(validar(enCombate, { tipo: 'buscar' })).toBe('fase_incorrecta')
    expect(v).not.toHaveBeenCalled()
    expect(c).not.toHaveBeenCalled()
  })

  test('sin manejador gana no_implementado, aunque el validar de la pieza tuviera otro motivo', () => {
    vi.spyOn(mundo, 'validar').mockReturnValue('casilla_agotada')
    expect(validar(partidaDePrueba(), { tipo: 'buscar' })).toBe('no_implementado')
  })

  test('el motivo de la pieza gana al costo: no es trampa antes que faltan materiales', () => {
    poner('colocarTrampa', nada)
    vi.spyOn(mundo, 'validar').mockReturnValue('no_es_trampa')
    vi.spyOn(jugador, 'costoDe').mockReturnValue(caro)
    expect(validar(partidaDePrueba(), { tipo: 'colocarTrampa', item: UN_ITEM })).toBe('no_es_trampa')
  })

  test('si faltan energia e items, el motivo es sin_energia', () => {
    poner('buscar', nada)
    vi.spyOn(jugador, 'costoDe').mockReturnValue(caro)
    expect(validar(partidaDePrueba(), { tipo: 'buscar' })).toBe('sin_energia')
  })

  // Una accion con parametro no se puede validar sin el: entra en cuanto tiene manejador, aunque
  // el validar de su pieza rechazaria la accion incompleta.
  test('opciones ofrece una accion con parametro sin validarla', () => {
    poner('mover', nada)
    const v = vi.spyOn(mundo, 'validar').mockReturnValue('borde_del_mapa')
    expect(opciones(partidaDePrueba())).toEqual(['mover'])
    expect(v).not.toHaveBeenCalled()
  })
})

describe('la tabla de costos y la de acciones casan', () => {
  // Lo que no aparece en ninguna tabla de costos cuesta cero. Si alguien quita una accion de su
  // tabla, pasa a ser gratis sin avisar: esta lista lo delata.
  test('las acciones que cuestan cero son las siete que lista el contrato (seccion 15)', () => {
    // buscar, descansar, mejorarCampamento y aprovechar tienen tabla propia en costos.ts o combate.ts.
    expect(COSTO_BUSCAR).toBeDefined()
    expect(DESCANSO).toBeDefined()
    expect(MEJORA_CAMPAMENTO).toBeDefined()
    expect(LISTA_OPORTUNIDADES.every((o) => typeof o.energia === 'number')).toBe(true)
    const conTabla = new Set<string>([
      ...Object.keys(COSTO_FIJO), ...CUESTA_SU_PARAMETRO, 'buscar', 'descansar', 'mejorarCampamento', 'aprovechar',
    ])
    expect(TIPOS_ACCION.filter((t) => !conTabla.has(t)).sort())
      .toEqual(['cosechar', 'equipar', 'fabricar', 'idear', 'ignorar', 'recogerTrampa', 'retarJefe'])
  })
})
