// MOLDE de la pieza Jugador y fabricacion (terminal 1). Al abrir la terminal, esta carpeta es
// suya. El molde exporta exactamente lo que el despachador y las otras piezas esperan, con
// valores neutros: compila y corre, y todavia no hace nada.
//
// Reglas del molde (contrato, seccion 9):
// - `manejadores` solo lleva las acciones YA escritas. Una accion sin manejador la rechaza el
//   despachador con `no_implementado`, antes de cobrar.
// - Un manejador nunca rechaza: lo que impide la jugada va en `validar`.
// - `validar` NO revisa nada que sea costo (energia o items de costos.ts): eso es del despachador.
// - Esta pieza no importa mundo/ ni combate/.

import { DERIVADAS_BASE } from '../catalogo'
import type {
  Accion, Azares, Costo, Derivadas, Jugador, Linaje, Manejador, MotivoRechazo, MutacionId,
  Partida, Resultado, TipoAccion,
} from '../tipos'

export const manejadores: Partial<Record<TipoAccion, Manejador>> = {}

export function validar(_partida: Partida, _accion: Accion): MotivoRechazo | null {
  return null
}

// Pasos 1 y 2 del turno: peso del equipo; contador de turnos, relojes de bendiciones, usos de
// la antorcha y cordura de la Era 2.
export function iniciarTurno(partida: Partida, _azar: Azares): Resultado {
  return { partida, sucesos: [] }
}

// Pasos 4 y 5 del turno: el seguidor produce, las enfermedades hacen su dano, hipotermia;
// despues hambre en 0 y sed en 0, dos golpes separados. Todo dano pasa por `danar`.
export function cerrarTurno(partida: Partida, _azar: Azares): Resultado {
  return { partida, sucesos: [] }
}

// Lo que cuesta ESA accion en ESE estado, con la noche, la eficiencia y el agua ya contados.
// No incluye el peso del equipo.
export function costoDe(_partida: Partida, _accion: Accion): Costo {
  return { hambre: 0, sed: 0, energia: 0, items: [] }
}

// Descuenta un costo que ya se comprobo que alcanza. Hambre y sed se quedan en 0 si no alcanzan.
export function cobrar(partida: Partida, _costo: Costo): Partida {
  return partida
}

// Se calculan, no se guardan.
export function derivadas(_partida: Partida): Derivadas {
  return { ...DERIVADAS_BASE }
}

// Compara los hitos con los disparadores del catalogo y otorga los conceptos que falten; al
// ganar un concepto revisa los conjuntos ya ideados.
export function revisarConceptos(partida: Partida): Resultado {
  return { partida, sucesos: [] }
}

// El jugador con el que nace una partida. Lo usa `nuevaPartida` (reglas/partida.ts).
export function jugadorInicial(linaje: Linaje): Jugador {
  const d = DERIVADAS_BASE
  return {
    vida: d.vidaMax, hambre: d.hambreMax, sed: d.sedMax, energia: d.energiaMax, cordura: d.corduraMax,
    inventario: {}, usos: {}, equipo: {},
    enfermedades: [], conceptos: [], hitos: [],
    conjuntosIdeados: [], recetasAnotadas: [], trofeos: [],
    bendiciones: [],
    tribu: { miembro: false, reputacion: 0, jefe: false },
    mutaciones: [...linaje.mutaciones],
  }
}

// Acredita puntos y arte y sube la generacion. Idempotente por `partida.id`.
export function cerrarPartida(_partida: Partida, linaje: Linaje): Linaje {
  return linaje
}

export function comprarMutacion(_linaje: Linaje, _mutacion: MutacionId): Linaje | MotivoRechazo {
  return 'no_implementado'
}
