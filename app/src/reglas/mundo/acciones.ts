// Mover, viajar, campamento, trampas y huerto: los manejadores y lo que valida cada uno.
// Ninguno cobra: los items de fundar, mejorar, colocar trampa y plantar los descuenta el
// despachador con `costoDe` de jugador/ (contrato, seccion 7).

import { HUERTO, LISTA_BIOMAS, TRAMPAS } from '../catalogo'
import {
  cambiarLugar, casillaActual, casillaEn, darItems, destinoDe, indice, nivelCampamentoAqui,
  otorgarCampamento,
} from '../comun'
import type {
  BiomaId, Casilla, Manejador, MotivoRechazo, Partida, SenderoId, Suceso, Trampa,
} from '../tipos'
import { generarMundo } from './mapa'

// Cambia una casilla entera. A diferencia de `cambiarCasillaActual`, sirve para QUITAR una clave
// (la trampa recogida): una clave en undefined no sobrevive al JSON.
function ponerCasilla(partida: Partida, x: number, y: number, casilla: Casilla): Partida {
  const casillas = partida.mundo.casillas.slice()
  casillas[indice(partida, x, y)] = casilla
  return { ...partida, mundo: { ...partida.mundo, casillas } }
}

function sin<K extends keyof Casilla>(casilla: Casilla, clave: K): Casilla {
  const copia = { ...casilla }
  delete copia[clave]
  return copia
}

// Una casilla guarda a lo mas una de tres cosas: trampa, huerto o campamento (contrato, seccion 15,
// "Respuestas durante la ola 1").
function ocupada(partida: Partida): boolean {
  const c = casillaActual(partida)
  return c.trampa !== undefined || c.huerto !== undefined || nivelCampamentoAqui(partida) > 0
}

// --- mover -------------------------------------------------------------------------------------

export function validarMover(partida: Partida, direccion: Parameters<typeof destinoDe>[1]): MotivoRechazo | null {
  return destinoDe(partida, direccion) ? null : 'borde_del_mapa'
}

export const mover: Manejador = (partida, accion, azar) => {
  if (accion.tipo !== 'mover') throw new Error(`mover recibio '${accion.tipo}'`)
  const destino = destinoDe(partida, accion.direccion)
  if (!destino) throw new Error('mover: destino fuera del mapa (validar no lo rechazo)')
  const terreno = casillaEn(partida, destino.x, destino.y).terreno
  return {
    partida: { ...partida, mundo: { ...partida.mundo, posicion: destino } },
    sucesos: [{ tipo: 'movio', direccion: accion.direccion, terreno, variante: azar.texto.crudo() }],
  }
}

// --- viajar ------------------------------------------------------------------------------------

const DESTINO_SENDERO = new Map<SenderoId, BiomaId>(
  LISTA_BIOMAS.flatMap((b) => b.senderos.map((s) => [s.id, s.destino] as const)),
)

// Un sendero lleva a otro bioma: el mapa se genera de nuevo y el campamento, las trampas y el
// huerto se quedan atras. Un lugar es una etiqueta: no cambia el mapa ni borra el campamento
// (main.py:552-556 lo borraba). Los lugares no dan nada en este corte.
export const viajar: Manejador = (partida, _accion, azar) => {
  const fase = partida.fase
  if (fase.tipo !== 'decision') throw new Error(`viajar en fase '${fase.tipo}'`)
  if (fase.sendero) {
    const bioma = DESTINO_SENDERO.get(fase.sendero)
    if (!bioma) throw new Error(`viajar: el sendero '${fase.sendero}' no tiene destino`)
    const sucesos: Suceso[] = [{ tipo: 'viajo_bioma', bioma, variante: azar.texto.crudo() }]
    if (partida.mundo.campamento) sucesos.push({ tipo: 'campamento_perdido' })
    return { partida: { ...partida, mundo: generarMundo(bioma, azar.mundo), fase: { tipo: 'mapa' } }, sucesos }
  }
  if (fase.lugar) {
    const lugar = fase.lugar
    return {
      partida: { ...cambiarLugar(partida, lugar), fase: { tipo: 'mapa' } },
      sucesos: [{ tipo: 'viajo_lugar', lugar, variante: azar.texto.crudo() }],
    }
  }
  throw new Error('viajar: la decision no trae sendero ni lugar')
}

// --- campamento --------------------------------------------------------------------------------

export function validarFundar(partida: Partida): MotivoRechazo | null {
  if (partida.mundo.campamento) return 'campamento_existe'
  if (ocupada(partida)) return 'casilla_ocupada'
  return null
}

// `otorgarCampamento` (comun.ts) es el unico sitio que crea el campamento y anota `tuvo_campamento`.
export const fundarCampamento: Manejador = (partida) => ({
  partida: otorgarCampamento(partida, 1),
  sucesos: [{ tipo: 'campamento_fundado' }],
})

export function validarMejorar(partida: Partida): MotivoRechazo | null {
  if (!partida.mundo.campamento) return 'sin_campamento'
  const nivel = nivelCampamentoAqui(partida)
  if (nivel === 0) return 'fuera_del_campamento'
  if (nivel === 3) return 'campamento_al_maximo'
  return null
}

export const mejorarCampamento: Manejador = (partida) => {
  const nivel = nivelCampamentoAqui(partida)
  if (nivel !== 1 && nivel !== 2) throw new Error(`mejorarCampamento: nivel ${nivel} aqui (validar no lo rechazo)`)
  const nuevo = nivel === 1 ? 2 : 3
  return { partida: otorgarCampamento(partida, nuevo), sucesos: [{ tipo: 'campamento_mejorado', nivel: nuevo }] }
}

// --- trampas -----------------------------------------------------------------------------------

export function trampaDe(item: string): Trampa | undefined {
  return TRAMPAS.find((t) => t.item === item)
}

export function validarColocar(partida: Partida, item: string): MotivoRechazo | null {
  const trampa = trampaDe(item)
  if (!trampa) return 'no_es_trampa'
  if (!trampa.terreno.includes(casillaActual(partida).terreno)) return 'terreno_invalido'
  if (ocupada(partida)) return 'casilla_ocupada'
  return null
}

export const colocarTrampa: Manejador = (partida, accion) => {
  if (accion.tipo !== 'colocarTrampa') throw new Error(`colocarTrampa recibio '${accion.tipo}'`)
  const { x, y } = partida.mundo.posicion
  const casilla: Casilla = { ...casillaActual(partida), trampa: { item: accion.item, avances: 0 } }
  return { partida: ponerCasilla(partida, x, y, casilla), sucesos: [{ tipo: 'trampa_colocada', trampa: accion.item }] }
}

export function validarRecoger(partida: Partida): MotivoRechazo | null {
  return casillaActual(partida).trampa?.botin ? null : 'nada_que_recoger'
}

// Da `Trampa.cantidad` del botin y la trampa se pierde: no vuelve al inventario.
export const recogerTrampa: Manejador = (partida) => {
  const casilla = casillaActual(partida)
  const puesta = casilla.trampa
  const trampa = puesta && trampaDe(puesta.item)
  if (!puesta?.botin || !trampa) throw new Error('recogerTrampa: no hay presa (validar no lo rechazo)')
  const { x, y } = partida.mundo.posicion
  const p = darItems(ponerCasilla(partida, x, y, sin(casilla, 'trampa')), puesta.botin, trampa.cantidad)
  return {
    partida: p,
    sucesos: [{ tipo: 'trampa_recogida', trampa: puesta.item, botin: puesta.botin, cantidad: trampa.cantidad }],
  }
}

// --- huerto ------------------------------------------------------------------------------------

// Se planta mientras exista un campamento en el bioma (main.py:1012), no en agua y no en una
// casilla ocupada.
export function validarPlantar(partida: Partida): MotivoRechazo | null {
  if (!partida.mundo.campamento) return 'sin_campamento'
  if (HUERTO.terrenoProhibido.includes(casillaActual(partida).terreno)) return 'terreno_invalido'
  if (ocupada(partida)) return 'casilla_ocupada'
  return null
}

export const plantarHuerto: Manejador = (partida) => {
  const { x, y } = partida.mundo.posicion
  const casilla: Casilla = { ...casillaActual(partida), huerto: { crecimiento: 0 } }
  return { partida: ponerCasilla(partida, x, y, casilla), sucesos: [{ tipo: 'huerto_plantado' }] }
}

export function validarCosechar(partida: Partida): MotivoRechazo | null {
  const huerto = casillaActual(partida).huerto
  if (!huerto) return 'nada_que_recoger'
  return huerto.crecimiento >= HUERTO.tope ? null : 'huerto_no_listo'
}

// Se tira n y se da la parte entera de n por el factor de cada item (main.py:1020-1026). El
// huerto vuelve a 0 y sigue ahi.
export const cosechar: Manejador = (partida, _accion, azar) => {
  const n = azar.mundo.entero(HUERTO.tirada.min, HUERTO.tirada.max)
  const { x, y } = partida.mundo.posicion
  let p = ponerCasilla(partida, x, y, { ...casillaActual(partida), huerto: { crecimiento: 0 } })
  const sucesos: Suceso[] = [{ tipo: 'cosecho' }]
  for (const { item, factor } of HUERTO.da) {
    const cantidad = Math.floor(n * factor)
    if (cantidad <= 0) continue
    p = darItems(p, item, cantidad)
    sucesos.push({ tipo: 'obtuvo', item, cantidad })
  }
  return { partida: p, sucesos }
}
