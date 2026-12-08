// Que se puede alcanzar desde una partida nueva, calculado SOLO con los datos del catalogo.
// Es lo que recorre la prueba 11.2 del contrato: la que habria cazado las 27 recetas rotas.

import { LISTA_BIOMAS } from './biomas'
import { COMBATE, LISTA_OPORTUNIDADES, TRIBU } from './combate'
import { COSTO_BUSCAR, COSTO_FIJO, MEJORA_CAMPAMENTO } from './costos'
import { ENEMIGO, ENEMIGO_GUARDIAN, ENEMIGOS_MIGRACION, LISTA_ENEMIGOS, SEGUIDOR } from './enemigos'
import { LISTA_ITEMS } from './items'
import { HITOS_DE_ACCION, LISTA_BENDICIONES, LISTA_CONCEPTOS } from './jugador'
import { CASILLA_ESPECIAL, HUERTO, RESULTADO_BUSCAR, TRAMPAS } from './mundo'
import { LISTA_RECETAS } from './recetas'
import type { BiomaId, ConceptoId, EnemigoId, HitoId, ItemId, RecetaId } from './ids'

// Una fuente de un item que NO es una receta. `requiere`: items que hay que tener para que la
// fuente rinda (el mineral pide el pico). `bioma`: si solo existe en un bioma.
export interface Fuente { item: ItemId; de: string; requiere: ItemId[]; bioma?: BiomaId }

// Enemigos que aparecen en cualquier bioma, y por que.
export function enemigosSinBioma(): EnemigoId[] {
  return [ENEMIGO_GUARDIAN, ...ENEMIGOS_MIGRACION, TRIBU.jefe, TRIBU.emboscador]
}

export function fuentes(): Fuente[] {
  const f: Fuente[] = []
  const botin = (enemigo: EnemigoId, bioma?: BiomaId) => {
    for (const b of ENEMIGO[enemigo].botin) {
      if (b.max > 0) f.push({ item: b.item, de: `botin:${enemigo}`, requiere: [], bioma })
    }
  }
  for (const b of LISTA_BIOMAS) {
    if (b.busqueda.enemigo > 0) for (const e of b.enemigos) botin(e, b.id)
    if (b.busqueda.comida > 0) {
      for (const p of b.plantas) f.push({ item: p, de: 'buscar:planta', requiere: [], bioma: b.id })
    }
    if (b.busqueda.mineral > 0) {
      f.push({ item: b.mineral, de: 'buscar:mineral', requiere: [RESULTADO_BUSCAR.mineral.requiere], bioma: b.id })
      f.push({ item: b.hallazgoRaro, de: 'buscar:hallazgo_raro', requiere: [], bioma: b.id })
    }
  }
  for (const e of enemigosSinBioma()) botin(e)
  f.push({ item: RESULTADO_BUSCAR.comida.item, de: 'buscar:comida', requiere: [] })
  for (const d of CASILLA_ESPECIAL.mineral.da) {
    f.push({ item: d.item, de: 'casilla:mineral', requiere: [CASILLA_ESPECIAL.mineral.requiere] })
  }
  for (const d of CASILLA_ESPECIAL.planta.da) f.push({ item: d.item, de: 'casilla:planta', requiere: [] })
  for (const i of LISTA_ITEMS) {
    if (i.contenedor) f.push({ item: i.contenedor.item, de: `contenedor:${i.id}`, requiere: [i.id] })
  }
  for (const o of LISTA_OPORTUNIDADES) {
    const paga = (o.items ?? []).map((x) => x.item)
    for (const b of o.botin ?? []) {
      if (b.max > 0) f.push({ item: b.item, de: `oportunidad:${o.id}`, requiere: paga })
    }
  }
  for (const t of TRAMPAS) for (const b of t.botin) f.push({ item: b, de: `trampa:${t.item}`, requiere: [t.item] })
  for (const d of HUERTO.da) f.push({ item: d.item, de: 'huerto', requiere: [HUERTO.item] })
  const correa = (COSTO_FIJO.domesticar?.items ?? []).map((x) => x.item)
  for (const e of LISTA_ENEMIGOS) {
    const produce = e.seguidor && SEGUIDOR[e.seguidor].produce
    if (!produce) continue
    for (const b of LISTA_BIOMAS) {
      if (b.enemigos.includes(e.id)) {
        f.push({ item: produce.item, de: `seguidor:${e.seguidor}`, requiere: correa, bioma: b.id })
      }
    }
  }
  return f
}

export interface Alcance {
  items: Set<ItemId>; recetas: Set<RecetaId>; conceptos: Set<ConceptoId>
  hitos: Set<HitoId>; biomas: Set<BiomaId>
}

// Punto fijo: se agrega lo alcanzable hasta que una vuelta no agrega nada.
export function alcance(): Alcance {
  const items = new Set<ItemId>()
  const recetas = new Set<RecetaId>()
  const conceptos = new Set<ConceptoId>()
  const hitos = new Set<HitoId>()
  const biomas = new Set<BiomaId>(LISTA_BIOMAS.filter((b) => b.inicial).map((b) => b.id))
  const todas = fuentes()
  const tiene = (lista: readonly { item: ItemId }[] | undefined) => (lista ?? []).every((x) => items.has(x.item))

  for (let cambio = true; cambio;) {
    const antes = items.size + recetas.size + conceptos.size + hitos.size + biomas.size

    for (const b of LISTA_BIOMAS) {
      if (biomas.has(b.id) && b.busqueda.sendero > 0) for (const s of b.senderos) biomas.add(s.destino)
    }
    for (const f of todas) {
      if (f.requiere.every((r) => items.has(r)) && (!f.bioma || biomas.has(f.bioma))) items.add(f.item)
    }

    // Niveles de campamento alcanzables.
    const nivel1 = tiene(COSTO_FIJO.fundarCampamento?.items)
    const nivel2 = nivel1 && tiene(MEJORA_CAMPAMENTO[2])
    const nivel3 = nivel2 && tiene(MEJORA_CAMPAMENTO[3])
    const campamento = { 1: nivel1, 2: nivel2, 3: nivel3 }

    for (const h of Object.keys(HITOS_DE_ACCION) as HitoId[]) {
      for (const fuente of HITOS_DE_ACCION[h] ?? []) {
        if (fuente.tipo === 'accion') {
          const pide = !fuente.requiereHito || hitos.has(fuente.requiereHito)
          if (pide && tiene(COSTO_FIJO[fuente.accion]?.items)) hitos.add(h)
        } else if (fuente.tipo === 'oportunidad') {
          const o = LISTA_OPORTUNIDADES.find((x) => x.id === fuente.oportunidad)
          if (o && tiene(o.items)) hitos.add(h)
        } else if (LISTA_OPORTUNIDADES.some((o) => o.especial === 'tribu' && tiene(o.items))) {
          // vencer_jefe: se entra a la tribu por una oportunidad y se dona hasta poder retar.
          if (tiene(COSTO_FIJO.donarTribu?.items)) hitos.add(h)
        }
      }
    }
    for (const c of LISTA_CONCEPTOS) {
      if (c.inicial || (c.hitos ?? []).some((h) => hitos.has(h))) conceptos.add(c.id)
    }
    for (const r of LISTA_RECETAS) {
      const ingredientes = r.ingredientes.every((i) => [i.item, ...(i.alternativas ?? [])].some((x) => items.has(x)))
      const herramientas = (r.herramientas ?? []).every((h) => h.cualquiera.some((x) => items.has(x)))
      const concepto = !r.concepto || conceptos.has(r.concepto)
      const camp = !r.campamento || campamento[r.campamento]
      if (ingredientes && herramientas && concepto && camp) {
        recetas.add(r.id)
        for (const p of r.produce) items.add(p.item)
        if (r.hito) hitos.add(r.hito)
      }
    }

    cambio = items.size + recetas.size + conceptos.size + hitos.size + biomas.size > antes
  }
  return { items, recetas, conceptos, hitos, biomas }
}

// Items a los que el catalogo les da algun uso. La prueba exige que todo item este aqui o
// lleve la marca `sinUso`.
export function itemsConUso(): Set<ItemId> {
  const u = new Set<ItemId>()
  for (const i of LISTA_ITEMS) if (i.consumo || i.equipo || i.pasivo || i.contenedor) u.add(i.id)
  for (const r of LISTA_RECETAS) {
    for (const i of r.ingredientes) { u.add(i.item); for (const a of i.alternativas ?? []) u.add(a) }
    for (const h of r.herramientas ?? []) for (const x of h.cualquiera) u.add(x)
  }
  for (const c of Object.values(COSTO_FIJO)) for (const x of c?.items ?? []) u.add(x.item)
  for (const lista of Object.values(MEJORA_CAMPAMENTO)) for (const x of lista) u.add(x.item)
  for (const o of LISTA_OPORTUNIDADES) for (const x of o.items ?? []) u.add(x.item)
  for (const t of TRAMPAS) u.add(t.item)
  for (const b of LISTA_BENDICIONES) if (b.ofrenda) u.add(b.ofrenda)
  u.add(HUERTO.item)
  u.add(COMBATE.arco)
  u.add(COSTO_BUSCAR.luz)
  u.add(RESULTADO_BUSCAR.mineral.requiere)
  u.add(CASILLA_ESPECIAL.mineral.requiere)
  return u
}
