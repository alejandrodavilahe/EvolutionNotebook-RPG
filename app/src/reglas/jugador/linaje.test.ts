// Las funciones del linaje (contrato, seccion 8): cerrarPartida y comprarMutacion.
import { describe, expect, test } from 'vitest'
import { MUTACION, MUTACIONES } from '../catalogo'
import { partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type { Linaje, Partida } from '../tipos'
import { cerrarPartida, comprarMutacion } from '.'

const linaje = (cambios: Partial<Linaje> = {}): Linaje =>
  ({ version: 1, generacion: 1, puntos: 0, mutaciones: [], arte: [], ...cambios })

const muerta = (cambios: Parcial<Partida> = {}): Partida =>
  partidaDePrueba({ id: 'partida-1', fase: { tipo: 'muerto', causa: { tipo: 'hambre' } }, ...cambios })

describe('T1.19 la generacion sube', () => {
  test('cerrar una partida sube la generacion en uno', () => {
    expect(cerrarPartida(muerta(), linaje({ generacion: 1 })).generacion).toBe(2)
    expect(cerrarPartida(muerta(), linaje({ generacion: 4 })).generacion).toBe(5)
  })
})

describe('T1.20 una sola tabla para mutaciones y puntos', () => {
  test('cada mutacion cobra lo que dice la tabla: 150, 300, 450, 250 y 600', () => {
    const cobrado = { metabolismo: 150, piel_gruesa: 300, brazos_gorila: 450, ojos_buho: 250, anticuerpos: 600 }
    for (const m of MUTACIONES) {
      expect(MUTACION[m].costo, m).toBe(cobrado[m])
      const r = comprarMutacion(linaje({ puntos: cobrado[m] }), m)
      expect(r, m).toEqual(linaje({ puntos: 0, mutaciones: [m] }))
      expect(comprarMutacion(linaje({ puntos: cobrado[m] - 1 }), m), m).toBe('puntos_insuficientes')
    }
  })

  test('una mutacion que ya se tiene no se vuelve a comprar', () => {
    expect(comprarMutacion(linaje({ puntos: 5000, mutaciones: ['ojos_buho'] }), 'ojos_buho')).toBe('mutacion_ya_adquirida')
  })

  test('ya adquirida y sin puntos: primero mutacion_ya_adquirida', () => {
    expect(comprarMutacion(linaje({ puntos: 0, mutaciones: ['ojos_buho'] }), 'ojos_buho')).toBe('mutacion_ya_adquirida')
  })

  test('comprar no toca el linaje que recibe', () => {
    const l = linaje({ puntos: 1000, mutaciones: ['metabolismo'] })
    const antes = JSON.stringify(l)
    comprarMutacion(l, 'anticuerpos')
    expect(JSON.stringify(l)).toBe(antes)
  })

  test('los puntos: 3 por turno, 25 por concepto (no 10, como decia el HUD), 50 por trofeo y 200 por era', () => {
    const p = muerta({ turno: 10, era: 1, jugador: { conceptos: ['recoleccion_basica', 'manejo_fuego'], trofeos: ['lobo'] } })
    expect(cerrarPartida(p, linaje({ puntos: 7 })).puntos).toBe(7 + 30 + 50 + 50 + 200)
    const era2 = muerta({ turno: 1, era: 2, jugador: { conceptos: [], trofeos: [] } })
    expect(cerrarPartida(era2, linaje()).puntos).toBe(3 + 400)
  })
})

describe('T1.21 los puntos no se cobran otra vez recargando la partida', () => {
  test('cerrar dos veces la misma partida devuelve el linaje igual', () => {
    const p = muerta({ turno: 10 })
    const una = cerrarPartida(p, linaje())
    expect(una.puntos).toBeGreaterThan(0)
    expect(una.ultimaPartidaAcreditada).toBe('partida-1')
    expect(cerrarPartida(p, una)).toBe(una)
  })

  test('tambien despues de guardar y recargar: la partida y el linaje pasados por JSON', () => {
    const p = muerta({ turno: 10 })
    const una = cerrarPartida(p, linaje())
    expect(una.ultimaPartidaAcreditada).toBe('partida-1')
    const otraVez = cerrarPartida(JSON.parse(JSON.stringify(p)), JSON.parse(JSON.stringify(una)))
    expect(otraVez).toEqual(una)
  })

  test('otra partida si acredita', () => {
    const una = cerrarPartida(muerta({ turno: 10 }), linaje())
    const dos = cerrarPartida(muerta({ id: 'partida-2', turno: 10 }), una)
    expect(dos.puntos).toBe(una.puntos * 2)
    expect(dos.generacion).toBe(3)
    expect(dos.ultimaPartidaAcreditada).toBe('partida-2')
  })
})

describe('cerrarPartida: el arte ancestral sale de los hitos', () => {
  test('fuego por tuvo_campamento o medito, mano por llego_era_2, jefe por fue_jefe', () => {
    const arte = (hitos: Partida['jugador']['hitos']) => cerrarPartida(muerta({ jugador: { hitos } }), linaje()).arte
    expect(arte([])).toEqual([])
    expect(arte(['tuvo_campamento'])).toEqual(['fuego'])
    expect(arte(['medito'])).toEqual(['fuego'])
    expect(arte(['llego_era_2', 'fue_jefe'])).toEqual(['mano', 'jefe'])
    expect(arte(['fabrico_trampa_lazo'])).toEqual([])
  })

  test('el arte que ya tenia el linaje no se repite y se conserva', () => {
    const l = cerrarPartida(muerta({ jugador: { hitos: ['tuvo_campamento'] } }), linaje({ arte: ['fuego', 'jefe'] }))
    expect(l.arte).toEqual(['fuego', 'jefe'])
  })

  test('cerrar no toca el linaje ni la partida que recibe', () => {
    const p = muerta({ turno: 3 })
    const l = linaje()
    const antes = JSON.stringify([p, l])
    cerrarPartida(p, l)
    expect(JSON.stringify([p, l])).toBe(antes)
  })
})
