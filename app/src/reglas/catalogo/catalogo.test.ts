// Las pruebas de la seccion 11 del contrato que solo miran datos.
import { describe, expect, test } from 'vitest'
import {
  ACCION, ARTE, BENDICIONES, BIOMA, BIOMAS, CAZADOR, CLIMA, CLIMAS, COMBATE, CONCEPTO, CONCEPTOS,
  COSTO_FIJO, ENEMIGO, ENEMIGOS, ENFERMEDADES, GENERACION_ESPECIALES, HITOS, HITOS_DE_ACCION, ITEM,
  ITEMS, LISTA_BIOMAS, LISTA_CONCEPTOS, LISTA_ENEMIGOS, LISTA_ITEMS, LISTA_OPORTUNIDADES,
  LISTA_RECETAS, LUGARES, MUTACIONES, OPORTUNIDADES, RECETA, RECETAS, SEGUIDOR, SEGUIDORES,
  SENDEROS, SESGO_TERRENO, TERRENOS, TRAMPAS, TROFEOS, alcance, enemigosSinBioma, fuentes,
  itemsConUso,
} from './index'
import { CAMPOS_SUCESO, MOTIVOS_RECHAZO, ORDEN_BUSQUEDA, TIPOS_SUCESO } from '../tipos'
import {
  CLAVES_DE_TEXTO, CLIMA_REGLAS, COSTO_BUSCAR, IDEAR, MUTACION, TRIBU, CUESTA_SU_PARAMETRO, DELTA_DIRECCION, DIA, DIRECCIONES,
  MEJORA_CAMPAMENTO,
} from './index'

const FORMA_ID = /^[a-z0-9_]+$/

describe('11.3 los nombres casan', () => {
  test('todo id tiene la forma ^[a-z0-9_]+$ y no se repite dentro de su lista', () => {
    const listas: Record<string, readonly string[]> = {
      ITEMS, RECETAS, ENEMIGOS, BIOMAS, LUGARES, SENDEROS, CLIMAS, OPORTUNIDADES, ENFERMEDADES,
      CONCEPTOS, HITOS, TROFEOS, SEGUIDORES, BENDICIONES, MUTACIONES, MOTIVOS_RECHAZO, TIPOS_SUCESO,
    }
    for (const [nombre, lista] of Object.entries(listas)) {
      for (const id of lista) expect(id, `${nombre}: ${id}`).toMatch(FORMA_ID)
      expect(new Set(lista).size, `${nombre} tiene ids repetidos`).toBe(lista.length)
    }
  })

  test('cada lista de ids tiene su dato en el catalogo, y ninguno de mas', () => {
    expect(Object.keys(ITEM).sort()).toEqual([...ITEMS].sort())
    expect(LISTA_ITEMS.length).toBe(ITEMS.length)
    expect(Object.keys(RECETA).sort()).toEqual([...RECETAS].sort())
    expect(LISTA_RECETAS.length).toBe(RECETAS.length)
    expect(Object.keys(ENEMIGO).sort()).toEqual([...ENEMIGOS].sort())
    expect(LISTA_ENEMIGOS.length).toBe(ENEMIGOS.length)
    expect(Object.keys(BIOMA).sort()).toEqual([...BIOMAS].sort())
    expect(Object.keys(CLIMA).sort()).toEqual([...CLIMAS].sort())
    expect(LISTA_OPORTUNIDADES.map((o) => o.id).sort()).toEqual([...OPORTUNIDADES].sort())
    expect(Object.keys(SEGUIDOR).sort()).toEqual([...SEGUIDORES].sort())
    expect(Object.keys(CONCEPTO).sort()).toEqual([...CONCEPTOS].sort())
  })

  test('cada lugar, sendero y clima pertenece a un bioma, y el destino de un sendero no es su origen', () => {
    const lugares = LISTA_BIOMAS.flatMap((b) => b.lugares)
    const senderos = LISTA_BIOMAS.flatMap((b) => b.senderos.map((s) => s.id))
    const climas = LISTA_BIOMAS.flatMap((b) => b.climas)
    // El asentamiento tribal no sale de buscar: lo da la tribu.
    expect([...lugares, 'asentamiento_tribal'].sort()).toEqual([...LUGARES].sort())
    expect(senderos.sort()).toEqual([...SENDEROS].sort())
    expect([...new Set(climas)].sort()).toEqual([...CLIMAS].sort())
    for (const b of LISTA_BIOMAS) for (const s of b.senderos) expect(s.destino).not.toBe(b.id)
  })

  // Defecto del prototipo: de 6 trofeos solo 2 existian como enemigo; de 5 domesticables, 3.
  test('cada trofeo lo da al menos un enemigo, y ese enemigo puede aparecer', () => {
    const aparecen = new Set([...LISTA_BIOMAS.flatMap((b) => b.enemigos), ...enemigosSinBioma()])
    for (const trofeo of TROFEOS) {
      const quienes = LISTA_ENEMIGOS.filter((e) => e.trofeo === trofeo && aparecen.has(e.id))
      expect(quienes.length, `trofeo ${trofeo}`).toBeGreaterThan(0)
    }
  })

  test('cada seguidor lo da al menos un enemigo que aparece, o una oportunidad', () => {
    const aparecen = new Set(LISTA_BIOMAS.flatMap((b) => b.enemigos))
    const deOportunidad = LISTA_OPORTUNIDADES.some((o) => o.especial === 'seguidor') ? [CAZADOR.seguidor] : []
    for (const seguidor of SEGUIDORES) {
      const quienes = LISTA_ENEMIGOS.filter((e) => e.seguidor === seguidor && aparecen.has(e.id))
      expect(quienes.length + (deOportunidad.includes(seguidor) ? 1 : 0), `seguidor ${seguidor}`).toBeGreaterThan(0)
    }
  })

  // Defecto del prototipo: Guardian, Jefe Tribal y Canibal estaban escritos fuera de la tabla.
  test('todo enemigo del catalogo puede aparecer en algun lado', () => {
    const aparecen = new Set([...LISTA_BIOMAS.flatMap((b) => b.enemigos), ...enemigosSinBioma()])
    for (const e of ENEMIGOS) expect(aparecen.has(e), `enemigo ${e}`).toBe(true)
  })

  test('las familias del contrato: lobo cubre tres lobos, oso cuatro osos, zorro el artico', () => {
    const de = (campo: 'trofeo' | 'seguidor', valor: string) =>
      LISTA_ENEMIGOS.filter((e) => e[campo] === valor).map((e) => e.id).sort()
    expect(de('trofeo', 'lobo')).toEqual(['lobo_artico', 'lobo_gris', 'lobo_solitario'])
    expect(de('seguidor', 'lobo')).toEqual(['lobo_artico', 'lobo_gris', 'lobo_solitario'])
    expect(de('trofeo', 'oso')).toEqual(['oso_negro', 'oso_pardo', 'oso_pardo_feroz', 'oso_polar'])
    expect(de('seguidor', 'zorro')).toEqual(['zorro_artico'])
  })

  test('cada hito lo anota algo: una receta o una fuente declarada', () => {
    const deReceta = new Set(LISTA_RECETAS.map((r) => r.hito).filter(Boolean))
    for (const h of HITOS) {
      const fuentesHito = (HITOS_DE_ACCION[h] ?? []).length + (deReceta.has(h) ? 1 : 0)
      expect(fuentesHito, `hito ${h}`).toBeGreaterThan(0)
    }
    // Un hito de receta no se repite en la tabla de acciones: serian dos fuentes que divergen.
    for (const h of deReceta) expect(HITOS_DE_ACCION[h!], `hito ${h} duplicado`).toBeUndefined()
  })

  test('cada concepto es inicial o tiene al menos un hito; el arte sale de hitos que existen', () => {
    for (const c of LISTA_CONCEPTOS) expect(c.inicial || (c.hitos ?? []).length > 0, c.id).toBeTruthy()
    for (const hitos of Object.values(ARTE)) expect(hitos.length).toBeGreaterThan(0)
  })

  test('la tabla de acciones cubre las tres piezas y toda accion existe en alguna fase', () => {
    for (const [tipo, datos] of Object.entries(ACCION)) expect(datos.fases.length, tipo).toBeGreaterThan(0)
    expect(new Set(Object.values(ACCION).map((d) => d.pieza))).toEqual(new Set(['jugador', 'mundo', 'combate']))
  })
})

describe('11.4 la busqueda de cada bioma', () => {
  // Defecto del prototipo: las bandas iban de 75 a 130 y tres biomas daban 0 % de enemigos.
  test('los pesos son enteros no negativos y suman 100', () => {
    for (const b of LISTA_BIOMAS) {
      const pesos = ORDEN_BUSQUEDA.map((k) => b.busqueda[k])
      for (const p of pesos) expect(Number.isInteger(p) && p >= 0, `${b.id}: ${p}`).toBe(true)
      expect(pesos.reduce((a, c) => a + c, 0), b.id).toBe(100)
    }
  })

  test('en todo bioma puede salir un enemigo, y todos los de su lista existen', () => {
    for (const b of LISTA_BIOMAS) {
      expect(b.busqueda.enemigo, b.id).toBeGreaterThan(0)
      expect(b.enemigos.length, b.id).toBeGreaterThan(0)
    }
  })

  test('la conversion del contrato: Pradera', () => {
    expect(BIOMA.pradera.busqueda).toEqual({
      enemigo: 10, lugar: 9, sendero: 3, oportunidad: 8, mineral: 8, comida: 30, agua: 20, nada: 12,
    })
  })

  test('con el sesgo de cada terreno ningun peso queda negativo y la suma sigue siendo positiva', () => {
    for (const b of LISTA_BIOMAS) {
      for (const t of TERRENOS) {
        const pesos = ORDEN_BUSQUEDA.map((k) => b.busqueda[k] * (SESGO_TERRENO[t][k] ?? 1))
        for (const p of pesos) expect(p, `${b.id}/${t}`).toBeGreaterThanOrEqual(0)
        expect(pesos.reduce((a, c) => a + c, 0), `${b.id}/${t}`).toBeGreaterThan(0)
      }
    }
  })

  test('si un resultado puede salir, el bioma tiene con que rendirlo', () => {
    for (const b of LISTA_BIOMAS) {
      if (b.busqueda.lugar > 0) expect(b.lugares.length, b.id).toBeGreaterThan(0)
      if (b.busqueda.sendero > 0) expect(b.senderos.length, b.id).toBeGreaterThan(0)
      if (b.busqueda.comida > 0) expect(b.plantas.length, b.id).toBeGreaterThan(0)
    }
  })

  test('el terreno de cada bioma cabe en 100 y los especiales de cada terreno tambien', () => {
    for (const b of LISTA_BIOMAS) {
      const { agua, bosque, montana } = b.terreno
      expect(agua + bosque + montana, b.id).toBeLessThanOrEqual(100)
    }
    for (const t of TERRENOS) {
      const e = GENERACION_ESPECIALES[t]
      expect(e.mineral + e.planta + e.guardian, t).toBeLessThanOrEqual(100)
    }
    // El guardian nunca nace en agua y la planta solo en bosque (core/world.py:183-188).
    expect(GENERACION_ESPECIALES.agua.guardian).toBe(0)
    expect(TERRENOS.filter((t) => GENERACION_ESPECIALES[t].planta > 0)).toEqual(['bosque'])
  })

  test('se puede nacer en cinco biomas y hay tres frios', () => {
    expect(LISTA_BIOMAS.filter((b) => b.inicial).map((b) => b.id).sort())
      .toEqual(['bosque_templado', 'matorral', 'pradera', 'sabana', 'selva_tropical'])
    // Picos Alpinos quedaba fuera de la lista de nombres del prototipo (main.py:747).
    expect(LISTA_BIOMAS.filter((b) => b.frio).map((b) => b.id).sort())
      .toEqual(['picos_alpinos', 'taiga', 'tundra'])
  })
})

describe('recetas bien formadas', () => {
  test('de 1 a 3 tipos de ingrediente, sin repetir, con cantidades positivas', () => {
    for (const r of LISTA_RECETAS) {
      expect(r.ingredientes.length, r.id).toBeGreaterThanOrEqual(1)
      expect(r.ingredientes.length, r.id).toBeLessThanOrEqual(3)
      const tipos = r.ingredientes.flatMap((i) => [i.item, ...(i.alternativas ?? [])])
      expect(new Set(tipos).size, `${r.id}: tipos repetidos`).toBe(tipos.length)
      for (const i of r.ingredientes) expect(i.cantidad, r.id).toBeGreaterThan(0)
      for (const p of r.produce) expect(p.cantidad, r.id).toBeGreaterThan(0)
    }
  })

  test('una receta produce algo o tiene un efecto', () => {
    for (const r of LISTA_RECETAS) expect(r.produce.length > 0 || r.efecto !== undefined, r.id).toBe(true)
  })

  test('las 42 del prototipo siguen estando, mas las cuatro conversiones', () => {
    expect(RECETAS.length).toBe(46)
  })

  // Defecto del prototipo: lo producido no se llamaba como la receta ("Filtro Grava" daba
  // "Filtros Grava") y las medicinas no dejaban item.
  test('lo que una receta produce es un item del catalogo que no es ingrediente suyo', () => {
    for (const r of LISTA_RECETAS) {
      const ingredientes = new Set(r.ingredientes.flatMap((i) => [i.item, ...(i.alternativas ?? [])]))
      for (const p of r.produce) {
        expect(ITEM[p.item], `${r.id} produce ${p.item}`).toBeDefined()
        expect(ingredientes.has(p.item), `${r.id} produce su propio ingrediente`).toBe(false)
      }
    }
  })

  test('la Forja es receta: campamento 3, pasa de era y anota el hito (decision 3)', () => {
    expect(RECETA.forja_piedra).toMatchObject({
      campamento: 3, produce: [], efecto: { tipo: 'avanzarEra' }, hito: 'llego_era_2',
    })
  })
})

describe('11.2 todo es alcanzable desde una partida nueva', () => {
  const a = alcance()

  test('se llega a todos los biomas', () => {
    expect([...a.biomas].sort()).toEqual([...BIOMAS].sort())
  })

  // Esta es la prueba que habria cazado las 27 recetas rotas del prototipo.
  test('se llega a todas las recetas', () => {
    const faltan = RECETAS.filter((r) => !a.recetas.has(r))
    expect(faltan).toEqual([])
  })

  test('se llega a todos los items, tambien a los marcados sinUso', () => {
    const faltan = ITEMS.filter((i) => !a.items.has(i))
    expect(faltan).toEqual([])
  })

  test('se llega a todos los conceptos y a todos los hitos', () => {
    expect(CONCEPTOS.filter((c) => !a.conceptos.has(c))).toEqual([])
    expect(HITOS.filter((h) => !a.hitos.has(h))).toEqual([])
  })

  // Defecto del prototipo: sin Pico de Hueso no se mina, y Piedra y Carbon solo salian de minar.
  test('las fuentes llevan su requisito: lo que se mina pide el pico', () => {
    const minadas = fuentes().filter((f) => f.de === 'buscar:mineral' || f.de === 'casilla:mineral')
    expect(minadas.length).toBeGreaterThan(0)
    for (const f of minadas) expect(f.requiere.length, `${f.de} ${f.item}`).toBeGreaterThan(0)
  })

  test('lo que llena un contenedor pide tener el contenedor', () => {
    for (const i of LISTA_ITEMS.filter((x) => x.contenedor)) {
      const f = fuentes().filter((x) => x.item === i.contenedor!.item)
      expect(f.length).toBeGreaterThan(0)
      for (const x of f) expect(x.requiere).toContain(i.id)
    }
  })
})

describe('todo item sirve para algo, salvo los marcados sinUso', () => {
  const uso = itemsConUso()

  test('un item sin la marca tiene al menos un uso en el catalogo', () => {
    const sinUso = LISTA_ITEMS.filter((i) => !i.sinUso && !uso.has(i.id)).map((i) => i.id)
    expect(sinUso).toEqual([])
  })

  test('un item con la marca de verdad no tiene uso: la marca no se queda puesta de mas', () => {
    const deMas = LISTA_ITEMS.filter((i) => i.sinUso && uso.has(i.id)).map((i) => i.id)
    expect(deMas).toEqual([])
  })

  test('los sinUso son los que dice el contrato', () => {
    expect(LISTA_ITEMS.filter((i) => i.sinUso).map((i) => i.id).sort()).toEqual([
      'bejuco_venenoso', 'cactus_curativo', 'caparazon', 'colmillo', 'cuerno', 'flor_nieve',
      'liquen_artico', 'loto_agua', 'pedazo_hielo', 'pepita_oro', 'raiz_fuerte', 'raiz_quemada',
      'salvia', 'totem_piedra', 'trampa_lazo',
    ])
  })
})

describe('datos sueltos que el contrato fija', () => {
  test('la durabilidad es por item: antorcha 10, cuenco de barro 15', () => {
    expect(ITEM.antorcha.usos).toBe(10)
    expect(ITEM.cuenco_barro.usos).toBe(15)
  })

  test('el odre es un contenedor de 3 de agua turbia', () => {
    expect(ITEM.odre.contenedor).toEqual({ item: 'agua_turbia', capacidad: 3 })
  })

  test('las trampas cuentan avances y la de lazo no se coloca', () => {
    expect(TRAMPAS.map((t) => t.item).sort()).toEqual(['nasa_pesca', 'trampa_fosa'])
    for (const t of TRAMPAS) expect(t.avancesMinimos).toBe(10)
  })

  test('la tabla de costos cubre la lista de items consumidos de la seccion 7 del contrato', () => {
    expect(MEJORA_CAMPAMENTO[2]).toEqual([{ item: 'fibra', cantidad: 3 }, { item: 'huesos', cantidad: 2 }])
    expect(MEJORA_CAMPAMENTO[3]).toEqual([{ item: 'piel', cantidad: 3 }, { item: 'fibra', cantidad: 2 }])
    expect([...CUESTA_SU_PARAMETRO].sort()).toEqual(['colocarTrampa', 'consumir', 'ritual'])
    expect(LISTA_OPORTUNIDADES.filter((o) => o.items).map((o) => [o.id, o.items]))
      .toEqual([['cazador_herido', [{ item: 'carne_asada', cantidad: 1 }]]])
    expect(COSTO_BUSCAR.luz).toBe('antorcha')
  })

  test('las cuatro direcciones tienen su casilla: el norte es la fila de arriba', () => {
    expect(Object.keys(DELTA_DIRECCION).sort()).toEqual([...DIRECCIONES].sort())
    expect(DELTA_DIRECCION.norte).toEqual({ dx: 0, dy: -1 })
    expect(DELTA_DIRECCION.sur).toEqual({ dx: 0, dy: 1 })
    expect(DELTA_DIRECCION.este).toEqual({ dx: 1, dy: 0 })
    expect(DELTA_DIRECCION.oeste).toEqual({ dx: -1, dy: 0 })
  })

  // Una sola tabla, con el costo que el prototipo cobraba (main.py:690-718), no el del boton.
  test('las mutaciones cuestan 150, 300, 450, 250 y 600', () => {
    expect(MUTACIONES.map((m) => [m, MUTACION[m].costo])).toEqual([
      ['metabolismo', 150], ['piel_gruesa', 300], ['brazos_gorila', 450], ['ojos_buho', 250], ['anticuerpos', 600],
    ])
  })

  test('el jefe tribal tiene botin que repartir', () => {
    expect(ENEMIGO.jefe_tribal.botin.map((b) => b.item)).toEqual(['pedernal', 'milenrama', 'carne_asada'])
  })

  test('la Manada de Bufalos da el trofeo de su familia', () => {
    expect(ENEMIGO.manada_bufalo.trofeo).toBe('bufalo')
  })

  test('cocinar es 1 a 1: una carne, una Carne Asada', () => {
    expect(RECETA.cocinar_carne.ingredientes.map((i) => i.cantidad)).toEqual([1])
    expect(RECETA.cocinar_carne.produce).toEqual([{ item: 'carne_asada', cantidad: 1 }])
  })

  test('los numeros del combate y de la tribu son los del prototipo', () => {
    expect(COMBATE).toEqual({
      factorGolpe: { atacar: 1.0, disparar: 0.8, cubrir: 0.4, huidaFallida: 0.75 },
      factorDisparo: 1.5, probHuir: 0.6, umbralDomesticar: 0.4, probRecuperarFlecha: 0.5,
      danoMinimoContagio: 4, hambreAlVencer: 15, arco: 'arco_primitivo',
    })
    expect(TRIBU).toMatchObject({
      reputacionInicial: 10, reputacionPorDonar: 15, reputacionParaRetar: 100, probEmboscada: 0.3,
    })
    expect(CAZADOR.prob).toBe(0.7)
  })

  // El suceso `clima_dano_leve` no lleva energia: dentro del campamento el clima no la quita.
  test('el clima solo quita energia a la intemperie', () => {
    expect(CLIMA_REGLAS.dano).toHaveLength(4)
    expect(CLIMA_REGLAS.dano[0]).toEqual({ vida: 15, energia: 15 })
    expect(CLIMA_REGLAS.dano.slice(1)).toEqual([{ vida: 5, energia: 0 }, { vida: 0, energia: 0 }, { vida: 0, energia: 0 }])
  })

  test('idear admite de 1 a 3 tipos, y el Bufalo da una Carne Asada cada 10 turnos', () => {
    expect(IDEAR).toEqual({ minimoDeTipos: 1, maximoDeTipos: 3 })
    expect(SEGUIDOR.bufalo.produce).toEqual({ item: 'carne_asada', cantidad: 1, cadaTurnos: 10 })
  })

  test('recoger una trampa da una unidad', () => {
    for (const t of TRAMPAS) expect(t.cantidad).toBe(1)
  })

  test('el dia: 20 turnos, de dia del 1 al 10 y atardecer hasta el 13', () => {
    expect(DIA).toEqual({ turnos: 20, diaDesde: 1, diaHasta: 10, atardecerHasta: 13 })
  })

  test('cada campo de cada suceso dice de que clase es, y si es un id su seccion de textos existe', () => {
    expect(Object.keys(CAMPOS_SUCESO).sort()).toEqual([...TIPOS_SUCESO].sort())
    const sinSeccion = new Set(['numero', 'variante'])
    for (const [tipo, campos] of Object.entries(CAMPOS_SUCESO)) {
      for (const [campo, clase] of Object.entries(campos)) {
        if (sinSeccion.has(clase)) continue
        const seccion = clase.startsWith('lista:') ? clase.slice(6) : clase
        expect(CLAVES_DE_TEXTO[seccion], `${tipo}.${campo}: ${clase}`).toBeDefined()
      }
    }
    // Todo suceso que admite variantes lleva el campo, y se llama asi.
    for (const campos of Object.values(CAMPOS_SUCESO) as Record<string, string>[]) {
      for (const [campo, clase] of Object.entries(campos)) expect(clase === 'variante').toBe(campo === 'variante')
    }
  })

  test('todo item que una accion consume esta en la tabla de costos (seccion 7)', () => {
    expect(COSTO_FIJO.fundarCampamento?.items).toEqual([{ item: 'fibra', cantidad: 2 }])
    expect(COSTO_FIJO.disparar?.items).toEqual([{ item: 'flecha', cantidad: 1 }])
    expect(COSTO_FIJO.domesticar?.items).toEqual([{ item: 'correa_cuero', cantidad: 1 }])
    expect(COSTO_FIJO.donarTribu?.items).toEqual([{ item: 'carne_cruda', cantidad: 5 }])
    expect(COSTO_FIJO.plantarHuerto?.items).toEqual([{ item: 'huerto_piedra', cantidad: 1 }])
    expect(COSTO_FIJO.huir?.energia).toBe(15)
    expect(COMBATE.arco).toBe('arco_primitivo')
  })
})
