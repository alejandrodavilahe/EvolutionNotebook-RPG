// El despachador (contrato, secciones 3, 7 y 9). Es de quien orquesta.
//
// Orden de `aplicar`:
//   1. validar: fase, que la accion ya tenga manejador, el `validar` de su pieza y el costo.
//      Si algo falla: la MISMA partida, sin tocar el azar, y un solo suceso `rechazo`.
//   2. cobrar el costo.
//   3. el manejador de la accion.
//   4. si la accion gasta turno y nadie murio: los cinco pasos del turno, en orden.
//   5. revisarConceptos y actualizarVista.
//   6. el suceso `murio` si la partida acaba de morir; la cronica; guardar el azar.

import { abrirAzares } from './azar'
import { ACCION, SIN_PARAMETROS, TIPOS_ACCION } from './catalogo'
import type { Pieza } from './catalogo'
import * as combate from './combate'
import * as jugador from './jugador'
import * as mundo from './mundo'
import {
  SUCESOS_NARRABLES,
  type Accion, type Azares, type Manejador, type MotivoRechazo, type Partida, type Resultado,
  type Suceso, type TipoAccion,
} from './tipos'

export { derivadas } from './jugador'

interface PiezaReglas {
  manejadores: Partial<Record<TipoAccion, Manejador>>
  validar(partida: Partida, accion: Accion): MotivoRechazo | null
}
const PIEZAS: Record<Pieza, PiezaReglas> = { jugador, mundo, combate }

const CRONICA_MAXIMO = 5

export function validar(partida: Partida, accion: Accion): MotivoRechazo | null {
  const datos = ACCION[accion.tipo]
  if (!datos.fases.includes(partida.fase.tipo)) return 'fase_incorrecta'
  const pieza = PIEZAS[datos.pieza]
  if (!pieza.manejadores[accion.tipo]) return 'no_implementado'
  const motivo = pieza.validar(partida, accion)
  if (motivo) return motivo
  const costo = jugador.costoDe(partida, accion)
  if (costo.energia > partida.jugador.energia) return 'sin_energia'
  for (const { item, cantidad } of costo.items) {
    if ((partida.jugador.inventario[item] ?? 0) < cantidad) return 'faltan_materiales'
  }
  return null
}

// Que botones tiene sentido mostrar: las acciones de la fase actual. Las que no llevan
// parametros se validan enteras; las que si (mover, idear, fabricar...) entran con que su
// pieza ya las tenga escritas, porque sin el parametro no se pueden validar.
export function opciones(partida: Partida): TipoAccion[] {
  return TIPOS_ACCION.filter((tipo) => {
    const datos = ACCION[tipo]
    if (!datos.fases.includes(partida.fase.tipo)) return false
    if (!PIEZAS[datos.pieza].manejadores[tipo]) return false
    if (!SIN_PARAMETROS.includes(tipo)) return true
    return validar(partida, { tipo } as Accion) === null
  })
}

export function aplicar(partida: Partida, accion: Accion): Resultado {
  const motivo = validar(partida, accion)
  if (motivo) return { partida, sucesos: [{ tipo: 'rechazo', motivo }] }

  const datos = ACCION[accion.tipo]
  const manejador = PIEZAS[datos.pieza].manejadores[accion.tipo]!
  const { azares, cerrar } = abrirAzares(partida.azar)
  const sucesos: Suceso[] = []
  let p = partida

  const paso = (r: Resultado): void => {
    p = r.partida
    sucesos.push(...r.sucesos)
  }

  p = jugador.cobrar(p, jugador.costoDe(p, accion))
  paso(manejador(p, accion, azares))
  if (sucesos.some((s) => s.tipo === 'rechazo')) {
    // Defecto del programa, no una jugada: ya se cobro. Lo que impide una accion va en `validar`.
    throw new Error(`aplicar: el manejador de '${accion.tipo}' rechazo despues de cobrar`)
  }

  // Si la accion misma mato, `turno` no corre ningun paso: revisa la fase antes de cada uno.
  if (datos.gastaTurno) paso(turno(p, azares))

  paso(jugador.revisarConceptos(p))
  p = mundo.actualizarVista(p)

  if (p.fase.tipo === 'muerto' && partida.fase.tipo !== 'muerto') {
    sucesos.push({ tipo: 'murio', causa: p.fase.causa })
  }
  const narrables = sucesos.filter((s) => SUCESOS_NARRABLES.includes(s.tipo))
  const cronica = [...p.cronica, ...narrables].slice(-CRONICA_MAXIMO)
  return { partida: { ...p, cronica, azar: cerrar() }, sucesos }
}

// Los cinco pasos del turno (seccion 7). Si en alguno la fase queda en `muerto`, los
// siguientes no corren.
function turno(partida: Partida, azares: Azares): Resultado {
  const sucesos: Suceso[] = []
  let p = partida
  for (const etapa of [jugador.iniciarTurno, mundo.avanzarMundo, jugador.cerrarTurno]) {
    if (p.fase.tipo === 'muerto') break
    const r = etapa(p, azares)
    p = r.partida
    sucesos.push(...r.sucesos)
  }
  return { partida: p, sucesos }
}
