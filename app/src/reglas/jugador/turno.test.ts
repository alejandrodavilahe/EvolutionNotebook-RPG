// Los pasos del turno que son de esta pieza (contrato, seccion 7): iniciarTurno (1 y 2) y
// cerrarTurno (4 y 5).
import { describe, expect, test } from 'vitest'
import { azarGuionizado } from '../azar'
import { AVISOS, BIOMA, BIOMAS, HIPOTERMIA, ITEM, VITALES } from '../catalogo'
import { azares, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type { Partida } from '../tipos'
import { cerrarTurno, iniciarTurno } from '.'

const enBioma = (bioma: Partida['mundo']['bioma'], cambios: Parcial<Partida> = {}) =>
  partidaDePrueba({ ...cambios, mundo: { ...(cambios.mundo ?? {}), bioma } })
const FRIOS = BIOMAS.filter((b) => BIOMA[b].frio)

describe('T1.14 la antorcha y la cordura bajan sin la Lanza de Obsidiana', () => {
  test('la antorcha gasta un uso por turno, sin nada equipado', () => {
    const r = iniciarTurno(partidaDePrueba({ jugador: { inventario: { antorcha: 1 } } }), azares([]))
    expect(r.partida.jugador.usos.antorcha).toBe(ITEM.antorcha.usos! - 1)
  })

  test('en la Era 2 la cordura baja 1 por turno, sin nada equipado; en la Era 1 no', () => {
    expect(iniciarTurno(partidaDePrueba({ era: 2, jugador: { cordura: 50 } }), azares([])).partida.jugador.cordura).toBe(49)
    expect(iniciarTurno(partidaDePrueba({ era: 1, jugador: { cordura: 50 } }), azares([])).partida.jugador.cordura).toBe(50)
  })

  test('con la Lanza tambien bajan, y su peso se cobra aparte', () => {
    const p = partidaDePrueba({
      era: 2,
      jugador: { cordura: 50, inventario: { antorcha: 1, lanza_obsidiana: 1 }, equipo: { arma: 'lanza_obsidiana' } },
    })
    const r = iniciarTurno(p, azares([]))
    expect(r.partida.jugador.usos.antorcha).toBe(ITEM.antorcha.usos! - 1)
    expect(r.partida.jugador.cordura).toBe(49)
    expect(r.partida.jugador.energia).toBe(95)
  })

  test('la antorcha que se queda sin usos se gasta y emite item_roto', () => {
    const r = iniciarTurno(partidaDePrueba({ jugador: { inventario: { antorcha: 1 }, usos: { antorcha: 1 } } }), azares([]))
    expect(r.partida.jugador.inventario).toEqual({})
    expect(r.partida.jugador.usos).toEqual({})
    expect(r.sucesos).toEqual([{ tipo: 'item_roto', item: 'antorcha' }])
  })
})

describe('iniciarTurno: peso del equipo, contador y bendiciones', () => {
  test('sube el turno', () => {
    expect(iniciarTurno(partidaDePrueba({ turno: 7 }), azares([])).partida.turno).toBe(8)
  })

  test('el peso del equipo se suma por pieza y, si no alcanza, la energia queda en 0', () => {
    const equipado = { inventario: { peto_escamoso: 1, lanza_obsidiana: 1 }, equipo: { cuerpo: 'peto_escamoso', arma: 'lanza_obsidiana' } } as const
    expect(iniciarTurno(partidaDePrueba({ jugador: { ...equipado, energia: 100 } }), azares([])).partida.jugador.energia).toBe(85)
    expect(iniciarTurno(partidaDePrueba({ jugador: { ...equipado, energia: 10 } }), azares([])).partida.jugador.energia).toBe(0)
  })

  test('el reloj de cada bendicion baja 1; la que llega a 0 se va con bendicion_termino', () => {
    const p = partidaDePrueba({ jugador: { bendiciones: [{ id: 'lobo', restan: 1 }, { id: 'bufalo', restan: 5 }] } })
    const r = iniciarTurno(p, azares([]))
    expect(r.partida.jugador.bendiciones).toEqual([{ id: 'bufalo', restan: 4 }])
    expect(r.sucesos).toEqual([{ tipo: 'bendicion_termino', bendicion: 'lobo' }])
  })

  test('no toca la partida que recibe y no usa el azar: ni mundo ni texto', () => {
    const p = partidaDePrueba({ era: 2, jugador: { inventario: { antorcha: 1 }, bendiciones: [{ id: 'lobo', restan: 2 }, { id: 'bufalo', restan: 1 }] } })
    const antes = JSON.stringify(p)
    // Guiones con sobra: si se pidiera algo, la prueba cae por lo pedido y no porque se acabe el guion.
    const azar = { mundo: azarGuionizado([0, 0, 0]), texto: azarGuionizado([0.5, 0.5, 0.5]) }
    const r = iniciarTurno(p, azar)
    expect(r.sucesos).toEqual([{ tipo: 'bendicion_termino', bendicion: 'bufalo' }])
    expect(azar.mundo.pedidos()).toEqual([])
    expect(azar.texto.pedidos()).toEqual([])
    expect(JSON.stringify(p)).toBe(antes)
  })
})

describe('T1.16 la hipotermia: biomas frios por dato y abrigo por dato', () => {
  test('en todo bioma frio, Picos Alpinos incluido, sin abrigo se tira con 0.15', () => {
    expect(FRIOS).toContain('picos_alpinos')
    for (const bioma of FRIOS) {
      const azar = azares([1])
      const r = cerrarTurno(enBioma(bioma), azar)
      expect(azar.mundo.pedidos(), bioma).toEqual([{ tipo: 'prob', p: HIPOTERMIA.prob }])
      expect(r.partida.jugador.enfermedades, bioma).toEqual(['hipotermia'])
      expect(r.sucesos, bioma).toEqual([{ tipo: 'contrajo', enfermedad: 'hipotermia' }])
    }
  })

  test('en un bioma que no es frio no se tira', () => {
    for (const bioma of BIOMAS.filter((b) => !BIOMA[b].frio)) {
      // Un valor de sobra: una tirada indebida tiene que llegar a la afirmacion, no tronar el guion.
      const azar = azares([0])
      cerrarTurno(enBioma(bioma), azar)
      expect(azar.mundo.pedidos(), bioma).toEqual([])
    }
  })

  test('casco y botas (defensa 8) ya no abrigan; un abrigo si', () => {
    const cascoYBotas = azares([0])
    cerrarTurno(enBioma('tundra', {
      jugador: { inventario: { casco_hueso: 1, botas_piel: 1 }, equipo: { cabeza: 'casco_hueso', pies: 'botas_piel' } },
    }), cascoYBotas)
    expect(cascoYBotas.mundo.pedidos()).toHaveLength(1)
    const abrigo = azares([0])
    cerrarTurno(enBioma('tundra', { jugador: { inventario: { abrigo_basico: 1 }, equipo: { cuerpo: 'abrigo_basico' } } }), abrigo)
    expect(abrigo.mundo.pedidos()).toEqual([])
  })

  test('con abrigo equipado, la hipotermia que se tenga se cura antes del dano: ese turno no dana', () => {
    const p = enBioma('tundra', {
      jugador: { enfermedades: ['hipotermia'], inventario: { abrigo_invierno: 1 }, equipo: { cuerpo: 'abrigo_invierno' } },
    })
    const r = cerrarTurno(p, azares([]))
    expect(r.partida.jugador.enfermedades).toEqual([])
    expect(r.partida.jugador.vida).toBe(100)
    expect(r.sucesos).toEqual([{ tipo: 'curo', enfermedad: 'hipotermia' }])
  })

  test('si ya se tiene, no se vuelve a tirar', () => {
    const azar = azares([0])
    cerrarTurno(enBioma('tundra', { jugador: { enfermedades: ['hipotermia'] } }), azar)
    expect(azar.mundo.pedidos()).toEqual([])
  })
})

describe('cerrarTurno: enfermedades y signos vitales', () => {
  test('las enfermedades danan en el orden del catalogo, cada una con su suceso', () => {
    const p = partidaDePrueba({ jugador: { enfermedades: ['disenteria', 'infeccion', 'envenenamiento'] } })
    const r = cerrarTurno(p, azares([]))
    expect(r.sucesos).toEqual([
      { tipo: 'dano_enfermedad', enfermedad: 'envenenamiento', vida: 15 },
      { tipo: 'dano_enfermedad', enfermedad: 'infeccion', vida: 5 },
      { tipo: 'dano_enfermedad', enfermedad: 'disenteria', vida: 0 },
    ])
    expect(r.partida.jugador.vida).toBe(80)
    expect(r.partida.jugador.energia).toBe(90)
    expect(r.partida.jugador.sed).toBe(80)
    expect(r.partida.jugador.hambre).toBe(90)
  })

  test('la enfermedad que mata pone la causa, y lo que sigue en el turno ya no corre', () => {
    const p = partidaDePrueba({ jugador: { vida: 10, hambre: 0, sed: 0, enfermedades: ['envenenamiento', 'infeccion'] } })
    const r = cerrarTurno(p, azares([]))
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'enfermedad', enfermedad: 'envenenamiento' } })
    expect(r.sucesos).toEqual([{ tipo: 'dano_enfermedad', enfermedad: 'envenenamiento', vida: 15 }])
  })

  test('hambre en 0 quita 10 y sed en 0 quita 15: dos golpes separados', () => {
    const r = cerrarTurno(partidaDePrueba({ jugador: { hambre: 0, sed: 0 } }), azares([]))
    expect(r.partida.jugador.vida).toBe(100 - VITALES.vidaPorHambre - VITALES.vidaPorSed)
    expect(r.sucesos).toEqual([
      { tipo: 'hambre_dano', vida: VITALES.vidaPorHambre },
      { tipo: 'sed_dano', vida: VITALES.vidaPorSed },
    ])
  })

  test('si el hambre mata, la causa es el hambre y la sed ya no golpea', () => {
    const r = cerrarTurno(partidaDePrueba({ jugador: { vida: 10, hambre: 0, sed: 0 } }), azares([]))
    expect(r.partida.fase).toEqual({ tipo: 'muerto', causa: { tipo: 'hambre' } })
    expect(r.sucesos).toEqual([{ tipo: 'hambre_dano', vida: VITALES.vidaPorHambre }])
  })

  test('cerrarTurno no toca la partida que recibe', () => {
    const p = enBioma(FRIOS[0], {
      turno: AVISOS.notaCada,
      jugador: { hambre: 0, sed: 0, vida: 100, enfermedades: ['infeccion'], seguidor: { id: 'bufalo', reloj: 9 } },
    })
    const antes = JSON.stringify(p)
    const r = cerrarTurno(p, azares([1], [0.1, 0.2, 0.3]))
    expect(r.sucesos.map((s) => s.tipo)).toEqual(['seguidor_produjo', 'dano_enfermedad', 'contrajo', 'hambre_dano', 'sed_dano', 'nota_cronica', 'hambre_baja', 'sed_baja'])
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('un turno sin nada que pase devuelve la misma partida', () => {
    const p = partidaDePrueba()
    const r = cerrarTurno(p, azares([]))
    expect(r.partida).toBe(p)
    expect(r.sucesos).toEqual([])
  })
})

describe('cerrarTurno: el seguidor produce', () => {
  test('el bufalo da Carne Asada cada 10 turnos', () => {
    const toca = cerrarTurno(partidaDePrueba({ jugador: { seguidor: { id: 'bufalo', reloj: 9 } } }), azares([]))
    expect(toca.partida.jugador.inventario).toEqual({ carne_asada: 1 })
    expect(toca.partida.jugador.seguidor).toEqual({ id: 'bufalo', reloj: 0 })
    expect(toca.sucesos).toEqual([{ tipo: 'seguidor_produjo', seguidor: 'bufalo', item: 'carne_asada', cantidad: 1 }])
    const noToca = cerrarTurno(partidaDePrueba({ jugador: { seguidor: { id: 'bufalo', reloj: 3 } } }), azares([]))
    expect(noToca.partida.jugador.seguidor).toEqual({ id: 'bufalo', reloj: 4 })
    expect(noToca.sucesos).toEqual([])
  })

  test('un seguidor que no produce no mueve su reloj', () => {
    const p = partidaDePrueba({ jugador: { seguidor: { id: 'lobo', reloj: 0 } } })
    expect(cerrarTurno(p, azares([])).partida).toBe(p)
  })
})

describe('cerrarTurno: los avisos de la cronica', () => {
  test('cada 5 turnos, hambre o sed por debajo de 20 avisan', () => {
    const p = partidaDePrueba({ turno: AVISOS.cadaTurnos * 3, jugador: { hambre: 19, sed: 19 } })
    expect(cerrarTurno(p, azares([])).sucesos).toEqual([
      { tipo: 'hambre_baja', variante: 0 },
      { tipo: 'sed_baja', variante: 0 },
    ])
    const enUmbral = partidaDePrueba({ turno: AVISOS.cadaTurnos, jugador: { hambre: AVISOS.umbral, sed: 50 } })
    expect(cerrarTurno(enUmbral, azares([])).sucesos).toEqual([])
    const fueraDeTurno = partidaDePrueba({ turno: AVISOS.cadaTurnos + 1, jugador: { hambre: 1 } })
    expect(cerrarTurno(fueraDeTurno, azares([])).sucesos).toEqual([])
  })

  test('cada 20 turnos, una nota en la cronica', () => {
    expect(cerrarTurno(partidaDePrueba({ turno: AVISOS.notaCada * 2 }), azares([])).sucesos)
      .toEqual([{ tipo: 'nota_cronica', variante: 0 }])
  })

  test('los avisos llevan variante de la corriente texto', () => {
    const p = partidaDePrueba({ turno: AVISOS.notaCada, jugador: { hambre: 1 } })
    const r = cerrarTurno(p, azares([], [7, 9]))
    expect(r.sucesos).toEqual([{ tipo: 'nota_cronica', variante: 7 }, { tipo: 'hambre_baja', variante: 9 }])
  })

  test('muerto no avisa', () => {
    const p = partidaDePrueba({ turno: AVISOS.notaCada, jugador: { vida: 5, hambre: 0, sed: 50 } })
    const r = cerrarTurno(p, azares([]))
    expect(r.sucesos).toEqual([{ tipo: 'hambre_dano', vida: VITALES.vidaPorHambre }])
  })
})
