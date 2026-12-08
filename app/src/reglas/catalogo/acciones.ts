import type { Fase, TipoAccion } from '../tipos'

// La tabla de acciones del contrato (seccion 7): si gasta turno, en que fase existe y que pieza
// la escribe. El despachador se guia SOLO por esta tabla.

export type Pieza = 'jugador' | 'mundo' | 'combate'
export interface DatosAccion { gastaTurno: boolean; fases: Fase['tipo'][]; pieza: Pieza }

const a = (gastaTurno: boolean, fases: Fase['tipo'][], pieza: Pieza): DatosAccion =>
  ({ gastaTurno, fases, pieza })

export const ACCION: Record<TipoAccion, DatosAccion> = {
  mover: a(true, ['mapa'], 'mundo'),
  buscar: a(true, ['mapa'], 'mundo'),
  descansar: a(true, ['mapa'], 'jugador'),
  meditar: a(true, ['mapa'], 'jugador'),
  ritual: a(true, ['mapa'], 'jugador'),
  viajar: a(true, ['decision'], 'mundo'),
  aprovechar: a(true, ['oportunidad'], 'combate'),
  atacar: a(true, ['combate'], 'combate'),
  disparar: a(true, ['combate'], 'combate'),
  cubrir: a(true, ['combate'], 'combate'),
  huir: a(true, ['combate'], 'combate'),
  domesticar: a(true, ['combate'], 'combate'),
  ignorar: a(false, ['decision', 'oportunidad'], 'combate'),
  idear: a(false, ['mapa'], 'jugador'),
  fabricar: a(false, ['mapa'], 'jugador'),
  consumir: a(false, ['mapa'], 'jugador'),
  equipar: a(false, ['mapa'], 'jugador'),
  fundarCampamento: a(false, ['mapa'], 'mundo'),
  mejorarCampamento: a(false, ['mapa'], 'mundo'),
  colocarTrampa: a(false, ['mapa'], 'mundo'),
  recogerTrampa: a(false, ['mapa'], 'mundo'),
  plantarHuerto: a(false, ['mapa'], 'mundo'),
  cosechar: a(false, ['mapa'], 'mundo'),
  donarTribu: a(false, ['mapa'], 'combate'),
  retarJefe: a(false, ['mapa'], 'combate'),
}

export const TIPOS_ACCION = Object.keys(ACCION) as TipoAccion[]

// Acciones que no llevan parametros: `opciones` puede validarlas enteras.
export const SIN_PARAMETROS: readonly TipoAccion[] = [
  'buscar', 'descansar', 'meditar', 'viajar', 'aprovechar', 'atacar', 'disparar', 'cubrir', 'huir',
  'domesticar', 'ignorar', 'fundarCampamento', 'mejorarCampamento', 'recogerTrampa',
  'plantarHuerto', 'cosechar', 'donarTribu', 'retarJefe',
]
