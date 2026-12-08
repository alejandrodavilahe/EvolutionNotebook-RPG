// Descansar, meditar, rituales, consumir y equipar (contrato, secciones 2, 5, 7 y 15). Cada
// accion tiene su validacion y su manejador; ningun manejador cobra ni rechaza.

import { BENDICION, DESCANSO, HITOS_DE_ACCION, ITEM, LISTA_BENDICIONES, MEDITAR } from '../catalogo'
import type { FuenteHito } from '../catalogo'
import { anotarHito, cambiarEstadistica, contraer, cuantos, nivelCampamentoAqui } from '../comun'
import type {
  Bendicion, Derivadas, Estadistica, HitoId, ItemId, Manejador, MotivoRechazo, Partida, Ranura, Suceso, TipoAccion,
} from '../tipos'
import { calcular } from './calculo'
import { bajar, como } from './utiles'

const TOPE: Record<Estadistica, keyof Derivadas> = {
  vida: 'vidaMax', hambre: 'hambreMax', sed: 'sedMax', energia: 'energiaMax', cordura: 'corduraMax',
}

// Sube una estadistica hasta el tope de las derivadas de ese jugador, o la baja sin tope. Subir
// NUNCA baja: si ya pasa del tope (hambre 120 de cuando se tenia al Zorro, y despues se domestico a
// otro) se queda como esta. Bajar no recorta al tope de paso. La vida solo baja con `danar`.
function cambiar(partida: Partida, cual: Estadistica, cantidad: number): Partida {
  if (cantidad === 0) return partida
  if (cantidad < 0) {
    if (cual === 'vida') throw new Error('cambiar: la vida solo baja con danar')
    return bajar(partida, cual, -cantidad)
  }
  const tope = calcular(partida.jugador)[TOPE[cual]] as number
  if (partida.jugador[cual] >= tope) return partida
  return cambiarEstadistica(partida, cual, cantidad, tope)
}

// Los hitos que anota una accion, leidos de HITOS_DE_ACCION: la regla no escribe ninguno a mano.
function hitosDe(tipo: TipoAccion): HitoId[] {
  return (Object.entries(HITOS_DE_ACCION) as [HitoId, FuenteHito[]][])
    .filter(([, fuentes]) => fuentes.some((f) => f.tipo === 'accion' && f.accion === tipo))
    .map(([hito]) => hito)
}

const bendicionDe = (ofrenda: ItemId): Bendicion | undefined => LISTA_BENDICIONES.find((b) => b.ofrenda === ofrenda)

// --- validaciones ------------------------------------------------------------------------------

// Meditar y los rituales piden estar en la casilla del campamento.
export function validarCampamento(partida: Partida): MotivoRechazo | null {
  if (!partida.mundo.campamento) return 'sin_campamento'
  if (nivelCampamentoAqui(partida) === 0) return 'fuera_del_campamento'
  return null
}

// La ofrenda la cobra el despachador: no tenerla es faltan_materiales, no un motivo de aqui.
export function validarRitual(partida: Partida, ofrenda: ItemId): MotivoRechazo | null {
  return validarCampamento(partida) ?? (bendicionDe(ofrenda) ? null : 'no_es_ofrenda')
}

// El item lo cobra el despachador (cuesta su parametro).
export function validarConsumir(item: ItemId): MotivoRechazo | null {
  return ITEM[item].consumo ? null : 'no_es_comestible'
}

// Con item: no_lo_tienes si no se tiene; no_es_equipo si no es equipo o no es de esa ranura.
// Sin item: no_lo_tienes si la ranura esta vacia. Ponerse lo que ya se trae se acepta.
export function validarEquipar(partida: Partida, ranura: Ranura, item: ItemId | undefined): MotivoRechazo | null {
  if (item === undefined) return partida.jugador.equipo[ranura] ? null : 'no_lo_tienes'
  if (cuantos(partida, item) <= 0) return 'no_lo_tienes'
  if (ITEM[item].equipo?.ranura !== ranura) return 'no_es_equipo'
  return null
}

// --- manejadores -------------------------------------------------------------------------------

// Da el beneficio del nivel de campamento EN la casilla; en otra, el de la intemperie. Lo que
// cuesta (hambre y sed) lo cobro el despachador. Son dos sucesos (main.py:316 contra :318):
// `descanso` con el nivel, en la casilla del campamento, y `descanso_intemperie` fuera.
export const descansar: Manejador = (partida, _accion, azar) => {
  const nivel = nivelCampamentoAqui(partida)
  const da = DESCANSO[nivel].da
  let p = cambiar(partida, 'energia', da.energia)
  p = cambiar(p, 'vida', da.vida)
  p = cambiar(p, 'cordura', da.cordura)
  const variante = azar.texto.crudo()
  const suceso: Suceso = nivel === 0 ? { tipo: 'descanso_intemperie', variante } : { tipo: 'descanso', nivel, variante }
  return { partida: p, sucesos: [suceso] }
}

// El suceso lleva el numero del catalogo, no lo que subio tras el tope (respuesta del 2026-12-08).
export const meditar: Manejador = (partida) => {
  let p = cambiar(partida, 'cordura', MEDITAR.cordura)
  for (const hito of hitosDe('meditar')) p = anotarHito(p, hito)
  return { partida: p, sucesos: [{ tipo: 'medito', cordura: MEDITAR.cordura }] }
}

// Un ritual repetido NO se apila: si su bendicion ya esta activa, su reloj vuelve al maximo y no
// se agrega otra entrada (decision del dueno del 2026-12-08; el prototipo apilaba, main.py:978-986).
// El turno del ritual no cuenta: el ritual gasta turno y el `iniciarTurno` de esa misma jugada ya
// baja el reloj, asi que se deja en turnos + 1 para que dure los turnos del catalogo (en el
// prototipo el ritual no pasaba turno, main.py:978-988 y core/player.py:190-196).
export const ritual: Manejador = (partida, accion) => {
  const b = bendicionDe(como(accion, 'ritual').ofrenda)!
  const turnos = BENDICION[b.id].turnos
  const restan = turnos + 1
  const actuales = partida.jugador.bendiciones
  const bendiciones = actuales.some((x) => x.id === b.id)
    ? actuales.map((x) => (x.id === b.id ? { id: x.id, restan } : x))
    : [...actuales, { id: b.id, restan }]
  return {
    partida: { ...partida, jugador: { ...partida.jugador, bendiciones } },
    sucesos: [{ tipo: 'ritual', bendicion: b.id, turnos }],
  }
}

// La unidad ya la cobro el despachador. El riesgo se tira siempre y decide `contraer`.
export const consumir: Manejador = (partida, accion, azar) => {
  const item = como(accion, 'consumir').item
  const consumo = ITEM[item].consumo!
  const sucesos: Suceso[] = [{ tipo: 'consumio', item }]
  let p = partida
  for (const cual of ['hambre', 'sed', 'energia', 'cordura', 'vida'] as const) p = cambiar(p, cual, consumo[cual] ?? 0)
  for (const enfermedad of consumo.cura ?? []) {
    if (!p.jugador.enfermedades.includes(enfermedad)) continue
    p = { ...p, jugador: { ...p.jugador, enfermedades: p.jugador.enfermedades.filter((e) => e !== enfermedad) } }
    sucesos.push({ tipo: 'curo', enfermedad })
  }
  if (consumo.riesgo && azar.mundo.prob(consumo.riesgo.prob)) {
    const contagiado = contraer(p, consumo.riesgo.enfermedad)
    if (contagiado !== p) {
      p = contagiado
      sucesos.push({ tipo: 'contrajo', enfermedad: consumo.riesgo.enfermedad })
    }
  }
  return { partida: p, sucesos }
}

// Equipar no saca el item del inventario: `equipo` solo dice cual de los que se tienen esta puesto.
export const equipar: Manejador = (partida, accion) => {
  const { ranura, item } = como(accion, 'equipar')
  const equipo = { ...partida.jugador.equipo }
  if (item === undefined) delete equipo[ranura]
  else equipo[ranura] = item
  const suceso: Suceso = item === undefined ? { tipo: 'desequipo', ranura } : { tipo: 'equipo', ranura, item }
  return { partida: { ...partida, jugador: { ...partida.jugador, equipo } }, sucesos: [suceso] }
}
