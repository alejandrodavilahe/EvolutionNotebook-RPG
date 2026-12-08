// Las 10 pruebas rojas de la terminal 2 (contrato, seccion 10, bloque "Terminal 2"). Cada una es un
// defecto del prototipo; el nombre de la prueba dice cual. Se prueban las funciones de mundo/
// directamente, no a traves de `aplicar`.

import { describe, expect, test } from 'vitest'
import { BIOMA, CASILLA_ESPECIAL, ENEMIGO, ENEMIGO_GUARDIAN, ENEMIGOS_MIGRACION } from '../catalogo'
import { casillaActual, cuantos, darItems, nivelCampamentoAqui } from '../comun'
import { azares, conCasilla, partidaDePrueba } from '../pruebas/fabrica'
import type { Accion, Azares, Partida, Resultado } from '../tipos'
import { alTerminarCombate, avanzarMundo, manejadores, validar } from '.'

function correr(p: Partida, accion: Accion, azar: Azares = azares([])): Resultado {
  const m = manejadores[accion.tipo]
  if (!m) throw new Error(`mundo/ no tiene manejador para '${accion.tipo}'`)
  return m(p, accion, azar)
}
const BUSCAR: Accion = { tipo: 'buscar' }

// Un guion para `generarMundo` que deja todo el mapa en llanura y sin especiales, en cualquier
// bioma: por casilla, 100 para el terreno (agua + bosque + montana no llega a 100 en ningun bioma;
// el que mas suma es el Erial, 57) y 100 para el especial. mundo.test.ts lo comprueba bioma por bioma.
const MAPA_LLANO = Array.from({ length: 400 }, () => [100, 100]).flat()

// La partida de prueba esta en Pradera, en llanura, en (10, 10). Pesos de Pradera: enemigo 10,
// lugar 9, sendero 3, oportunidad 8, mineral 8, comida 30, agua 20, nada 12. Con sesgo de agua
// (x2 al agua) la suma es 120 y el agua va de 69 a 108; sin sesgo, de 69 a 88.

describe('Terminal 2: las pruebas rojas', () => {
  // main.py:235-239: el boton de buscar movia al azar entre las 4 direcciones.
  test('1. mover va a la direccion que se pide, sin tirar el azar del mundo', () => {
    const esperado = { norte: { x: 10, y: 9 }, sur: { x: 10, y: 11 }, este: { x: 11, y: 10 }, oeste: { x: 9, y: 10 } }
    for (const [direccion, destino] of Object.entries(esperado)) {
      const azar = azares([0, 1, 2, 3])
      const r = correr(partidaDePrueba(), { tipo: 'mover', direccion: direccion as keyof typeof esperado }, azar)
      expect(r.partida.mundo.posicion, direccion).toEqual(destino)
      expect(azar.mundo.pedidos(), direccion).toEqual([])
    }
  })

  // core/world.py:218-219 y main.py:249: la busqueda sumaba 15 a la tirada, asi que en Pradera,
  // Taiga y Bosque Templado nunca salia un enemigo. Ahora se tira entre 1 y la suma de los pesos
  // ya ajustados por el terreno.
  test('2. buscar tira entre 1 y la suma de los pesos con el sesgo del terreno: en Pradera sale un enemigo', () => {
    const azar = azares([1, 0])
    const r = correr(partidaDePrueba(), BUSCAR, azar)
    expect(azar.mundo.pedidos()[0]).toEqual({ tipo: 'entero', min: 1, max: 100 })
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo: BIOMA.pradera.enemigos[0], origen: 'busqueda' })

    // En agua el peso del agua se duplica: la suma es 120 y la tirada 89 ya es agua (sin el
    // sesgo seria `nada`).
    const enAgua = conCasilla(partidaDePrueba(), 10, 10, { terreno: 'agua' })
    const azarAgua = azares([89, 30, 0])
    const r2 = correr(enAgua, BUSCAR, azarAgua)
    expect(azarAgua.mundo.pedidos()[0]).toEqual({ tipo: 'entero', min: 1, max: 120 })
    expect(r2.sucesos).toContainEqual({ tipo: 'encontro_agua', sed: 30, variante: 0 })
  })

  // main.py:242-248 y core/ui.py:128: `searched` solo lo leia el dibujo; la casilla especial
  // rendia otra vez cada que se pasaba por ella.
  test('3. buscar agota la casilla, tambien la especial: volver a buscar ahi se rechaza', () => {
    const pico = CASILLA_ESPECIAL.mineral.requiere
    const p = darItems(conCasilla(partidaDePrueba(), 10, 10, { especial: 'mineral' }), pico, 1)
    const r = correr(p, BUSCAR)
    expect(cuantos(r.partida, 'piedra')).toBe(5)
    expect(casillaActual(r.partida).agotada).toBe(true)
    expect(validar(r.partida, BUSCAR)).toBe('casilla_agotada')

    const planta = correr(conCasilla(partidaDePrueba(), 10, 10, { especial: 'planta' }), BUSCAR)
    expect(casillaActual(planta.partida).agotada).toBe(true)
  })

  // main.py:556 y core/world.py:195: `has_camp` y `camp_level` eran dos campos; viajar apagaba uno
  // y dejaba el otro, y el campamento no estaba en ninguna casilla.
  test('4. el campamento es un solo campo, vive en su casilla y se pierde entero al cambiar de bioma', () => {
    let p = correr(partidaDePrueba(), { tipo: 'fundarCampamento' }).partida
    expect(p.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 1 })
    p = correr(p, { tipo: 'mejorarCampamento' }).partida
    expect(p.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 2 })
    expect(nivelCampamentoAqui(p)).toBe(2)

    const lejos = correr(p, { tipo: 'mover', direccion: 'norte' }).partida
    expect(nivelCampamentoAqui(lejos)).toBe(0)

    const enSendero: Partida = { ...p, fase: { tipo: 'decision', sendero: 'pradera_a_sabana' } }
    const r = correr(enSendero, { tipo: 'viajar' }, azares(MAPA_LLANO))
    expect(r.partida.mundo.bioma).toBe('sabana')
    expect(r.partida.mundo.campamento).toBeUndefined()
    expect(nivelCampamentoAqui(r.partida)).toBe(0)
    expect(r.sucesos).toContainEqual({ tipo: 'campamento_perdido' })
  })

  // core/world.py:301-309: las migraciones se dibujaban y ninguna regla las tocaba.
  // La migracion no es contenido de la casilla (contrato, seccion 15, "Respuestas durante la ola
  // 1"): buscar donde hay una abre su combate y no toca la casilla, ni la tabla ni su especial.
  test('5. las migraciones se manejan: buscar en su casilla abre su combate sin tocar la casilla, vencerla la quita y caducan', () => {
    const enemigo = ENEMIGOS_MIGRACION[0]
    const migracion = { x: 10, y: 10, enemigo, restan: 5 }
    const p = conCasilla(partidaDePrueba({ mundo: { migraciones: [migracion] } }), 10, 10, { agotada: true })
    expect(validar(p, BUSCAR)).toBeNull()
    const azar = azares([1, 0])
    const r = correr(p, BUSCAR, azar)
    expect(r.partida.fase).toMatchObject({ tipo: 'combate', enemigo, origen: 'migracion' })
    expect(r.sucesos).toEqual([{ tipo: 'combate_inicio', enemigo, origen: 'migracion', variante: 0 }])
    expect(azar.mundo.pedidos()).toEqual([])

    // Con un guardian vivo en la misma casilla gana la migracion, y el guardian sigue ahi.
    const conGuardian = conCasilla(p, 10, 10, { agotada: false, especial: 'guardian' })
    const r2 = correr(conGuardian, BUSCAR, azares([1, 0]))
    expect(r2.partida.fase).toMatchObject({ tipo: 'combate', enemigo, origen: 'migracion' })
    expect(casillaActual(r2.partida)).toEqual(casillaActual(conGuardian))

    const vencida = alTerminarCombate(r2.partida, 'migracion', enemigo, 'victoria')
    expect(vencida.mundo.migraciones).toEqual([])
    expect(casillaActual(vencida).agotada).toBe(false)

    // En un turno par la migracion baja `restan`; al llegar a 0 se va. Guion: no aparece otra
    // (0) y el clima sigue en calma (0).
    const ultima = partidaDePrueba({ turno: 2, mundo: { migraciones: [{ ...migracion, restan: 1 }] } })
    const avance = avanzarMundo(ultima, azares([0, 0]))
    expect(avance.partida.mundo.migraciones).toEqual([])
    expect(avance.sucesos).toContainEqual({ tipo: 'migracion_se_fue', enemigo })
  })

  // main.py:213-217: el clima vivia en variables locales de main.py y no se guardaba.
  test('6. el clima vive en la partida: calma, aviso, activo y calma otra vez, y sobrevive a JSON', () => {
    const p = partidaDePrueba({ turno: 3 })
    const clima = BIOMA.pradera.climas[0]
    const azar = azares([1, 0, 2])
    let r = avanzarMundo(p, azar)
    // Pradera tiene un solo clima, la tormenta electrica, de 1 a 2 turnos (core/world.py:125-137).
    expect(azar.mundo.pedidos()).toEqual([
      { tipo: 'prob', p: 0.08 }, { tipo: 'elegir', opciones: 1 }, { tipo: 'entero', min: 1, max: 2 },
    ])
    expect(r.partida.mundo.clima).toEqual({ estado: 'aviso', clima, duracion: 2 })
    expect(r.sucesos).toEqual([{ tipo: 'clima_aviso', clima }])

    const guardada: Partida = JSON.parse(JSON.stringify(r.partida))
    r = avanzarMundo(guardada, azares([]))
    expect(r.partida.mundo.clima).toEqual({ estado: 'activo', clima, restan: 2 })
    expect(r.sucesos).toEqual([{ tipo: 'clima_inicio', clima }])
    r = avanzarMundo(r.partida, azares([]))
    expect(r.partida.mundo.clima).toEqual({ estado: 'activo', clima, restan: 1 })
    expect(r.sucesos).toEqual([{ tipo: 'clima_dano', clima, vida: 15, energia: 15 }])
    r = avanzarMundo(r.partida, azares([]))
    expect(r.partida.mundo.clima).toEqual({ estado: 'calma' })
    expect(r.sucesos).toEqual([{ tipo: 'clima_fin', clima }])
  })

  // main.py:765 y :769, core/player.py:243-245: el clima restaba vida sin revisar y la muerte se
  // le achacaba despues a las enfermedades.
  test('7. el dano del clima pasa por danar: si mata, la causa de la muerte es el clima', () => {
    const clima = BIOMA.pradera.climas[0]
    const p = partidaDePrueba({ turno: 3, jugador: { vida: 10 }, mundo: { clima: { estado: 'activo', clima, restan: 3 } } })
    const r = avanzarMundo(p, azares([]))
    expect(r.partida.jugador.vida).toBe(0)
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'clima', clima } })
  })

  // main.py:293 y :265: minar pedia tener ANOTADO el Pico de Hueso y rellenar pedia tener anotado
  // el Odre, no tenerlos.
  test('8. minar pide TENER el pico y rellenar el odre pide TENER el odre; tener anotada la receta no basta', () => {
    const pico = CASILLA_ESPECIAL.mineral.requiere
    const anotadas = { jugador: { recetasAnotadas: ['pico_hueso' as const, 'odre' as const] } }
    const mineral = (p: Partida) => conCasilla(p, 10, 10, { especial: 'mineral' })

    const sinPico = correr(mineral(partidaDePrueba(anotadas)), BUSCAR)
    expect(cuantos(sinPico.partida, 'piedra')).toBe(0)
    expect(sinPico.sucesos).toContainEqual({ tipo: 'mineral_sin_herramienta', herramienta: pico })
    const conPico = correr(darItems(mineral(partidaDePrueba()), pico, 1), BUSCAR)
    expect(cuantos(conPico.partida, 'piedra')).toBe(5)

    // Pradera en llanura: la tirada 80 es agua. 30 de sed y sin disenteria.
    const sinOdre = correr(partidaDePrueba(anotadas), BUSCAR, azares([80, 30, 0]))
    expect(cuantos(sinOdre.partida, 'agua_turbia')).toBe(0)
    const conOdres = partidaDePrueba({ jugador: { inventario: { odre: 2, agua_turbia: 1 } } })
    const r = correr(conOdres, BUSCAR, azares([80, 30, 0]))
    expect(cuantos(r.partida, 'agua_turbia')).toBe(6)
    expect(r.sucesos).toContainEqual({ tipo: 'odre_relleno', cantidad: 5 })
  })

  // main.py:552-556: llegar a un lugar costaba turno, borraba el campamento y no daba nada. Se
  // arregla lo del campamento; el turno se sigue gastando y los lugares siguen sin dar nada.
  test('9. viajar a un lugar no borra el campamento: solo pone la etiqueta del lugar', () => {
    const p = partidaDePrueba({
      fase: { tipo: 'decision', lugar: 'lago_sereno' },
      mundo: { campamento: { x: 10, y: 10, nivel: 2 } },
    })
    const r = correr(p, { tipo: 'viajar' })
    expect(r.partida.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 2 })
    expect(r.partida.mundo.casillas).toBe(p.mundo.casillas)
    expect(r.partida.mundo.lugar).toBe('lago_sereno')
    expect(r.partida.fase).toEqual({ tipo: 'mapa' })
    expect(r.sucesos).toEqual([{ tipo: 'viajo_lugar', lugar: 'lago_sereno', variante: 0 }])
  })

  // main.py:248: el Guardian de Zona estaba escrito a mano en main.py, fuera de la tabla.
  test('10. buscar en la casilla del guardian abre combate con el Guardian del catalogo; solo se agota al vencerlo', () => {
    const p = conCasilla(partidaDePrueba(), 10, 10, { especial: 'guardian' })
    const azar = azares([1, 0])
    const r = correr(p, BUSCAR, azar)
    const vida = ENEMIGO[ENEMIGO_GUARDIAN].vida
    expect(r.partida.fase).toEqual({
      tipo: 'combate', enemigo: ENEMIGO_GUARDIAN, vida, vidaMax: vida, flechasDisparadas: 0, origen: 'guardian',
    })
    expect(r.sucesos).toEqual([{ tipo: 'combate_inicio', enemigo: ENEMIGO_GUARDIAN, origen: 'guardian', variante: 0 }])
    expect(azar.mundo.pedidos()).toEqual([])
    expect(casillaActual(r.partida).agotada).toBe(false)

    expect(casillaActual(alTerminarCombate(r.partida, 'guardian', ENEMIGO_GUARDIAN, 'huida')).agotada).toBe(false)
    expect(casillaActual(alTerminarCombate(r.partida, 'guardian', ENEMIGO_GUARDIAN, 'victoria')).agotada).toBe(true)
  })
})

