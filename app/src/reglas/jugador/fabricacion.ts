// Idear y fabricar (contrato, seccion 6) y los conceptos que se ganan por hitos (seccion 8).
//
// En el prototipo la receta se reconocia por el PAR de tipos y ganaba la primera del diccionario
// (core/player.py:512-528): 12 tapadas, las de tres claves o con concepto nunca casaban, y la Soga
// no casaba por pedir tres unidades. Aqui `idear` anota TODAS las que casan con el conjunto, de
// 1 a 3 tipos, y `fabricar` verifica todo antes de consumir nada.

import { ITEMS, LISTA_CONCEPTOS, LISTA_RECETAS, RECETA } from '../catalogo'
import { anotarHito, cuantos, darItems, nivelCampamentoAqui } from '../comun'
import type {
  ItemId, Jugador, Manejador, MotivoRechazo, Partida, Receta, RecetaId, Resultado, Suceso,
} from '../tipos'
import { como, gastarUso, quitar } from './utiles'

// Contrato, seccion 6: el jugador pone de 1 a 3 tipos de item.
const MAXIMO_DE_TIPOS = 3

type Ingrediente = Receta['ingredientes'][number]
type Herramienta = NonNullable<Receta['herramientas']>[number]

// Mismo numero de tipos, y cada ingrediente esta en el conjunto por su item o por una alternativa.
// Las herramientas no cuentan para el conjunto.
export function casa(receta: Receta, conjunto: readonly ItemId[]): boolean {
  if (receta.ingredientes.length !== conjunto.length) return false
  const opciones = receta.ingredientes.map((i) => [i.item, ...(i.alternativas ?? [])])
  return opciones.every((o) => o.some((x) => conjunto.includes(x)))
    && conjunto.every((x) => opciones.some((o) => o.includes(x)))
}

// El concepto decide si la receta se revela; herramienta y campamento solo si se puede fabricar.
const revelable = (j: Jugador, r: Receta) => !r.concepto || j.conceptos.includes(r.concepto)

function recetasNuevas(j: Jugador, conjunto: readonly ItemId[]): RecetaId[] {
  return LISTA_RECETAS
    .filter((r) => casa(r, conjunto) && revelable(j, r) && !j.recetasAnotadas.includes(r.id))
    .map((r) => r.id)
}

// El conjunto se guarda en el orden de ITEMS, para que no dependa del orden del clic.
const ordenar = (items: readonly ItemId[]) => [...items].sort((a, b) => ITEMS.indexOf(a) - ITEMS.indexOf(b))
const mismoConjunto = (a: readonly ItemId[], b: readonly ItemId[]) => a.length === b.length && a.every((x, i) => x === b[i])

export function validarIdear(partida: Partida, items: readonly ItemId[]): MotivoRechazo | null {
  if (items.length < 1 || items.length > MAXIMO_DE_TIPOS) return 'conjunto_invalido'
  if (new Set(items).size !== items.length) return 'conjunto_invalido'
  if (items.some((i) => cuantos(partida, i) <= 0)) return 'conjunto_invalido'
  return null
}

// No gasta turno ni materiales, salga algo o no.
export const idear: Manejador = (partida, accion) => {
  const conjunto = ordenar(como(accion, 'idear').items)
  const j = partida.jugador
  const nuevas = recetasNuevas(j, conjunto)
  const ideado = j.conjuntosIdeados.some((c) => mismoConjunto(c, conjunto))
  const jugador: Jugador = {
    ...j,
    recetasAnotadas: [...j.recetasAnotadas, ...nuevas],
    conjuntosIdeados: ideado ? j.conjuntosIdeados : [...j.conjuntosIdeados, conjunto],
  }
  const sucesos: Suceso[] = nuevas.length > 0 ? [{ tipo: 'ideo', recetas: nuevas }] : [{ tipo: 'ideo_nada' }]
  return { partida: { ...partida, jugador }, sucesos }
}

// Se gasta el item principal si alcanza; si no, la primera alternativa que alcance.
function elegirIngrediente(partida: Partida, i: Ingrediente): ItemId | null {
  return [i.item, ...(i.alternativas ?? [])].find((x) => cuantos(partida, x) >= i.cantidad) ?? null
}

// La primera herramienta de la lista que se tenga: van de la mas barata a la mas cara.
function elegirHerramienta(partida: Partida, h: Herramienta): ItemId | null {
  return h.cualquiera.find((x) => cuantos(partida, x) > 0) ?? null
}

export function validarFabricar(partida: Partida, id: RecetaId): MotivoRechazo | null {
  const receta = RECETA[id]
  if (!partida.jugador.recetasAnotadas.includes(id)) return 'receta_no_anotada'
  if (receta.efecto?.tipo === 'avanzarEra' && partida.era !== 1) return 'era_incorrecta'
  if (receta.ingredientes.some((i) => elegirIngrediente(partida, i) === null)) return 'faltan_materiales'
  if ((receta.herramientas ?? []).some((h) => elegirHerramienta(partida, h) === null)) return 'falta_herramienta'
  if (receta.campamento) {
    if (!partida.mundo.campamento) return 'sin_campamento'
    const aqui = nivelCampamentoAqui(partida)
    if (aqui === 0) return 'fuera_del_campamento'
    if (aqui < receta.campamento) return 'campamento_insuficiente'
  }
  return null
}

// Sobre una receta ya anotada y validada: consume los ingredientes (excepcion de la seccion 7:
// dependen de las alternativas), gasta un uso de cada herramienta que tenga usos, y deja lo que
// produce SUMANDO, con su id. Nada se aplica al fabricar: una medicina queda en el inventario.
export const fabricar: Manejador = (partida, accion, azar) => {
  const receta = RECETA[como(accion, 'fabricar').receta]
  const sucesos: Suceso[] = [{ tipo: 'fabrico', receta: receta.id, variante: azar.texto.crudo() }]
  // Las elecciones se hacen sobre lo que habia, como las vio `validar`.
  const ingredientes = receta.ingredientes.map((i) => ({ item: elegirIngrediente(partida, i)!, cantidad: i.cantidad }))
  const herramientas = (receta.herramientas ?? []).map((h) => elegirHerramienta(partida, h)!)
  let p = partida
  for (const { item, cantidad } of ingredientes) p = quitar(p, item, cantidad)
  for (const h of herramientas) {
    const r = gastarUso(p, h)
    p = r.partida
    sucesos.push(...r.sucesos)
  }
  for (const { item, cantidad } of receta.produce) p = darItems(p, item, cantidad)
  if (receta.hito) p = anotarHito(p, receta.hito)
  if (receta.efecto?.tipo === 'avanzarEra') {
    p = { ...p, era: 2 }
    sucesos.push({ tipo: 'era', era: 2, variante: azar.texto.crudo() })
  }
  return { partida: p, sucesos }
}

// Compara los hitos con los disparadores del catalogo y otorga los conceptos que falten. Al ganar
// un concepto revisa los conjuntos ya ideados y anota las recetas que ahora si aplican.
export function revisarConceptos(partida: Partida): Resultado {
  let j = partida.jugador
  const sucesos: Suceso[] = []
  for (const c of LISTA_CONCEPTOS) {
    if (j.conceptos.includes(c.id)) continue
    if (!(c.hitos ?? []).some((h) => j.hitos.includes(h))) continue
    j = { ...j, conceptos: [...j.conceptos, c.id] }
    sucesos.push({ tipo: 'concepto', concepto: c.id })
    const actual = j
    const reveladas = LISTA_RECETAS
      .filter((r) => r.concepto === c.id && !actual.recetasAnotadas.includes(r.id))
      .filter((r) => actual.conjuntosIdeados.some((conjunto) => casa(r, conjunto)))
      .map((r) => r.id)
    if (reveladas.length > 0) {
      j = { ...j, recetasAnotadas: [...j.recetasAnotadas, ...reveladas] }
      sucesos.push({ tipo: 'recetas_reveladas', concepto: c.id, recetas: reveladas })
    }
  }
  if (sucesos.length === 0) return { partida, sucesos }
  return { partida: { ...partida, jugador: j }, sucesos }
}
