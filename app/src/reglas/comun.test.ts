import { describe, expect, test } from 'vitest'
import { COSTO_BUSCAR, ENEMIGO, HUERTO, LISTA_ENEMIGOS, MUTACION, RESULTADO_BUSCAR } from './catalogo'
import {
  abrirCombate, anotarHito, cambiarEstadistica, cambiarLugar, casillaEn, contraer, cuantos, danar,
  darItems, dentro, destinoDe, indice, momentoDelDia, nivelCampamentoAqui, otorgarCampamento,
  quitarItems,
} from './comun'
import { conCasilla } from './pruebas/fabrica'
import { partidaDePrueba } from './pruebas/fabrica'

// Los ids de items se toman del catalogo: fuera de el no se escriben a mano.
const UN_ITEM = RESULTADO_BUSCAR.comida.item
const OTRO_ITEM = HUERTO.item

describe('danar: un solo sitio quita vida', () => {
  test('resta vida y no cambia la fase si queda vivo', () => {
    const p = danar(partidaDePrueba(), 30, { tipo: 'hambre' })
    expect(p.jugador.vida).toBe(70)
    expect(p.fase).toEqual({ tipo: 'mapa' })
  })

  test('al llegar a 0 pone la fase muerto con ESA causa', () => {
    const p = danar(partidaDePrueba({ jugador: { vida: 10 } }), 15, { tipo: 'clima', clima: 'niebla_densa' })
    expect(p.jugador.vida).toBe(0)
    expect(p.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'clima', clima: 'niebla_densa' } })
  })

  // Defecto del prototipo: el clima restaba vida sin revisar y la muerte se le achacaba despues
  // a las enfermedades (main.py:765, core/player.py:243-245).
  test('gana el primer golpe que deja la vida en 0: el segundo ya no cambia la causa', () => {
    const uno = danar(partidaDePrueba({ jugador: { vida: 5 } }), 15, { tipo: 'clima', clima: 'niebla_densa' })
    const dos = danar(uno, 15, { tipo: 'enfermedad', enfermedad: 'envenenamiento' })
    expect(dos).toBe(uno)
    expect(dos.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'clima', clima: 'niebla_densa' } })
  })

  test('no modifica la partida que recibe', () => {
    const antes = partidaDePrueba()
    danar(antes, 30, { tipo: 'sed' })
    expect(antes.jugador.vida).toBe(100)
  })
})

describe('contraer: un solo sitio agrega una enfermedad', () => {
  test('agrega la enfermedad', () => {
    expect(contraer(partidaDePrueba(), 'infeccion').jugador.enfermedades).toEqual(['infeccion'])
  })

  test('no la duplica, y devuelve la misma partida para que se note que no hubo contagio', () => {
    const p = contraer(partidaDePrueba(), 'infeccion')
    expect(contraer(p, 'infeccion')).toBe(p)
  })

  test('respeta la inmunidad de una mutacion', () => {
    const inmune = Object.values(MUTACION).find((m) => m.inmunidad)!
    const p = partidaDePrueba({ jugador: { mutaciones: [inmune.id] } })
    expect(contraer(p, inmune.inmunidad!)).toBe(p)
    expect(contraer(p, 'hipotermia').jugador.enfermedades).toEqual(['hipotermia'])
  })
})

// Defecto del prototipo: la enfermedad al recibir un golpe dependia de una subcadena del nombre
// del enemigo (core/player.py:292-297). Ahora es el dato `contagia`.
describe('contagio por dato, no por nombre', () => {
  test('los enemigos que el prototipo cazaba por subcadena llevan `contagia`', () => {
    const veneno = LISTA_ENEMIGOS.filter((e) => e.contagia?.enfermedad === 'envenenamiento').map((e) => e.id)
    const infeccion = LISTA_ENEMIGOS.filter((e) => e.contagia?.enfermedad === 'infeccion').map((e) => e.id)
    expect(veneno.sort()).toEqual([
      'anaconda', 'anaconda_demonio', 'cobra_real', 'escorpion_gigante', 'escorpion_rey',
      'mamba_negra', 'rana_dardo', 'serpiente_cascabel', 'vibora',
    ])
    expect(infeccion.sort()).toEqual(['hiena_moteada', 'jabali', 'jabali_salvaje', 'perro_salvaje', 'zorro_artico'])
  })
})

describe('inventario', () => {
  test('darItems suma', () => {
    const p = darItems(darItems(partidaDePrueba(), UN_ITEM, 2), UN_ITEM, 3)
    expect(cuantos(p, UN_ITEM)).toBe(5)
  })

  test('quitarItems resta, y al llegar a 0 borra la clave', () => {
    const p = quitarItems(darItems(partidaDePrueba(), UN_ITEM, 2), UN_ITEM, 2)
    expect(UN_ITEM in p.jugador.inventario).toBe(false)
  })

  test('quitarItems truena si no alcanza: es un defecto, no una jugada', () => {
    expect(() => quitarItems(partidaDePrueba(), OTRO_ITEM, 1)).toThrow()
  })
})

describe('estadisticas', () => {
  test('sube sin pasar del tope y baja sin pasar de 0', () => {
    const p = partidaDePrueba({ jugador: { hambre: 90, energia: 5 } })
    expect(cambiarEstadistica(p, 'hambre', 50, 100).jugador.hambre).toBe(100)
    expect(cambiarEstadistica(p, 'energia', -30, 100).jugador.energia).toBe(0)
  })

  // El tope puede bajar con el jugador por encima (hambre 118 de cuando seguia el Zorro, y despues
  // se domestico a otro): subir NUNCA baja, y bajar no recorta al tope de paso.
  test('por encima del tope, subir deja el valor como esta y bajar resta desde el valor real', () => {
    const p = partidaDePrueba({ jugador: { hambre: 118, energia: 118 } })
    expect(cambiarEstadistica(p, 'hambre', 15, 100)).toBe(p)
    expect(cambiarEstadistica(p, 'energia', -5, 100).jugador.energia).toBe(113)
  })

  test('la vida no se baja por aqui', () => {
    expect(() => cambiarEstadistica(partidaDePrueba(), 'vida', -1, 100)).toThrow()
  })
})

describe('campamento: un solo campo, en una casilla', () => {
  test('otorgarCampamento lo pone en la casilla del jugador y anota el hito', () => {
    const p = otorgarCampamento(partidaDePrueba(), 1)
    expect(p.mundo.campamento).toEqual({ x: 10, y: 10, nivel: 1 })
    expect(p.jugador.hitos).toEqual(['tuvo_campamento'])
    expect(nivelCampamentoAqui(p)).toBe(1)
  })

  test('fuera de su casilla el campamento vale 0', () => {
    const p = otorgarCampamento(partidaDePrueba(), 3)
    const lejos = { ...p, mundo: { ...p.mundo, posicion: { x: 11, y: 10 } } }
    expect(nivelCampamentoAqui(lejos)).toBe(0)
  })

  test('otorgar un nivel menor no baja el que ya habia', () => {
    const p = otorgarCampamento(otorgarCampamento(partidaDePrueba(), 3), 1)
    expect(p.mundo.campamento?.nivel).toBe(3)
  })

  test('anotarHito no lo repite', () => {
    const p = anotarHito(anotarHito(partidaDePrueba(), 'medito'), 'medito')
    expect(p.jugador.hitos).toEqual(['medito'])
  })
})

describe('direcciones: las dos piezas entienden lo mismo por norte', () => {
  // La fabrica pone al jugador en (10, 10). La fila y = 0 es el norte.
  test('cada direccion lleva a su casilla', () => {
    const p = partidaDePrueba()
    expect(destinoDe(p, 'norte')).toEqual({ x: 10, y: 9 })
    expect(destinoDe(p, 'sur')).toEqual({ x: 10, y: 11 })
    expect(destinoDe(p, 'este')).toEqual({ x: 11, y: 10 })
    expect(destinoDe(p, 'oeste')).toEqual({ x: 9, y: 10 })
  })

  test('en el borde del mapa no hay destino', () => {
    const esquina = partidaDePrueba({ mundo: { posicion: { x: 0, y: 0 } } })
    expect(destinoDe(esquina, 'norte')).toBeNull()
    expect(destinoDe(esquina, 'oeste')).toBeNull()
    expect(destinoDe(esquina, 'sur')).toEqual({ x: 0, y: 1 })
    const otra = partidaDePrueba({ mundo: { posicion: { x: 19, y: 19 } } })
    expect(destinoDe(otra, 'sur')).toBeNull()
    expect(destinoDe(otra, 'este')).toBeNull()
  })

  test('el destino es la casilla que se lee con casillaEn: al norte hay agua, al sur no', () => {
    const p = conCasilla(partidaDePrueba(), 10, 9, { terreno: 'agua' })
    const norte = destinoDe(p, 'norte')!
    const sur = destinoDe(p, 'sur')!
    expect(casillaEn(p, norte.x, norte.y).terreno).toBe('agua')
    expect(casillaEn(p, sur.x, sur.y).terreno).toBe('llanura')
  })

  test('indice truena fuera del mapa en vez de dar una casilla de otra fila', () => {
    const p = partidaDePrueba()
    expect(dentro(p, -1, 5)).toBe(false)
    expect(dentro(p, 20, 5)).toBe(false)
    expect(dentro(p, 19, 19)).toBe(true)
    expect(() => indice(p, -1, 5)).toThrow()
    expect(indice(p, 3, 2)).toBe(43)
  })

  test('cambiarLugar pone la etiqueta y la quita sin dejar la clave', () => {
    const con = cambiarLugar(partidaDePrueba(), 'asentamiento_tribal')
    expect(con.mundo.lugar).toBe('asentamiento_tribal')
    expect('lugar' in cambiarLugar(con, undefined).mundo).toBe(false)
  })
})

describe('combate', () => {
  // Defecto del prototipo: el duelo tribal no fijaba su vida maxima (main.py:399).
  test('abrirCombate fija vida y vida maxima desde el catalogo, para cualquier enemigo', () => {
    for (const e of LISTA_ENEMIGOS) {
      const p = abrirCombate(partidaDePrueba(), e.id, 'busqueda')
      expect(p.fase).toEqual({
        tipo: 'combate', enemigo: e.id, vida: ENEMIGO[e.id].vida, vidaMax: ENEMIGO[e.id].vida,
        flechasDisparadas: 0, origen: 'busqueda',
      })
    }
  })
})

describe('el dia', () => {
  test('20 turnos: dia, atardecer y noche (core/player.py:278-282)', () => {
    expect(momentoDelDia(1)).toBe('dia')
    expect(momentoDelDia(10)).toBe('dia')
    expect(momentoDelDia(11)).toBe('atardecer')
    expect(momentoDelDia(13)).toBe('atardecer')
    expect(momentoDelDia(14)).toBe('noche')
    expect(momentoDelDia(19)).toBe('noche')
    // La posicion 0 del ciclo (turnos 20, 40...) es noche, no dia.
    expect(momentoDelDia(20)).toBe('noche')
    expect(momentoDelDia(40)).toBe('noche')
    expect(momentoDelDia(21)).toBe('dia')
  })

  test('la luz que quita el recargo de noche es un dato del catalogo', () => {
    expect(COSTO_BUSCAR.luz).toBeTruthy()
  })
})
