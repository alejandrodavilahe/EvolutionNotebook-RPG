// El resto de la pieza Mundo, fuera de las 10 rojas: generar, ver, cada resultado de buscar,
// campamento, trampas, huerto, clima, migraciones y alTerminarCombate.

import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  BIOMA, DERIVADAS_BASE, ENEMIGOS_MIGRACION, GENERACION_ESPECIALES, HUERTO, LADO_MAPA, LISTA_BIOMAS,
  MIGRACION, OPORTUNIDADES, TERRENOS, TRAMPAS,
} from '../catalogo'
import { casillaActual, casillaEn, cuantos } from '../comun'
import * as jugador from '../jugador'
import { azares, conCasilla, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type { Accion, Azares, Partida, Resultado } from '../tipos'
import { actualizarVista, alTerminarCombate, avanzarMundo, generarMundo, manejadores, validar } from '.'
import { especialDe, terrenoDe } from './mapa'

afterEach(() => { vi.restoreAllMocks() })

function correr(p: Partida, accion: Accion, azar: Azares = azares([])): Resultado {
  const m = manejadores[accion.tipo]
  if (!m) throw new Error(`mundo/ no tiene manejador para '${accion.tipo}'`)
  return m(p, accion, azar)
}
const BUSCAR: Accion = { tipo: 'buscar' }
const pradera = BIOMA.pradera
const conCampamento = (nivel: 1 | 2 | 3, x = 10, y = 10, cambios: Parcial<Partida> = {}) =>
  partidaDePrueba({ ...cambios, mundo: { ...(cambios.mundo ?? {}), campamento: { x, y, nivel } } })
const json = <T>(x: T): T => JSON.parse(JSON.stringify(x))
// Todo llanura y sin especiales en cualquier bioma (se comprueba abajo, en generarMundo).
const MAPA_LLANO = Array.from({ length: 400 }, () => [100, 100]).flat()

// Pradera en llanura (sin sesgo): enemigo 1-10, lugar 11-19, sendero 20-22, oportunidad 23-30,
// mineral 31-38, comida 39-68, agua 69-88, nada 89-100.

describe('generarMundo', () => {
  test('el terreno sale con los porcentajes EXACTOS de cada bioma', () => {
    for (const b of LISTA_BIOMAS) {
      const cuenta = { agua: 0, bosque: 0, montana: 0, llanura: 0 }
      for (let t = 1; t <= 100; t++) cuenta[terrenoDe(t, b.terreno)]++
      const { agua, bosque, montana } = b.terreno
      expect(cuenta, b.id).toEqual({ agua, bosque, montana, llanura: 100 - agua - bosque - montana })
    }
  })

  test('los especiales salen con los porcentajes de su terreno, en el orden mineral, planta, guardian', () => {
    for (const terreno of TERRENOS) {
      const cuenta = { mineral: 0, planta: 0, guardian: 0 }
      for (let t = 1; t <= 100; t++) {
        const e = especialDe(t, terreno)
        if (e) cuenta[e]++
      }
      expect(cuenta, terreno).toEqual(GENERACION_ESPECIALES[terreno])
    }
    expect([1, 4, 5, 9, 10, 11, 12].map((t) => especialDe(t, 'bosque')))
      .toEqual(['mineral', 'mineral', 'planta', 'planta', 'guardian', 'guardian', undefined])
  })

  test('dos tiradas 1..100 por casilla, por filas; la salida queda llanura, sin especial, agotada y vista', () => {
    // La primera casilla (0, 0) con [1, 1]: agua con mineral. La de salida, con lo mismo que las
    // demas que no sean la primera: bosque con guardian.
    const guion = [1, 1, ...Array.from({ length: 399 }, () => [30, 10]).flat()]
    const azar = azares(guion)
    const m = generarMundo('pradera', azar.mundo)
    expect(azar.mundo.restantes()).toBe(0)
    expect(azar.mundo.pedidos().every((x) => x.tipo === 'entero' && x.min === 1 && x.max === 100)).toBe(true)
    expect(m.lado).toBe(LADO_MAPA)
    expect(m.casillas).toHaveLength(LADO_MAPA * LADO_MAPA)
    expect(m.casillas[0]).toEqual({ terreno: 'agua', especial: 'mineral', vista: false, agotada: false })
    expect(m.casillas[1]).toEqual({ terreno: 'bosque', especial: 'guardian', vista: false, agotada: false })
    expect(m.posicion).toEqual({ x: 10, y: 10 })
    expect(m.casillas[10 * LADO_MAPA + 10]).toStrictEqual({ terreno: 'llanura', vista: true, agotada: true })
    expect(m).toStrictEqual({
      bioma: 'pradera', lado: LADO_MAPA, casillas: m.casillas, posicion: { x: 10, y: 10 },
      clima: { estado: 'calma' }, migraciones: [],
    })
  })

  test('el terreno sale de los porcentajes del bioma que se genera, no de uno fijo', () => {
    // Erial: agua 0, bosque 14, montana 43. En Pradera, 10 y 1 serian agua y 50 llanura.
    const guion = [10, 100, 50, 100, 1, 100, ...MAPA_LLANO.slice(6)]
    const m = generarMundo('erial_volcanico', azares(guion).mundo)
    expect(m.casillas.slice(0, 3).map((c) => c.terreno)).toEqual(['bosque', 'montana', 'bosque'])
  })

  test('el guion MAPA_LLANO da todo llanura y sin especiales en todos los biomas', () => {
    for (const b of LISTA_BIOMAS) {
      const m = generarMundo(b.id, azares(MAPA_LLANO).mundo)
      expect(m.casillas.every((c) => c.terreno === 'llanura' && !('especial' in c)), b.id).toBe(true)
    }
  })

  test('una casilla sin especial no lleva la clave: el mundo sobrevive al JSON', () => {
    const m = generarMundo('sabana', azares(Array.from({ length: 400 }, (_, i) => [50, i % 2 ? 100 : 3]).flat()).mundo)
    expect(json(m)).toStrictEqual(m)
  })
})

describe('actualizarVista', () => {
  const aCiegas = () => {
    const p = partidaDePrueba()
    return { ...p, mundo: { ...p.mundo, casillas: p.mundo.casillas.map((c) => ({ ...c, vista: false })) } }
  }
  const vistas = (p: Partida) => p.mundo.casillas.filter((c) => c.vista).length

  test('se ve a 2.5 mas la busqueda del jugador (base 1): 37 casillas desde el centro', () => {
    const p = actualizarVista(aCiegas())
    expect(vistas(p)).toBe(37)
    expect(casillaEn(p, 13, 10).vista).toBe(true)
    expect(casillaEn(p, 14, 10).vista).toBe(false)
    expect(casillaEn(p, 12, 12).vista).toBe(true)
    expect(casillaEn(p, 13, 12).vista).toBe(false)
  })

  test('con un hacha (busqueda 1.6, simulada) se ve mas lejos', () => {
    vi.spyOn(jugador, 'derivadas').mockReturnValue({ ...DERIVADAS_BASE, busqueda: 1.6 })
    const p = actualizarVista(aCiegas())
    expect(casillaEn(p, 14, 10).vista).toBe(true)
    expect(casillaEn(p, 13, 12).vista).toBe(true)
    expect(casillaEn(p, 15, 10).vista).toBe(false)
  })

  test('lo visto no se olvida, y si no hay nada nuevo devuelve la misma partida', () => {
    const lejos = conCasilla(aCiegas(), 0, 0, { vista: true })
    const p = actualizarVista(lejos)
    expect(casillaEn(p, 0, 0).vista).toBe(true)
    expect(actualizarVista(p)).toBe(p)
    expect(casillaEn(lejos, 10, 10).vista).toBe(false)   // no modifica la que recibe
  })
})

describe('mover', () => {
  test('hacia el borde se rechaza con borde_del_mapa', () => {
    const esquina = partidaDePrueba({ mundo: { posicion: { x: 0, y: 0 } } })
    expect(validar(esquina, { tipo: 'mover', direccion: 'norte' })).toBe('borde_del_mapa')
    expect(validar(esquina, { tipo: 'mover', direccion: 'oeste' })).toBe('borde_del_mapa')
    expect(validar(esquina, { tipo: 'mover', direccion: 'sur' })).toBeNull()
  })

  test('emite movio con el terreno de la casilla a la que llega; no gasta la casilla', () => {
    const p = conCasilla(partidaDePrueba(), 10, 9, { terreno: 'agua' })
    const r = correr(p, { tipo: 'mover', direccion: 'norte' })
    expect(r.sucesos).toEqual([{ tipo: 'movio', direccion: 'norte', terreno: 'agua', variante: 0 }])
    expect(casillaActual(r.partida).agotada).toBe(false)
    expect(p.mundo.posicion).toEqual({ x: 10, y: 10 })
  })
})

describe('buscar: la tabla del bioma', () => {
  test('lugar, sendero y oportunidad cambian la fase y agotan la casilla', () => {
    const lugar = correr(partidaDePrueba(), BUSCAR, azares([11, 2]))
    expect(lugar.partida.fase).toEqual({ tipo: 'decision', lugar: pradera.lugares[2] })
    expect(lugar.sucesos).toEqual([{ tipo: 'avisto_lugar', lugar: pradera.lugares[2] }])
    expect(casillaActual(lugar.partida).agotada).toBe(true)

    const sendero = correr(partidaDePrueba(), BUSCAR, azares([20, 1]))
    expect(sendero.partida.fase).toEqual({ tipo: 'decision', sendero: pradera.senderos[1].id })
    expect(sendero.sucesos).toEqual([{ tipo: 'avisto_sendero', sendero: pradera.senderos[1].id }])

    const azar = azares([23, 3])
    const oportunidad = correr(partidaDePrueba(), BUSCAR, azar)
    expect(oportunidad.partida.fase).toEqual({ tipo: 'oportunidad', oportunidad: OPORTUNIDADES[3] })
    expect(azar.mundo.pedidos()[1]).toEqual({ tipo: 'elegir', opciones: OPORTUNIDADES.length })
  })

  test('un enemigo de la tabla abre combate de origen busqueda y la casilla queda agotada', () => {
    const r = correr(partidaDePrueba(), BUSCAR, azares([10, 2]))
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo: pradera.enemigos[2], origen: 'busqueda' })
    expect(casillaActual(r.partida).agotada).toBe(true)
  })

  test('mineral: el hallazgo raro va con 0.15 y no pide pico; el mineral del bioma si', () => {
    const tabla = { tipo: 'entero', min: 1, max: 100 }
    const azar = azares([31, 1, 2])
    const raro = correr(partidaDePrueba(), BUSCAR, azar)
    expect(azar.mundo.pedidos()).toEqual([tabla, { tipo: 'prob', p: 0.15 }, { tipo: 'entero', min: 1, max: 2 }])
    expect(raro.sucesos).toEqual([{ tipo: 'hallazgo_raro', item: pradera.hallazgoRaro, cantidad: 2 }])
    expect(cuantos(raro.partida, pradera.hallazgoRaro)).toBe(2)

    // Sin pico no se tira la cantidad del mineral (el prototipo la tiraba igual: decision de esta
    // pieza, no cambia ninguna probabilidad).
    const azarSin = azares([31, 0])
    const sinPico = correr(partidaDePrueba(), BUSCAR, azarSin)
    expect(azarSin.mundo.pedidos()).toEqual([tabla, { tipo: 'prob', p: 0.15 }])
    expect(sinPico.sucesos).toEqual([{ tipo: 'mineral_sin_herramienta', herramienta: 'pico_hueso' }])

    const azar2 = azares([31, 0, 4])
    const conPico = correr(partidaDePrueba({ jugador: { inventario: { pico_hueso: 1 } } }), BUSCAR, azar2)
    expect(azar2.mundo.pedidos()).toEqual([tabla, { tipo: 'prob', p: 0.15 }, { tipo: 'entero', min: 2, max: 4 }])
    expect(conPico.sucesos).toEqual([{ tipo: 'mino', item: pradera.mineral, cantidad: 4 }])
    expect(cuantos(conPico.partida, pradera.mineral)).toBe(4)
  })

  test('comida: sube el hambre con su tope y da fibra y una planta del bioma', () => {
    const azar = azares([39, 1, 25, 3, 2])
    const r = correr(partidaDePrueba({ jugador: { hambre: 50 } }), BUSCAR, azar)
    expect(azar.mundo.pedidos().slice(1)).toEqual([
      { tipo: 'elegir', opciones: pradera.plantas.length },
      { tipo: 'entero', min: 15, max: 30 }, { tipo: 'entero', min: 1, max: 4 }, { tipo: 'entero', min: 0, max: 2 },
    ])
    expect(r.partida.jugador.hambre).toBe(75)
    expect(r.sucesos).toEqual([
      { tipo: 'encontro_comida', hambre: 25, variante: 0 },
      { tipo: 'obtuvo', item: 'fibra', cantidad: 3 },
      { tipo: 'obtuvo', item: pradera.plantas[1], cantidad: 2 },
    ])

    const llena = correr(partidaDePrueba({ jugador: { hambre: 90 } }), BUSCAR, azares([39, 0, 25, 1, 0]))
    expect(llena.partida.jugador.hambre).toBe(100)
    expect(llena.sucesos[0]).toEqual({ tipo: 'encontro_comida', hambre: 25, variante: 0 })   // nominal
    expect(llena.sucesos.filter((s) => s.tipo === 'obtuvo')).toHaveLength(1)   // 0 de la planta: no se anuncia
  })

  test('agua: sube la sed y con 0.15 contrae disenteria; la inmunidad la evita aunque se tire', () => {
    const azar = azares([69, 25, 1])
    const r = correr(partidaDePrueba({ jugador: { sed: 50 } }), BUSCAR, azar)
    expect(azar.mundo.pedidos()).toEqual([
      { tipo: 'entero', min: 1, max: 100 }, { tipo: 'entero', min: 20, max: 40 }, { tipo: 'prob', p: 0.15 },
    ])
    expect(r.partida.jugador.sed).toBe(75)
    expect(r.partida.jugador.enfermedades).toEqual(['disenteria'])
    expect(r.sucesos).toEqual([{ tipo: 'encontro_agua', sed: 25, variante: 0 }, { tipo: 'contrajo', enfermedad: 'disenteria' }])

    const azarInmune = azares([69, 25, 1])
    const inmune = correr(partidaDePrueba({ jugador: { mutaciones: ['anticuerpos'] } }), BUSCAR, azarInmune)
    expect(azarInmune.mundo.pedidos()).toEqual(azar.mundo.pedidos())   // se tira siempre
    expect(inmune.partida.jugador.enfermedades).toEqual([])
    expect(inmune.sucesos.map((s) => s.tipo)).toEqual(['encontro_agua'])
  })

  test('agua: el odre lleno no baja ni avisa', () => {
    const p = partidaDePrueba({ jugador: { inventario: { odre: 1, agua_turbia: 5 } } })
    const r = correr(p, BUSCAR, azares([69, 25, 0]))
    expect(cuantos(r.partida, 'agua_turbia')).toBe(5)
    expect(r.sucesos.some((s) => s.tipo === 'odre_relleno')).toBe(false)
  })

  test('la tabla es la del bioma donde se esta: en Sabana la tirada 20 es enemigo (en Pradera, sendero)', () => {
    const azar = azares([20, 1])
    const r = correr(partidaDePrueba({ mundo: { bioma: 'sabana' } }), BUSCAR, azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'entero', min: 1, max: 100 }, { tipo: 'elegir', opciones: BIOMA.sabana.enemigos.length }])
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo: BIOMA.sabana.enemigos[1], origen: 'busqueda' })
  })

  test('el bosque duplica la comida (suma 130) y la montana el mineral (suma 108)', () => {
    // Bosque: la comida va de 39 a 98; sin sesgo, 98 seria nada.
    const azarB = azares([98, 0, 20, 1, 0])
    const bosque = correr(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'bosque' }), BUSCAR, azarB)
    expect(azarB.mundo.pedidos()[0]).toEqual({ tipo: 'entero', min: 1, max: 130 })
    expect(bosque.sucesos[0]).toEqual({ tipo: 'encontro_comida', hambre: 20, variante: 0 })
    // Montana: el mineral va de 31 a 46; sin sesgo, 46 seria comida.
    const azarM = azares([46, 0, 20, 1, 0])
    const montana = correr(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'montana' }), BUSCAR, azarM)
    expect(azarM.mundo.pedidos()[0]).toEqual({ tipo: 'entero', min: 1, max: 108 })
    expect(montana.sucesos).toEqual([{ tipo: 'mineral_sin_herramienta', herramienta: 'pico_hueso' }])
  })

  test('buscar otra vez donde ya se vencio al guardian se rechaza con casilla_agotada', () => {
    const abierto = correr(conCasilla(partidaDePrueba(), 10, 10, { especial: 'guardian' }), BUSCAR)
    const enemigo = abierto.partida.fase.tipo === 'combate' ? abierto.partida.fase.enemigo : undefined
    expect(enemigo).toBeDefined()
    const vencido = { ...alTerminarCombate(abierto.partida, 'guardian', enemigo!, 'victoria'), fase: { tipo: 'mapa' as const } }
    expect(validar(vencido, BUSCAR)).toBe('casilla_agotada')
  })

  test('nada: busco_nada, y la casilla queda agotada', () => {
    const r = correr(partidaDePrueba(), BUSCAR, azares([89]))
    expect(r.sucesos).toEqual([{ tipo: 'busco_nada', variante: 0 }])
    expect(casillaActual(r.partida).agotada).toBe(true)
  })

  test('la casilla de planta da hambre 20, fibra 2 y ajenjo 1, sin tirar', () => {
    const p = conCasilla(partidaDePrueba({ jugador: { hambre: 50 } }), 10, 10, { especial: 'planta' })
    const r = correr(p, BUSCAR)
    expect(r.partida.jugador.hambre).toBe(70)
    expect(r.sucesos).toEqual([
      { tipo: 'encontro_comida', hambre: 20, variante: 0 },
      { tipo: 'obtuvo', item: 'fibra', cantidad: 2 },
      { tipo: 'obtuvo', item: 'ajenjo', cantidad: 1 },
    ])
  })

  test('sin pico la casilla de mineral se agota igual y el mineral se pierde', () => {
    const r = correr(conCasilla(partidaDePrueba(), 10, 10, { especial: 'mineral' }), BUSCAR)
    expect(casillaActual(r.partida).agotada).toBe(true)
    expect(validar(r.partida, BUSCAR)).toBe('casilla_agotada')
  })
})

describe('viajar por un sendero', () => {
  test('el mundo de destino nace de cero: centro, calma, sin migraciones, trampas, huerto ni lugar', () => {
    let p = partidaDePrueba({
      fase: { tipo: 'decision', sendero: 'pradera_a_bosque' },
      mundo: {
        lugar: 'lago_sereno', posicion: { x: 2, y: 2 },
        clima: { estado: 'activo', clima: 'tormenta_electrica', restan: 2 },
        migraciones: [{ x: 5, y: 5, enemigo: ENEMIGOS_MIGRACION[0], restan: 4 }],
      },
    })
    p = conCasilla(conCasilla(p, 3, 3, { trampa: { item: 'trampa_fosa', avances: 2 } }), 4, 4, { huerto: { crecimiento: 30 } })
    const r = correr(p, { tipo: 'viajar' }, azares(MAPA_LLANO))
    const m = r.partida.mundo
    expect(m.bioma).toBe('bosque_templado')
    expect(m.posicion).toEqual({ x: 10, y: 10 })
    expect(m.clima).toEqual({ estado: 'calma' })
    expect(m.migraciones).toEqual([])
    expect(m.casillas.some((c) => c.trampa || c.huerto)).toBe(false)
    expect('lugar' in m).toBe(false)
    expect(m).toStrictEqual(generarMundo('bosque_templado', azares(MAPA_LLANO).mundo))
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
    expect(r.sucesos).toEqual([{ tipo: 'viajo_bioma', bioma: 'bosque_templado', variante: 0 }])   // sin campamento, no avisa perdida
  })
})

describe('campamento', () => {
  test('fundar: crea el nivel 1 en la casilla y anota tuvo_campamento; se puede en agua', () => {
    const r = correr(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'agua' }), { tipo: 'fundarCampamento' })
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'agua' }), { tipo: 'fundarCampamento' })).toBeNull()
    expect(r.partida.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 1 })
    expect(r.partida.jugador.hitos).toEqual(['tuvo_campamento'])
    expect(r.sucesos).toEqual([{ tipo: 'campamento_fundado' }])
  })

  test('fundar se rechaza si ya hay uno en el bioma, o si la casilla tiene trampa o huerto', () => {
    expect(validar(conCampamento(1, 3, 3), { tipo: 'fundarCampamento' })).toBe('campamento_existe')
    const trampa = conCasilla(partidaDePrueba(), 10, 10, { trampa: { item: 'trampa_fosa', avances: 0 } })
    expect(validar(trampa, { tipo: 'fundarCampamento' })).toBe('casilla_ocupada')
    const huerto = conCasilla(partidaDePrueba(), 10, 10, { huerto: { crecimiento: 0 } })
    expect(validar(huerto, { tipo: 'fundarCampamento' })).toBe('casilla_ocupada')
  })

  test('mejorar pide campamento, estar en su casilla y no estar al maximo', () => {
    const mejorar: Accion = { tipo: 'mejorarCampamento' }
    expect(validar(partidaDePrueba(), mejorar)).toBe('sin_campamento')
    expect(validar(conCampamento(1, 3, 3), mejorar)).toBe('fuera_del_campamento')
    expect(validar(conCampamento(3), mejorar)).toBe('campamento_al_maximo')
    const r = correr(conCampamento(2), mejorar)
    expect(r.partida.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 3 })
    expect(r.sucesos).toEqual([{ tipo: 'campamento_mejorado', nivel: 3 }])
  })
})

describe('trampas', () => {
  const colocar = (item: string): Accion => ({ tipo: 'colocarTrampa', item: item as never })

  test('colocar: solo trampas del catalogo, en su terreno y en casilla libre', () => {
    expect(validar(partidaDePrueba(), colocar('trampa_lazo'))).toBe('no_es_trampa')
    expect(validar(partidaDePrueba(), colocar('fibra'))).toBe('no_es_trampa')
    expect(validar(partidaDePrueba(), colocar('nasa_pesca'))).toBe('terreno_invalido')
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'agua' }), colocar('trampa_fosa'))).toBe('terreno_invalido')
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { terreno: 'agua' }), colocar('nasa_pesca'))).toBeNull()
    expect(validar(conCampamento(1), colocar('trampa_fosa'))).toBe('casilla_ocupada')
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { huerto: { crecimiento: 0 } }), colocar('trampa_fosa'))).toBe('casilla_ocupada')
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { trampa: { item: 'trampa_fosa', avances: 0 } }), colocar('trampa_fosa'))).toBe('casilla_ocupada')
  })

  test('colocar pone la trampa en la casilla y no toca el inventario (lo cobra el despachador)', () => {
    const p = partidaDePrueba({ jugador: { inventario: { trampa_fosa: 1 } } })
    const r = correr(p, colocar('trampa_fosa'))
    expect(casillaActual(r.partida).trampa).toEqual({ item: 'trampa_fosa', avances: 0 })
    expect(cuantos(r.partida, 'trampa_fosa')).toBe(1)
    expect(r.sucesos).toEqual([{ tipo: 'trampa_colocada', trampa: 'trampa_fosa' }])
  })

  test('en turno par sube avances; al llegar al minimo tira con 0.4 y la presa sale de su botin', () => {
    const fosa = TRAMPAS[0]
    const con = (avances: number, turno: number, botin?: 'piel') =>
      conCasilla(partidaDePrueba({ turno }), 3, 3, { trampa: botin ? { item: fosa.item, avances, botin } : { item: fosa.item, avances } })

    const casi = avanzarMundo(con(8, 2), azares([0, 0]))   // migracion no, clima no
    expect(casillaEn(casi.partida, 3, 3).trampa).toEqual({ item: fosa.item, avances: 9 })

    const azar = azares([1, 1, 0, 0])
    const cae = avanzarMundo(con(9, 2), azar)
    expect(azar.mundo.pedidos().slice(0, 2)).toEqual([{ tipo: 'prob', p: 0.4 }, { tipo: 'elegir', opciones: fosa.botin.length }])
    expect(casillaEn(cae.partida, 3, 3).trampa).toEqual({ item: fosa.item, avances: 10, botin: fosa.botin[1] })
    expect(cae.sucesos).toContainEqual({ tipo: 'trampa_capturo', trampa: fosa.item })

    const llena = avanzarMundo(con(12, 2, 'piel'), azares([0, 0]))
    expect(casillaEn(llena.partida, 3, 3).trampa).toEqual({ item: fosa.item, avances: 13, botin: 'piel' })

    const impar = avanzarMundo(con(9, 3), azares([0]))
    expect(casillaEn(impar.partida, 3, 3).trampa).toEqual({ item: fosa.item, avances: 9 })
  })

  test('recoger da la cantidad de la trampa y la trampa se pierde; sin presa no hay nada que recoger', () => {
    expect(validar(partidaDePrueba(), { tipo: 'recogerTrampa' })).toBe('nada_que_recoger')
    const vacia = conCasilla(partidaDePrueba(), 10, 10, { trampa: { item: 'trampa_fosa', avances: 20 } })
    expect(validar(vacia, { tipo: 'recogerTrampa' })).toBe('nada_que_recoger')

    const p = conCasilla(partidaDePrueba(), 10, 10, { trampa: { item: 'nasa_pesca', avances: 11, botin: 'pescado' } })
    const r = correr(p, { tipo: 'recogerTrampa' })
    expect(cuantos(r.partida, 'pescado')).toBe(TRAMPAS[1].cantidad)
    expect(cuantos(r.partida, 'nasa_pesca')).toBe(0)
    expect('trampa' in casillaActual(r.partida)).toBe(false)
    expect(json(r.partida)).toStrictEqual(r.partida)
    expect(r.sucesos).toEqual([{ tipo: 'trampa_recogida', trampa: 'nasa_pesca', botin: 'pescado', cantidad: 1 }])
  })
})

describe('huerto', () => {
  test('plantar pide campamento en el bioma, no en agua y casilla libre (la del campamento esta ocupada)', () => {
    expect(validar(partidaDePrueba(), { tipo: 'plantarHuerto' })).toBe('sin_campamento')
    const otra = conCampamento(1, 3, 3)
    expect(validar(conCasilla(otra, 10, 10, { terreno: 'agua' }), { tipo: 'plantarHuerto' })).toBe('terreno_invalido')
    expect(validar(conCampamento(1), { tipo: 'plantarHuerto' })).toBe('casilla_ocupada')
    expect(validar(conCasilla(otra, 10, 10, { trampa: { item: 'trampa_fosa', avances: 0 } }), { tipo: 'plantarHuerto' })).toBe('casilla_ocupada')
    expect(validar(otra, { tipo: 'plantarHuerto' })).toBeNull()

    const r = correr(otra, { tipo: 'plantarHuerto' })
    expect(casillaActual(r.partida).huerto).toEqual({ crecimiento: 0 })
    expect(r.sucesos).toEqual([{ tipo: 'huerto_plantado' }])
  })

  test('crece 10 en cada turno, par o impar, y avisa una sola vez al llegar al tope', () => {
    const con = (crecimiento: number, turno: number) => conCasilla(partidaDePrueba({ turno }), 4, 4, { huerto: { crecimiento } })
    expect(casillaEn(avanzarMundo(con(0, 3), azares([0])).partida, 4, 4).huerto).toEqual({ crecimiento: 10 })
    const listo = avanzarMundo(con(90, 3), azares([0]))
    expect(casillaEn(listo.partida, 4, 4).huerto).toEqual({ crecimiento: HUERTO.tope })
    expect(listo.sucesos).toEqual([{ tipo: 'huerto_listo' }])
    const ya = avanzarMundo(con(HUERTO.tope, 2), azares([0, 0]))
    expect(ya.sucesos).toEqual([])
  })

  test('cosechar: sin huerto no hay nada; sin terminar no esta listo; listo da cosecha y fibra y vuelve a 0', () => {
    expect(validar(partidaDePrueba(), { tipo: 'cosechar' })).toBe('nada_que_recoger')
    expect(validar(conCasilla(partidaDePrueba(), 10, 10, { huerto: { crecimiento: 90 } }), { tipo: 'cosechar' })).toBe('huerto_no_listo')

    const azar = azares([7])
    const r = correr(conCasilla(partidaDePrueba(), 10, 10, { huerto: { crecimiento: HUERTO.tope } }), { tipo: 'cosechar' }, azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'entero', min: 3, max: 8 }])
    expect(cuantos(r.partida, 'cosecha_huerto')).toBe(3)
    expect(cuantos(r.partida, 'fibra')).toBe(7)
    expect(casillaActual(r.partida).huerto).toEqual({ crecimiento: 0 })
    expect(r.sucesos).toEqual([
      { tipo: 'cosecho' }, { tipo: 'obtuvo', item: 'cosecha_huerto', cantidad: 3 }, { tipo: 'obtuvo', item: 'fibra', cantidad: 7 },
    ])
  })
})

describe('clima', () => {
  const clima = pradera.climas[0]
  const activo = (restan: number, cambios: Parcial<Partida> = {}) =>
    partidaDePrueba({ turno: 3, ...cambios, mundo: { ...(cambios.mundo ?? {}), clima: { estado: 'activo', clima, restan } } })

  test('en calma, si no sale la tirada, no cambia nada', () => {
    const p = partidaDePrueba({ turno: 3 })
    expect(avanzarMundo(p, azares([0])).partida).toBe(p)
  })

  test('a la intemperie quita 15 de vida y 15 de energia; los sucesos llevan lo nominal', () => {
    const r = avanzarMundo(activo(3, { jugador: { energia: 5 } }), azares([]))
    expect(r.partida.jugador.vida).toBe(85)
    expect(r.partida.jugador.energia).toBe(0)
    expect(r.sucesos).toEqual([{ tipo: 'clima_dano', clima, vida: 15, energia: 15 }])
  })

  // Contrato, seccion 15, "Respuestas durante la ola 1": `clima_dano` es solo a la intemperie
  // (nivel aqui 0); en el campamento que no cubre del todo es `clima_dano_leve`, que solo quita vida
  // (main.py:767 contra :770).
  test('el resguardo es el nivel de campamento AQUI: 1 es golpe leve, solo vida; 2 o mas resguarda; fuera de su casilla, intemperie', () => {
    const uno = avanzarMundo(activo(3, { jugador: { energia: 50 }, mundo: { campamento: { x: 10, y: 10, nivel: 1 } } }), azares([]))
    expect(uno.partida.jugador.vida).toBe(95)
    expect(uno.partida.jugador.energia).toBe(50)
    expect(uno.sucesos).toEqual([{ tipo: 'clima_dano_leve', clima, vida: 5 }])

    const dos = avanzarMundo(activo(3, { mundo: { campamento: { x: 10, y: 10, nivel: 2 } } }), azares([]))
    expect(dos.partida.jugador.vida).toBe(100)
    expect(dos.sucesos).toEqual([{ tipo: 'clima_resguardo', clima }])

    const fuera = avanzarMundo(activo(3, { jugador: { energia: 50 }, mundo: { campamento: { x: 3, y: 3, nivel: 3 } } }), azares([]))
    expect(fuera.partida.jugador.vida).toBe(85)
    expect(fuera.partida.jugador.energia).toBe(35)
    expect(fuera.sucesos).toEqual([{ tipo: 'clima_dano', clima, vida: 15, energia: 15 }])
  })

  test('el golpe leve tambien mata, y la causa es el clima', () => {
    const r = avanzarMundo(activo(3, { jugador: { vida: 5 }, mundo: { campamento: { x: 10, y: 10, nivel: 1 } } }), azares([]))
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'clima', clima } })
    expect(r.sucesos).toEqual([{ tipo: 'clima_dano_leve', clima, vida: 5 }])
  })

  test('un clima de duracion 1 no dana nunca', () => {
    let p = partidaDePrueba({ turno: 3, mundo: { clima: { estado: 'aviso', clima, duracion: 1 } } })
    p = avanzarMundo(p, azares([])).partida
    const fin = avanzarMundo(p, azares([]))
    expect(fin.partida.mundo.clima).toEqual({ estado: 'calma' })
    expect(fin.partida.jugador.vida).toBe(100)
    expect(fin.sucesos).toEqual([{ tipo: 'clima_fin', clima }])
  })

  test('si el clima mata, los huertos de ese turno ya no crecen', () => {
    const p = conCasilla(activo(3, { jugador: { vida: 10 } }), 4, 4, { huerto: { crecimiento: 0 } })
    const r = avanzarMundo(p, azares([]))
    expect(r.partida.fase.tipo).toBe('muerto')
    expect(casillaEn(r.partida, 4, 4).huerto).toEqual({ crecimiento: 0 })
  })
})

describe('migraciones', () => {
  test('en turno par puede aparecer una (0.05) fuera del agua, con sus 15 avances', () => {
    const azar = azares([1, 3, 4, 1, 0])
    const r = avanzarMundo(partidaDePrueba({ turno: 2 }), azar)
    expect(azar.mundo.pedidos().slice(0, 4)).toEqual([
      { tipo: 'prob', p: MIGRACION.prob }, { tipo: 'entero', min: 0, max: 19 }, { tipo: 'entero', min: 0, max: 19 },
      { tipo: 'elegir', opciones: ENEMIGOS_MIGRACION.length },
    ])
    expect(r.partida.mundo.migraciones).toEqual([{ x: 3, y: 4, enemigo: ENEMIGOS_MIGRACION[1], restan: MIGRACION.avances }])
    expect(r.sucesos).toEqual([{ tipo: 'migracion_aparecio', enemigo: ENEMIGOS_MIGRACION[1], x: 3, y: 4 }])

    const agua = avanzarMundo(conCasilla(partidaDePrueba({ turno: 2 }), 3, 4, { terreno: 'agua' }), azares([1, 3, 4, 0]))
    expect(agua.partida.mundo.migraciones).toEqual([])
  })

  test('con el maximo no se tira; en turno impar no avanzan', () => {
    const dos = [{ x: 1, y: 1, enemigo: ENEMIGOS_MIGRACION[0], restan: 5 }, { x: 2, y: 2, enemigo: ENEMIGOS_MIGRACION[1], restan: 5 }]
    const azar = azares([0])
    const r = avanzarMundo(partidaDePrueba({ turno: 2, mundo: { migraciones: dos } }), azar)
    expect(azar.mundo.pedidos()).toEqual([{ tipo: 'prob', p: 0.08 }])   // solo el clima
    expect(r.partida.mundo.migraciones.map((m) => m.restan)).toEqual([4, 4])

    const impar = avanzarMundo(partidaDePrueba({ turno: 3, mundo: { migraciones: dos } }), azares([0]))
    expect(impar.partida.mundo.migraciones).toEqual(dos)
  })
})

describe('alTerminarCombate', () => {
  const [mamut, manada] = ENEMIGOS_MIGRACION
  const otraCasilla = { x: 3, y: 3, enemigo: mamut, restan: 2 }
  const deManada = { x: 10, y: 10, enemigo: manada, restan: 3 }
  const primera = { x: 10, y: 10, enemigo: mamut, restan: 4 }
  const segunda = { x: 10, y: 10, enemigo: mamut, restan: 6 }
  const dos = partidaDePrueba({ mundo: { migraciones: [otraCasilla, deManada, primera, segunda] } })

  test('migracion: victoria o domesticar quitan SOLO la primera de ESTA casilla con ese enemigo, y no agotan; huir no', () => {
    for (const desenlace of ['victoria', 'domesticado'] as const) {
      const r = alTerminarCombate(dos, 'migracion', mamut, desenlace)
      expect(r.mundo.migraciones, desenlace).toEqual([otraCasilla, deManada, segunda])
      expect(casillaActual(r), desenlace).toEqual(casillaActual(dos))
    }
    expect(alTerminarCombate(dos, 'migracion', mamut, 'huida')).toBe(dos)
  })

  test('si la migracion ya caduco, o el origen es otro, no hace nada', () => {
    const sola = partidaDePrueba()
    expect(alTerminarCombate(sola, 'migracion', mamut, 'victoria')).toBe(sola)
    expect(alTerminarCombate(dos, 'busqueda', mamut, 'victoria')).toBe(dos)
    expect(alTerminarCombate(dos, 'tribu', mamut, 'victoria')).toBe(dos)
  })
})

describe('los topes salen de derivadas, no de un 100 fijo', () => {
  // Un tope distinto por estadistica, todos por encima de 100: leer el campo equivocado, o un
  // 100 fijo, da otro numero.
  const topes = () => vi.spyOn(jugador, 'derivadas').mockReturnValue({ ...DERIVADAS_BASE, hambreMax: 150, sedMax: 160, energiaMax: 200 })

  test('la comida sube el hambre hasta hambreMax', () => {
    topes()
    const r = correr(partidaDePrueba({ jugador: { hambre: 140 } }), BUSCAR, azares([39, 0, 25, 1, 0]))
    expect(r.partida.jugador.hambre).toBe(150)
    const planta = correr(conCasilla(partidaDePrueba({ jugador: { hambre: 120 } }), 10, 10, { especial: 'planta' }), BUSCAR)
    expect(planta.partida.jugador.hambre).toBe(140)
  })

  test('el agua sube la sed hasta sedMax', () => {
    topes()
    const r = correr(partidaDePrueba({ jugador: { sed: 150 } }), BUSCAR, azares([69, 25, 0]))
    expect(r.partida.jugador.sed).toBe(160)
  })

  test('el clima baja la energia sin topar por debajo de energiaMax', () => {
    topes()
    const p = partidaDePrueba({ turno: 3, jugador: { energia: 190 }, mundo: { clima: { estado: 'activo', clima: 'tormenta_electrica', restan: 3 } } })
    expect(avanzarMundo(p, azares([])).partida.jugador.energia).toBe(175)
  })
})

describe('nada modifica la partida que recibe', () => {
  test('ninguno de los 9 manejadores, ni avanzarMundo ni alTerminarCombate, cambia su entrada', () => {
    const casos: [Partida, (p: Partida) => unknown][] = [
      [partidaDePrueba(), (p) => correr(p, BUSCAR, azares([69, 25, 1]))],
      [conCasilla(partidaDePrueba(), 10, 10, { especial: 'mineral' }), (p) => correr(p, BUSCAR)],
      [partidaDePrueba(), (p) => correr(p, { tipo: 'fundarCampamento' })],
      [conCampamento(1), (p) => correr(p, { tipo: 'mejorarCampamento' })],
      [conCasilla(partidaDePrueba(), 10, 10, { trampa: { item: 'trampa_fosa', avances: 11, botin: 'piel' } }), (p) => correr(p, { tipo: 'recogerTrampa' })],
      [conCasilla(partidaDePrueba(), 10, 10, { huerto: { crecimiento: 100 } }), (p) => correr(p, { tipo: 'cosechar' }, azares([5]))],
      [partidaDePrueba(), (p) => correr(p, { tipo: 'mover', direccion: 'norte' })],
      [partidaDePrueba({ fase: { tipo: 'decision', sendero: 'pradera_a_bosque' }, mundo: { campamento: { x: 10, y: 10, nivel: 1 } } }),
        (p) => correr(p, { tipo: 'viajar' }, azares(MAPA_LLANO))],
      [partidaDePrueba({ fase: { tipo: 'decision', lugar: 'lago_sereno' } }), (p) => correr(p, { tipo: 'viajar' })],
      [partidaDePrueba(), (p) => correr(p, { tipo: 'colocarTrampa', item: 'trampa_fosa' })],
      [conCampamento(1, 3, 3), (p) => correr(p, { tipo: 'plantarHuerto' })],
      [conCasilla(partidaDePrueba(), 10, 10, { especial: 'guardian' }), (p) => alTerminarCombate(p, 'guardian', 'guardian_zona', 'victoria')],
      [partidaDePrueba({ mundo: { migraciones: [{ x: 10, y: 10, enemigo: 'mamut', restan: 3 }] } }),
        (p) => alTerminarCombate(p, 'migracion', 'mamut', 'victoria')],
      [conCasilla(partidaDePrueba({ turno: 2, mundo: { clima: { estado: 'activo', clima: 'tormenta_electrica', restan: 3 } } }), 1, 1,
        { trampa: { item: 'trampa_fosa', avances: 9 } }), (p) => avanzarMundo(p, azares([1, 0, 1, 5, 5, 0]))],
    ]
    for (const [p, f] of casos) {
      const antes = JSON.stringify(p)
      f(p)
      expect(JSON.stringify(p)).toBe(antes)
    }
  })
})

