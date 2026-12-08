import type {
  ArteId, Bendicion, BendicionId, Concepto, ConceptoId, Derivadas, Enfermedad, EnfermedadId,
  HitoId, Mutacion, MutacionId, OportunidadId, TipoAccion,
} from '../tipos'

// core/player.py:53-57 y :91-95: lo que vale un jugador sin equipo, mutaciones ni seguidor.
export const DERIVADAS_BASE: Derivadas = {
  dano: 8, defensa: 0, busqueda: 1,
  vidaMax: 100, hambreMax: 100, sedMax: 100, energiaMax: 100, corduraMax: 100,
  energiaPorTurno: 0, abrigado: false,
}

// core/player.py:225-241. El orden es el de ENFERMEDADES en ids.ts.
const ENFERMEDADES_LISTA: Enfermedad[] = [
  { id: 'envenenamiento', porTurno: { vida: 15 } },
  { id: 'infeccion', porTurno: { vida: 5, energia: 10 } },
  { id: 'disenteria', porTurno: { sed: 20, hambre: 10 } },
  { id: 'hipotermia', porTurno: { vida: 10, energia: 15 } },
]
export const ENFERMEDAD = Object.fromEntries(ENFERMEDADES_LISTA.map((x) => [x.id, x])) as Record<EnfermedadId, Enfermedad>

// main.py:746-750: en bioma frio y sin abrigo, cada turno.
export const HIPOTERMIA = { enfermedad: 'hipotermia' as EnfermedadId, prob: 0.15 }

// core/player.py:204-213: lo que quita cada signo vital en 0, por turno. Dos golpes separados.
export const VITALES = { vidaPorHambre: 10, vidaPorSed: 15 }

// Paso 2 del turno: en la Era 2 la cordura baja esto por turno (core/player.py:187-188).
export const CORDURA_POR_TURNO_ERA_2 = 1

// main.py:804-807 y :736-743: avisos para la cronica.
export const AVISOS = { cadaTurnos: 5, umbral: 20, notaCada: 20 }

// UNA tabla para costo y efecto. El costo es el que el prototipo COBRABA (main.py:690-718);
// el texto del boton decia otra cosa (Anticuerpos: 80).
const MUTACIONES_LISTA: Mutacion[] = [
  { id: 'metabolismo', costo: 150, efecto: { hambreMax: 40, sedMax: 40 } },
  { id: 'piel_gruesa', costo: 300, efecto: { defensa: 5 } },
  { id: 'brazos_gorila', costo: 450, efecto: { dano: 3 } },
  { id: 'ojos_buho', costo: 250, efecto: { busqueda: 0.5 } },
  { id: 'anticuerpos', costo: 600, inmunidad: 'disenteria' },
]
export const MUTACION = Object.fromEntries(MUTACIONES_LISTA.map((x) => [x.id, x])) as Record<MutacionId, Mutacion>

// main.py:674. puntos = turno * porTurno + conceptos * porConcepto + trofeos * porTrofeo + era * porEra
export const PUNTOS = { porTurno: 3, porConcepto: 25, porTrofeo: 50, porEra: 200 }

// main.py:964-988. La del aguila existe en core/player.py:160 sin numero y sin nada que la otorgue.
const BENDICIONES_LISTA: Bendicion[] = [
  { id: 'lobo', bono: { dano: 8 }, turnos: 8, ofrenda: 'ofrenda_lobo' },
  { id: 'bufalo', bono: { defensa: 15 }, turnos: 10, ofrenda: 'ofrenda_bufalo' },
  { id: 'aguila', bono: {}, turnos: 0 },
]
export const BENDICION = Object.fromEntries(BENDICIONES_LISTA.map((x) => [x.id, x])) as Record<BendicionId, Bendicion>
export const LISTA_BENDICIONES: readonly Bendicion[] = BENDICIONES_LISTA

export const MEDITAR = { cordura: 25 }   // main.py:968

// Contrato, seccion 6: idear admite de 1 a 3 tipos de item distintos.
export const IDEAR = { minimoDeTipos: 1, maximoDeTipos: 3 }

// Decision 2 del contrato. Basta con un hito.
const CONCEPTOS_LISTA: Concepto[] = [
  { id: 'recoleccion_basica', inicial: true },
  { id: 'manejo_fuego', hitos: ['tuvo_campamento'] },
  { id: 'trampeo', hitos: ['fabrico_trampa_lazo'] },
  { id: 'curacion', hitos: ['fabrico_cataplasma'] },
  { id: 'espiritualidad', hitos: ['medito', 'fue_jefe'] },
]
export const CONCEPTO = Object.fromEntries(CONCEPTOS_LISTA.map((x) => [x.id, x])) as Record<ConceptoId, Concepto>
export const LISTA_CONCEPTOS: readonly Concepto[] = CONCEPTOS_LISTA

// Que anota cada hito que NO es de receta (los de receta viven en `Receta.hito`). La pieza duena
// de esa accion es la que lo anota, con `anotarHito` de comun.ts. `tuvo_campamento` lo anota
// siempre `otorgarCampamento`, que usan las dos fuentes.
export type FuenteHito =
  | { tipo: 'accion'; accion: TipoAccion; requiereHito?: HitoId }
  | { tipo: 'oportunidad'; oportunidad: OportunidadId }
  | { tipo: 'vencer_jefe' }
export const HITOS_DE_ACCION: Partial<Record<HitoId, FuenteHito[]>> = {
  tuvo_campamento: [
    { tipo: 'accion', accion: 'fundarCampamento' },
    { tipo: 'oportunidad', oportunidad: 'humo_horizonte' },
  ],
  // Meditar pide estar en la casilla del campamento.
  medito: [{ tipo: 'accion', accion: 'meditar', requiereHito: 'tuvo_campamento' }],
  fue_jefe: [{ tipo: 'vencer_jefe' }],
}

// El arte ancestral del linaje sale de los hitos al cerrar la partida. Basta con un hito.
export const ARTE: Record<ArteId, HitoId[]> = {
  fuego: ['tuvo_campamento', 'medito'],
  mano: ['llego_era_2'],
  jefe: ['fue_jefe'],
}
