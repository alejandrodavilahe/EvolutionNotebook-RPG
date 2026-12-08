// Idear y fabricar (contrato, seccion 6) y los conceptos que se ganan por hitos (seccion 8).
// Las pruebas llaman a `validar`, `costoDe`, `cobrar` y al manejador de esta pieza, en el orden del
// despachador, sin pasar por `aplicar`.
import { describe, expect, test } from 'vitest'
import { ITEM, ITEMS, LISTA_CONCEPTOS, LISTA_RECETAS, RECETA } from '../catalogo'
import { azares, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type { Accion, ItemId, Partida, Receta, RecetaId, Resultado } from '../tipos'
import { cobrar, costoDe, manejadores, revisarConceptos, validar } from '.'

const CENTRO = partidaDePrueba().mundo.posicion

// Lo que hace el despachador con una accion de esta pieza, menos el turno: validar, revisar el
// costo, cobrar y llamar al manejador.
function jugar(p: Partida, accion: Accion, azar = azares([])): Resultado {
  expect(validar(p, accion), `validar(${accion.tipo})`).toBeNull()
  const costo = costoDe(p, accion)
  expect(costo.energia, 'energia').toBeLessThanOrEqual(p.jugador.energia)
  for (const { item, cantidad } of costo.items) expect(p.jugador.inventario[item] ?? 0, item).toBeGreaterThanOrEqual(cantidad)
  const manejador = manejadores[accion.tipo]
  expect(manejador, `manejador de ${accion.tipo}`).toBeDefined()
  return manejador!(cobrar(p, costo), accion, azar)
}

const idear = (p: Partida, items: ItemId[]) => jugar(p, { tipo: 'idear', items })
const fabricar = (p: Partida, receta: RecetaId) => jugar(p, { tipo: 'fabricar', receta })

function conItems(inventario: Partial<Record<ItemId, number>>, cambios: Parcial<Partida> = {}): Partida {
  return partidaDePrueba({ ...cambios, jugador: { ...(cambios.jugador ?? {}), inventario } })
}

// Una partida donde la receta se puede fabricar: sus ingredientes principales, la primera de cada
// herramienta, su concepto, su campamento en la casilla del jugador y la receta anotada.
function listaPara(receta: Receta, extra: Partial<Record<ItemId, number>> = {}): Partida {
  const inventario: Partial<Record<ItemId, number>> = { ...extra }
  for (const i of receta.ingredientes) inventario[i.item] = (inventario[i.item] ?? 0) + i.cantidad
  for (const h of receta.herramientas ?? []) inventario[h.cualquiera[0]] = Math.max(inventario[h.cualquiera[0]] ?? 0, 1)
  return partidaDePrueba({
    jugador: {
      inventario,
      conceptos: ['recoleccion_basica', ...(receta.concepto ? [receta.concepto] : [])],
      recetasAnotadas: [receta.id],
    },
    mundo: receta.campamento ? { campamento: { ...CENTRO, nivel: receta.campamento } } : {},
  })
}

const sinConcepto = LISTA_RECETAS.filter((r) => !r.concepto)
const conjuntoDe = (r: Receta) => r.ingredientes.map((i) => i.item)

describe('T1.01 la receta no se reconoce por el par de tipos con la primera que gane', () => {
  test('idear {huesos, fibra} anota TODAS las recetas que casan, no solo la primera', () => {
    const r = idear(conItems({ huesos: 1, fibra: 1 }), ['huesos', 'fibra'])
    const esperadas: RecetaId[] = ['cuchillo_oseo', 'lanza_caza', 'hacha_primitiva', 'pico_hueso', 'trampa_lazo', 'flecha_madera']
    expect(r.partida.jugador.recetasAnotadas).toEqual(esperadas)
    expect(r.sucesos).toEqual([{ tipo: 'ideo', recetas: esperadas }])
  })

  test('las 12 que el prototipo tapaba se revelan cada una con su conjunto, y fabricar da la elegida', () => {
    // Agrupadas por el conjunto de sus ingredientes, las que comparten conjunto con una anterior
    // son las que manual_craft tapaba (core/player.py:512-528).
    const grupos = new Map<string, Receta[]>()
    for (const r of sinConcepto) {
      const clave = [...conjuntoDe(r)].sort().join('+')
      grupos.set(clave, [...(grupos.get(clave) ?? []), r])
    }
    const tapadas = [...grupos.values()].flatMap((g) => g.slice(1))
    expect(tapadas).toHaveLength(12)
    for (const grupo of grupos.values()) {
      if (grupo.length < 2) continue
      const items = conjuntoDe(grupo[0])
      const inventario = Object.fromEntries(items.map((i) => [i, 1]))
      const r = idear(conItems(inventario), items)
      for (const receta of grupo) expect(r.partida.jugador.recetasAnotadas, receta.id).toContain(receta.id)
    }
    for (const receta of tapadas) {
      const r = fabricar(listaPara(receta), receta.id)
      for (const { item, cantidad } of receta.produce) expect(r.partida.jugador.inventario[item], receta.id).toBe(cantidad)
    }
  })
})

describe('T1.02 las recetas de tres ingredientes o con concepto casan', () => {
  test('las de tres ingredientes se revelan con sus tres', () => {
    const tres = LISTA_RECETAS.filter((r) => r.ingredientes.length === 3)
    expect(tres.map((r) => r.id)).toEqual(['lanza_piedra', 'caldo_fortificante', 'guiso_miel'])
    for (const receta of tres) {
      const items = conjuntoDe(receta)
      const r = idear(conItems(Object.fromEntries(items.map((i) => [i, 1]))), items)
      expect(r.partida.jugador.recetasAnotadas, receta.id).toContain(receta.id)
    }
  })

  test('las de concepto se revelan si se conoce el concepto, y no antes', () => {
    const conConcepto = LISTA_RECETAS.filter((r) => r.concepto)
    expect(conConcepto).toHaveLength(6)
    for (const receta of conConcepto) {
      const items = conjuntoDe(receta)
      const inventario = Object.fromEntries(items.map((i) => [i, 1]))
      const sinSaber = idear(conItems(inventario), items)
      expect(sinSaber.partida.jugador.recetasAnotadas, receta.id).not.toContain(receta.id)
      const sabiendo = idear(conItems(inventario, { jugador: { conceptos: ['recoleccion_basica', receta.concepto!] } }), items)
      expect(sabiendo.partida.jugador.recetasAnotadas, receta.id).toContain(receta.id)
    }
  })
})

describe('T1.03 una receta de un solo item que pide mas de dos unidades casa: la Soga', () => {
  test('idear {fibra} revela la Soga, y con 3 de fibra se fabrica', () => {
    const r = idear(conItems({ fibra: 1 }), ['fibra'])
    expect(r.sucesos).toEqual([{ tipo: 'ideo', recetas: ['soga_fibra'] }])
    const f = fabricar(conItems({ fibra: 3 }, { jugador: { recetasAnotadas: ['soga_fibra'] } }), 'soga_fibra')
    expect(f.partida.jugador.inventario).toEqual({ soga_fibra: 1 })
  })
})

describe('T1.04 dos unidades del mismo item: Cataplasma Hematica y Te de Calendula', () => {
  test('el item solo, con una unidad, revela la receta que pide dos', () => {
    expect(idear(conItems({ milenrama: 1 }), ['milenrama']).sucesos).toEqual([{ tipo: 'ideo', recetas: ['cataplasma_hematica'] }])
    expect(idear(conItems({ calendula: 1 }), ['calendula']).sucesos).toEqual([{ tipo: 'ideo', recetas: ['te_calendula'] }])
  })

  test('se fabrica con dos unidades; con una falta material', () => {
    const anotada = { jugador: { recetasAnotadas: ['cataplasma_hematica' as RecetaId] } }
    expect(fabricar(conItems({ milenrama: 2 }, anotada), 'cataplasma_hematica').partida.jugador.inventario)
      .toEqual({ cataplasma_hematica: 1 })
    expect(validar(conItems({ milenrama: 1 }, anotada), { tipo: 'fabricar', receta: 'cataplasma_hematica' })).toBe('faltan_materiales')
  })
})

describe('T1.05 fabricar por nombre existe y no truena con las recetas de concepto', () => {
  test('fabricar tiene manejador y rechaza una receta no anotada', () => {
    expect(manejadores.fabricar).toBeDefined()
    expect(validar(conItems({ huesos: 1, fibra: 1 }), { tipo: 'fabricar', receta: 'cuchillo_oseo' })).toBe('receta_no_anotada')
  })

  test('cada receta de concepto se fabrica: el concepto no es un ingrediente', () => {
    for (const receta of LISTA_RECETAS.filter((r) => r.concepto)) {
      const p = listaPara(receta)
      const r = fabricar(p, receta.id)
      expect(r.sucesos[0], receta.id).toEqual({ tipo: 'fabrico', receta: receta.id, variante: 0 })
      expect(r.partida.jugador.conceptos, receta.id).toEqual(p.jugador.conceptos)
    }
  })
})

describe('T1.06 lo producido se llama como la receta y suma', () => {
  test('cada receta deja en el inventario lo que declara, con su id, sumando a lo que habia', () => {
    for (const receta of LISTA_RECETAS) {
      const previo = Object.fromEntries(receta.produce.map((x) => [x.item, 1]))
      const r = fabricar(listaPara(receta, previo), receta.id)
      for (const { item, cantidad } of receta.produce) {
        expect(r.partida.jugador.inventario[item], `${receta.id} -> ${item}`).toBe(1 + cantidad)
      }
      for (const i of receta.ingredientes) {
        expect(r.partida.jugador.inventario[i.item] ?? 0, `${receta.id} gasta ${i.item}`).toBe(previo[i.item] ?? 0)
      }
    }
  })

  test('con un Odre o un Filtro Ceramico ya hecho, fabricar otro deja dos', () => {
    for (const id of ['odre', 'filtro_ceramico'] as const) {
      const r = fabricar(listaPara(RECETA[id], { [id]: 1 }), id)
      expect(r.partida.jugador.inventario[id], id).toBe(2)
    }
  })
})

describe('T1.07 ofrendas, Huerto, Forja y Trampa de Lazo producen lo suyo', () => {
  test('las ofrendas y el huerto quedan en el inventario, y la ofrenda sirve para el ritual', () => {
    for (const id of ['ofrenda_lobo', 'ofrenda_bufalo', 'huerto_piedra'] as const) {
      const r = fabricar(listaPara(RECETA[id]), id)
      expect(r.partida.jugador.inventario[id], id).toBe(1)
    }
    const r = fabricar(listaPara(RECETA.ofrenda_lobo), 'ofrenda_lobo')
    const enCampamento = { ...r.partida, mundo: { ...r.partida.mundo, campamento: { ...CENTRO, nivel: 1 as const } } }
    expect(validar(enCampamento, { tipo: 'ritual', ofrenda: 'ofrenda_lobo' })).toBeNull()
  })

  test('la Forja pasa a la Era 2, anota llego_era_2 y no deja item', () => {
    const r = fabricar(listaPara(RECETA.forja_piedra), 'forja_piedra')
    expect(r.partida.era).toBe(2)
    expect(r.partida.jugador.hitos).toContain('llego_era_2')
    expect(r.partida.jugador.inventario).toEqual({})
    expect(r.sucesos).toContainEqual({ tipo: 'era', era: 2, variante: 0 })
  })

  test('la variante de fabrico y la de era salen de la corriente texto, en ese orden', () => {
    const forja = jugar(listaPara(RECETA.forja_piedra), { tipo: 'fabricar', receta: 'forja_piedra' }, azares([], [0.21, 0.86]))
    expect(forja.sucesos).toEqual([
      { tipo: 'fabrico', receta: 'forja_piedra', variante: 0.21 },
      { tipo: 'era', era: 2, variante: 0.86 },
    ])
    const cuchillo = jugar(listaPara(RECETA.cuchillo_oseo), { tipo: 'fabricar', receta: 'cuchillo_oseo' }, azares([], [0.37]))
    expect(cuchillo.sucesos).toEqual([{ tipo: 'fabrico', receta: 'cuchillo_oseo', variante: 0.37 }])
  })

  test('en la Era 2 la Forja se rechaza', () => {
    const p = { ...listaPara(RECETA.forja_piedra), era: 2 as const }
    expect(validar(p, { tipo: 'fabricar', receta: 'forja_piedra' })).toBe('era_incorrecta')
  })

  test('la Trampa de Lazo queda como item y anota fabrico_trampa_lazo', () => {
    const r = fabricar(listaPara(RECETA.trampa_lazo), 'trampa_lazo')
    expect(r.partida.jugador.inventario.trampa_lazo).toBe(1)
    expect(r.partida.jugador.hitos).toEqual(['fabrico_trampa_lazo'])
  })
})

describe('T1.08 las medicinas se guardan y se usan despues', () => {
  const medicinas = LISTA_RECETAS.filter((r) => r.produce.some((x) => ITEM[x.item].consumo?.cura || ITEM[x.item].consumo?.vida))

  test('fabricar una medicina no la aplica: la vida y las enfermedades no cambian', () => {
    expect(medicinas.length).toBeGreaterThanOrEqual(7)
    for (const receta of medicinas) {
      const base = listaPara(receta)
      const p = { ...base, jugador: { ...base.jugador, vida: 50, enfermedades: ['envenenamiento', 'infeccion', 'disenteria', 'hipotermia'] as Partida['jugador']['enfermedades'] } }
      const r = fabricar(p, receta.id)
      expect(r.partida.jugador.vida, receta.id).toBe(50)
      expect(r.partida.jugador.enfermedades, receta.id).toEqual(p.jugador.enfermedades)
      expect(r.partida.jugador.inventario[receta.produce[0].item], receta.id).toBe(1)
    }
  })

  test('la medicina guardada se usa despues con consumir', () => {
    const p = conItems({ cataplasma_hematica: 1, antidoto_guaco: 1 }, { jugador: { vida: 50, enfermedades: ['envenenamiento'] } })
    const a = jugar(p, { tipo: 'consumir', item: 'cataplasma_hematica' })
    expect(a.partida.jugador.vida).toBe(90)
    const b = jugar(a.partida, { tipo: 'consumir', item: 'antidoto_guaco' })
    expect(b.partida.jugador.enfermedades).toEqual([])
    expect(b.sucesos).toContainEqual({ tipo: 'curo', enfermedad: 'envenenamiento' })
    expect(b.partida.jugador.inventario).toEqual({})
  })
})

describe('T1.09 sin cuenco, Caldo y Guiso se rechazan antes de gastar nada', () => {
  const conCuenco = LISTA_RECETAS.filter((r) => r.herramientas)

  test('sin la herramienta se rechaza con falta_herramienta', () => {
    expect(conCuenco.map((r) => r.id)).toEqual(expect.arrayContaining(['caldo_fortificante', 'guiso_miel']))
    for (const receta of conCuenco) {
      const p = listaPara(receta)
      const inventario = { ...p.jugador.inventario }
      for (const h of receta.herramientas!) for (const i of h.cualquiera) delete inventario[i]
      expect(validar({ ...p, jugador: { ...p.jugador, inventario } }, { tipo: 'fabricar', receta: receta.id }), receta.id)
        .toBe('falta_herramienta')
    }
  })

  test('con cuenco de barro se fabrica y el cuenco gasta un uso; el de ceramica no se gasta', () => {
    const barro = fabricar(listaPara(RECETA.caldo_fortificante), 'caldo_fortificante')
    expect(barro.partida.jugador.inventario.caldo_fortificante).toBe(1)
    expect(barro.partida.jugador.inventario.cuenco_barro).toBe(1)
    expect(barro.partida.jugador.usos.cuenco_barro).toBe(ITEM.cuenco_barro.usos! - 1)

    const p = listaPara(RECETA.guiso_miel)
    const inventario = { ...p.jugador.inventario, cuenco_ceramica: 1 }
    delete inventario.cuenco_barro
    const ceramica = fabricar({ ...p, jugador: { ...p.jugador, inventario } }, 'guiso_miel')
    expect(ceramica.partida.jugador.inventario.cuenco_ceramica).toBe(1)
    expect(ceramica.partida.jugador.usos).toEqual({})
  })

  test('con los dos cuencos se usa primero el de barro', () => {
    const r = fabricar(listaPara(RECETA.caldo_fortificante, { cuenco_ceramica: 1 }), 'caldo_fortificante')
    expect(r.partida.jugador.usos).toEqual({ cuenco_barro: ITEM.cuenco_barro.usos! - 1 })
  })
})

describe('T1.10 la durabilidad es por item', () => {
  test('fabricar un segundo cuenco no le devuelve los usos al primero', () => {
    const p = listaPara(RECETA.cuenco_barro, { cuenco_barro: 1 })
    const r = fabricar({ ...p, jugador: { ...p.jugador, usos: { cuenco_barro: 3 } } }, 'cuenco_barro')
    expect(r.partida.jugador.inventario.cuenco_barro).toBe(2)
    expect(r.partida.jugador.usos.cuenco_barro).toBe(3)
  })

  test('al acabarse los usos se gasta UNA unidad y la siguiente empieza al maximo', () => {
    const p = listaPara(RECETA.caldo_fortificante, { cuenco_barro: 2 })   // dos cuencos
    const r = fabricar({ ...p, jugador: { ...p.jugador, usos: { cuenco_barro: 1 } } }, 'caldo_fortificante')
    expect(r.partida.jugador.inventario.cuenco_barro).toBe(1)
    expect(r.partida.jugador.usos).toEqual({})
    expect(r.sucesos).toContainEqual({ tipo: 'item_roto', item: 'cuenco_barro' })
  })

  test('al acabarse la ultima unidad, el item sale del inventario y de los usos', () => {
    const p = listaPara(RECETA.caldo_fortificante)
    const r = fabricar({ ...p, jugador: { ...p.jugador, usos: { cuenco_barro: 1 } } }, 'caldo_fortificante')
    expect(r.partida.jugador.inventario.cuenco_barro).toBeUndefined()
    expect(r.partida.jugador.usos).toEqual({})
  })
})

describe('T1.13 cada concepto tiene disparador', () => {
  test('la decision 2 del contrato: cada hito enciende su concepto', () => {
    const esperado = {
      tuvo_campamento: 'manejo_fuego', fabrico_trampa_lazo: 'trampeo', fabrico_cataplasma: 'curacion',
      medito: 'espiritualidad', fue_jefe: 'espiritualidad',
    } as const
    for (const [hito, concepto] of Object.entries(esperado) as [keyof typeof esperado, string][]) {
      const r = revisarConceptos(partidaDePrueba({ jugador: { hitos: [hito] } }))
      expect(r.partida.jugador.conceptos, hito).toEqual(['recoleccion_basica', concepto])
      expect(r.sucesos, hito).toEqual([{ tipo: 'concepto', concepto }])
    }
    // Y el catalogo no tiene otros disparadores que esta prueba no vea.
    const delCatalogo = LISTA_CONCEPTOS.flatMap((c) => (c.hitos ?? []).map((h) => `${h}:${c.id}`)).sort()
    expect(delCatalogo).toEqual(Object.entries(esperado).map(([h, c]) => `${h}:${c}`).sort())
  })

  test('fabricar la Trampa de Lazo y la Cataplasma enciende Trampeo y Curacion', () => {
    for (const [id, concepto] of [['trampa_lazo', 'trampeo'], ['cataplasma_hematica', 'curacion']] as const) {
      const r = revisarConceptos(fabricar(listaPara(RECETA[id]), id).partida)
      expect(r.partida.jugador.conceptos, id).toContain(concepto)
    }
  })

  test('un concepto que ya se tiene no se vuelve a dar', () => {
    const p = partidaDePrueba({ jugador: { hitos: ['medito'], conceptos: ['recoleccion_basica', 'espiritualidad'] } })
    const r = revisarConceptos(p)
    expect(r.partida).toBe(p)
    expect(r.sucesos).toEqual([])
  })

  test('revisarConceptos no toca la partida que recibe', () => {
    const ideado = idear(conItems({ huesos: 1, fibra: 1 }), ['huesos', 'fibra']).partida
    const p = { ...ideado, jugador: { ...ideado.jugador, hitos: ['fabrico_trampa_lazo' as const, 'medito' as const] } }
    const antes = JSON.stringify(p)
    expect(revisarConceptos(p).sucesos).not.toEqual([])
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('al ganar un concepto se revisan los conjuntos ya ideados', () => {
    const ideado = idear(conItems({ huesos: 1, fibra: 1 }), ['huesos', 'fibra']).partida
    expect(ideado.jugador.recetasAnotadas).not.toContain('trampa_fosa')
    const conHito = { ...ideado, jugador: { ...ideado.jugador, hitos: ['fabrico_trampa_lazo' as const] } }
    const r = revisarConceptos(conHito)
    expect(r.partida.jugador.recetasAnotadas).toContain('trampa_fosa')
    expect(r.sucesos).toEqual([
      { tipo: 'concepto', concepto: 'trampeo' },
      { tipo: 'recetas_reveladas', concepto: 'trampeo', recetas: ['trampa_fosa'] },
    ])
  })
})

// Criterio 11.1 del contrato. La mitad de fabricar, receta por receta, es T1.06.
describe('11.1 cada receta se puede fabricar', () => {
  test('idear con el conjunto de sus ingredientes, sabiendo su concepto, revela cada receta', () => {
    for (const receta of LISTA_RECETAS) {
      const p = listaPara(receta)
      const sinAnotar = { ...p, jugador: { ...p.jugador, recetasAnotadas: [] } }
      const r = idear(sinAnotar, conjuntoDe(receta))
      expect(r.partida.jugador.recetasAnotadas, receta.id).toContain(receta.id)
      expect(validar(r.partida, { tipo: 'fabricar', receta: receta.id }), receta.id).toBeNull()
    }
  })
})

describe('idear: las reglas del conjunto', () => {
  test('de 1 a 3 tipos distintos, y de cada uno al menos una unidad', () => {
    const p = conItems({ huesos: 1, fibra: 1, piel: 1, grasa: 1 })
    expect(validar(p, { tipo: 'idear', items: [] })).toBe('conjunto_invalido')
    expect(validar(p, { tipo: 'idear', items: ['huesos', 'fibra', 'piel', 'grasa'] })).toBe('conjunto_invalido')
    expect(validar(p, { tipo: 'idear', items: ['huesos', 'huesos'] })).toBe('conjunto_invalido')
    expect(validar(p, { tipo: 'idear', items: ['huesos', 'miel'] })).toBe('conjunto_invalido')
    expect(validar(p, { tipo: 'idear', items: ['huesos', 'fibra', 'piel'] })).toBeNull()
  })

  test('idear no gasta materiales, y un conjunto sin receta nueva emite ideo_nada', () => {
    const p = conItems({ huesos: 1, piel: 1, grasa: 1 })
    const r = idear(p, ['huesos', 'grasa'])
    expect(r.sucesos).toEqual([{ tipo: 'ideo_nada' }])
    expect(r.partida.jugador.inventario).toEqual(p.jugador.inventario)
    const otraVez = idear(idear(conItems({ fibra: 1 }), ['fibra']).partida, ['fibra'])
    expect(otraVez.sucesos).toEqual([{ tipo: 'ideo_nada' }])
  })

  test('idear no toca la partida que recibe', () => {
    const p = conItems({ huesos: 1, fibra: 1 })
    const antes = JSON.stringify(p)
    expect(manejadores.idear!(p, { tipo: 'idear', items: ['huesos', 'fibra'] }, azares([])).partida.jugador.recetasAnotadas).not.toEqual([])
    expect(JSON.stringify(p)).toBe(antes)
  })

  test('el conjunto queda registrado una sola vez, en el orden de ITEMS', () => {
    const a = idear(conItems({ huesos: 1, fibra: 1 }), ['huesos', 'fibra']).partida
    const b = idear(a, ['fibra', 'huesos']).partida
    expect(ITEMS.indexOf('fibra')).toBeLessThan(ITEMS.indexOf('huesos'))
    expect(b.jugador.conjuntosIdeados).toEqual([['fibra', 'huesos']])
  })

  test('una alternativa revela la receta: {agua turbia, carbon} revela hervir; {agua turbia} revela filtrar', () => {
    expect(idear(conItems({ agua_turbia: 1, carbon: 1 }), ['agua_turbia', 'carbon']).partida.jugador.recetasAnotadas)
      .toEqual(['hervir_agua'])
    expect(idear(conItems({ agua_turbia: 1, fibra: 1 }), ['agua_turbia', 'fibra']).partida.jugador.recetasAnotadas)
      .toEqual(['hervir_agua'])
    // El filtro es herramienta y no cuenta para el conjunto.
    expect(idear(conItems({ agua_turbia: 1 }), ['agua_turbia']).partida.jugador.recetasAnotadas).toEqual(['filtrar_agua'])
  })
})

describe('fabricar: el orden de los rechazos y las alternativas', () => {
  test('receta_no_anotada, era_incorrecta, faltan_materiales, falta_herramienta y al final el campamento', () => {
    const forja = listaPara(RECETA.forja_piedra)
    expect(validar({ ...forja, jugador: { ...forja.jugador, recetasAnotadas: [] }, era: 2 }, { tipo: 'fabricar', receta: 'forja_piedra' }))
      .toBe('receta_no_anotada')
    expect(validar({ ...forja, era: 2, jugador: { ...forja.jugador, inventario: {} } }, { tipo: 'fabricar', receta: 'forja_piedra' }))
      .toBe('era_incorrecta')
    const sinNada = { ...forja, jugador: { ...forja.jugador, inventario: {} }, mundo: { ...forja.mundo, campamento: undefined } }
    expect(validar(sinNada, { tipo: 'fabricar', receta: 'forja_piedra' })).toBe('faltan_materiales')
    const caldo = listaPara(RECETA.caldo_fortificante)
    // Sin ingredientes ni cuenco: primero se dice lo que falta de material.
    expect(validar({ ...caldo, jugador: { ...caldo.jugador, inventario: {} } }, { tipo: 'fabricar', receta: 'caldo_fortificante' }))
      .toBe('faltan_materiales')
  })

  test('el campamento: sin_campamento, fuera_del_campamento, campamento_insuficiente', () => {
    const p = listaPara(RECETA.forja_piedra)
    const accion = { tipo: 'fabricar', receta: 'forja_piedra' } as const
    expect(validar({ ...p, mundo: { ...p.mundo, campamento: undefined } }, accion)).toBe('sin_campamento')
    expect(validar({ ...p, mundo: { ...p.mundo, campamento: { x: 0, y: 0, nivel: 3 } } }, accion)).toBe('fuera_del_campamento')
    expect(validar({ ...p, mundo: { ...p.mundo, campamento: { ...CENTRO, nivel: 2 } } }, accion)).toBe('campamento_insuficiente')
    expect(validar(p, accion)).toBeNull()
  })

  test('con alternativas se gasta el principal si alcanza; si no, la primera que alcance', () => {
    const anotada = { jugador: { recetasAnotadas: ['hervir_agua' as RecetaId] }, mundo: { campamento: { ...CENTRO, nivel: 1 as const } } }
    const conFibra = fabricar(conItems({ agua_turbia: 1, fibra: 1, carbon: 1 }, anotada), 'hervir_agua')
    expect(conFibra.partida.jugador.inventario).toEqual({ carbon: 1, agua_limpia: 1 })
    const soloCarbon = fabricar(conItems({ agua_turbia: 1, carbon: 1 }, anotada), 'hervir_agua')
    expect(soloCarbon.partida.jugador.inventario).toEqual({ agua_limpia: 1 })
  })

  test('filtrar usa primero el purificador permanente, y el ceramico gasta un uso', () => {
    const anotada = { jugador: { recetasAnotadas: ['filtrar_agua' as RecetaId] } }
    const ambos = fabricar(conItems({ agua_turbia: 1, filtro_purificador: 1, filtro_ceramico: 1 }, anotada), 'filtrar_agua')
    expect(ambos.partida.jugador.usos).toEqual({})
    const ceramico = fabricar(conItems({ agua_turbia: 1, filtro_ceramico: 1 }, anotada), 'filtrar_agua')
    expect(ceramico.partida.jugador.usos).toEqual({ filtro_ceramico: ITEM.filtro_ceramico.usos! - 1 })
  })

  test('fabricar no toca la partida que recibe: ingredientes, usos del cuenco, hitos y era', () => {
    for (const id of ['caldo_fortificante', 'trampa_lazo', 'forja_piedra'] as const) {
      const p = listaPara(RECETA[id])
      const antes = JSON.stringify(p)
      expect(manejadores.fabricar!(p, { tipo: 'fabricar', receta: id }, azares([])).sucesos[0], id).toMatchObject({ tipo: 'fabrico' })
      expect(JSON.stringify(p), id).toBe(antes)
    }
  })

  test('fabricar no gasta turno ni toca hambre, sed ni energia', () => {
    const p = listaPara(RECETA.cuchillo_oseo)
    expect(costoDe(p, { tipo: 'fabricar', receta: 'cuchillo_oseo' })).toEqual({ hambre: 0, sed: 0, energia: 0, items: [] })
    const r = fabricar(p, 'cuchillo_oseo')
    expect(r.partida.turno).toBe(p.turno)
    expect(r.partida.jugador.energia).toBe(p.jugador.energia)
  })
})
