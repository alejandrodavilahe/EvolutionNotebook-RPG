// Los tipos del contrato del corte 2 (docs/2026-12-07-contrato-corte-2.md).
// Este archivo es de quien orquesta. Si una terminal necesita un tipo, un suceso, un motivo de
// rechazo o un hito nuevo, lo pide: no lo agrega.

import type {
  ArteId, BendicionId, BiomaId, ClimaId, ConceptoId, EnemigoId, EnfermedadId, HitoId, ItemId,
  LugarId, MutacionId, OportunidadId, RecetaId, SeguidorId, SenderoId, TrofeoId,
} from './catalogo/ids'
import { DIRECCIONES, RANURAS, TERRENOS } from './catalogo/ids'

export type {
  ArteId, BendicionId, BiomaId, ClimaId, ConceptoId, EnemigoId, EnfermedadId, HitoId, ItemId,
  LugarId, MutacionId, OportunidadId, RecetaId, SeguidorId, SenderoId, TrofeoId,
}

export type Ranura = (typeof RANURAS)[number]
export type Terreno = (typeof TERRENOS)[number]
export type Direccion = (typeof DIRECCIONES)[number]
export type Estadistica = 'vida' | 'hambre' | 'sed' | 'energia' | 'cordura'

// ---------------------------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------------------------

export interface Derivadas {
  dano: number; defensa: number; busqueda: number
  vidaMax: number; hambreMax: number; sedMax: number; energiaMax: number; corduraMax: number
  energiaPorTurno: number
  abrigado: boolean
}

export type CausaMuerte =
  | { tipo: 'hambre' } | { tipo: 'sed' }
  | { tipo: 'enfermedad'; enfermedad: EnfermedadId }
  | { tipo: 'enemigo'; enemigo: EnemigoId }
  | { tipo: 'clima'; clima: ClimaId }

// De donde vino el combate. Decide que pasa con la casilla al terminar (mundo/alTerminarCombate).
export const ORIGENES_COMBATE = ['busqueda', 'guardian', 'migracion', 'oportunidad', 'tribu'] as const
export type OrigenCombate = (typeof ORIGENES_COMBATE)[number]

// Como termino un combate. Lo recibe `alTerminarCombate` de mundo/.
export type Desenlace = 'victoria' | 'huida' | 'domesticado'

export const TIPOS_CAUSA_MUERTE = ['hambre', 'sed', 'enfermedad', 'enemigo', 'clima'] as const
// La lista no trae una causa que no este en la union...
export const CAUSAS_SIN_SOBRA: (typeof TIPOS_CAUSA_MUERTE)[number] extends CausaMuerte['tipo'] ? true : never = true
// ...y si le falta una causa de la union, esta linea no compila.
export const CAUSAS_COMPLETAS: CausaMuerte['tipo'] extends (typeof TIPOS_CAUSA_MUERTE)[number] ? true : never = true

export type Fase =
  | { tipo: 'mapa' }
  | { tipo: 'combate'; enemigo: EnemigoId; vida: number; vidaMax: number; flechasDisparadas: number;
      origen: OrigenCombate }
  | { tipo: 'decision'; sendero?: SenderoId; lugar?: LugarId }
  | { tipo: 'oportunidad'; oportunidad: OportunidadId }
  | { tipo: 'muerto'; causa: CausaMuerte }

export interface EstadoAzar { mundo: number; texto: number }

export interface Jugador {
  vida: number; hambre: number; sed: number; energia: number; cordura: number
  // TENER un item es tener al menos una unidad aqui. Equipar NO lo saca del inventario: `equipo`
  // solo dice cual de los que se tienen esta puesto. Invariante: nada esta equipado con
  // cero unidades. Con el catalogo de hoy ningun item equipable se gasta, asi que no tiene caso real.
  inventario: Partial<Record<ItemId, number>>
  // Usos que le quedan a la unidad en uso de un item con `usos`. Ausente = al maximo del catalogo.
  usos: Partial<Record<ItemId, number>>
  equipo: Partial<Record<Ranura, ItemId>>
  enfermedades: EnfermedadId[]
  conceptos: ConceptoId[]
  hitos: HitoId[]
  conjuntosIdeados: ItemId[][]
  recetasAnotadas: RecetaId[]
  trofeos: TrofeoId[]
  seguidor?: { id: SeguidorId; reloj: number }
  bendiciones: { id: BendicionId; restan: number }[]
  tribu: { miembro: boolean; reputacion: number; jefe: boolean }
  mutaciones: MutacionId[]
}

export interface Casilla {
  terreno: Terreno
  especial?: 'mineral' | 'planta' | 'guardian'
  vista: boolean
  agotada: boolean
  // `avances` cuenta avances del mundo (uno cada dos turnos), no turnos.
  trampa?: { item: ItemId; avances: number; botin?: ItemId }
  huerto?: { crecimiento: number }
}

export type EstadoClima =
  | { estado: 'calma' }
  | { estado: 'aviso'; clima: ClimaId; duracion: number }
  | { estado: 'activo'; clima: ClimaId; restan: number }

export interface Mundo {
  bioma: BiomaId
  // El lugar al que se viajo. Es una etiqueta: no cambia al mover y se borra al cambiar de bioma.
  // Solo se escribe con `cambiarLugar` de comun.ts: la usan `viajar` (mundo/) y la tribu (combate/).
  lugar?: LugarId
  lado: number
  casillas: Casilla[]        // lado * lado, por filas: indice = y * lado + x
  posicion: { x: number; y: number }
  campamento?: { x: number; y: number; nivel: 1 | 2 | 3 }
  clima: EstadoClima
  migraciones: { x: number; y: number; enemigo: EnemigoId; restan: number }[]
}

export interface Partida {
  version: 1
  id: string
  turno: number              // la partida nace en el turno 1
  era: 1 | 2
  jugador: Jugador
  mundo: Mundo
  fase: Fase
  azar: EstadoAzar
  cronica: Suceso[]          // los ultimos 5 sucesos narrables
}

export interface Linaje {
  version: 1
  generacion: number
  puntos: number
  mutaciones: MutacionId[]
  arte: ArteId[]
  ultimaPartidaAcreditada?: string
}

// ---------------------------------------------------------------------------------------------
// Acciones
// ---------------------------------------------------------------------------------------------

export type Accion =
  | { tipo: 'mover'; direccion: Direccion }
  | { tipo: 'buscar' }
  | { tipo: 'descansar' }
  | { tipo: 'meditar' }
  | { tipo: 'ritual'; ofrenda: ItemId }
  | { tipo: 'viajar' }
  | { tipo: 'aprovechar' }
  | { tipo: 'atacar' }
  | { tipo: 'disparar' }
  | { tipo: 'cubrir' }
  | { tipo: 'huir' }
  | { tipo: 'domesticar' }
  | { tipo: 'ignorar' }
  | { tipo: 'idear'; items: ItemId[] }
  | { tipo: 'fabricar'; receta: RecetaId }
  | { tipo: 'consumir'; item: ItemId }
  // Con item: se pone en esa ranura (no_lo_tienes si no se tiene; no_es_equipo si no es equipo o
  // no es de esa ranura). Sin item: se quita lo que haya (no_lo_tienes si la ranura esta vacia).
  | { tipo: 'equipar'; ranura: Ranura; item?: ItemId }
  | { tipo: 'fundarCampamento' }
  | { tipo: 'mejorarCampamento' }
  | { tipo: 'colocarTrampa'; item: ItemId }
  | { tipo: 'recogerTrampa' }
  | { tipo: 'plantarHuerto' }
  | { tipo: 'cosechar' }
  | { tipo: 'donarTribu' }
  | { tipo: 'retarJefe' }

export type TipoAccion = Accion['tipo']

// Un solo texto por motivo, sin variantes.
export const MOTIVOS_RECHAZO = [
  'no_implementado',          // la pieza duena de la accion todavia es molde
  'fase_incorrecta',          // la accion no existe en la fase en que esta la partida
  'sin_energia',              // lo pone el despachador con costoDe
  'faltan_materiales',        // lo pone el despachador con costoDe, o fabricar por sus ingredientes
  'borde_del_mapa',
  'casilla_agotada',
  'sin_campamento',           // no hay campamento en este bioma
  'fuera_del_campamento',     // hay, pero no se esta en su casilla
  'campamento_existe',
  'campamento_al_maximo',
  'campamento_insuficiente',  // la receta pide un nivel mayor
  'conjunto_invalido',        // idear: de 1 a 3 tipos distintos, y tener al menos una unidad de cada uno
  'receta_no_anotada',
  'falta_herramienta',
  'era_incorrecta',           // la Forja solo se fabrica en la Era 1
  'no_lo_tienes',             // SOLO equipar. Consumir, ritual y colocarTrampa cuestan su parametro:
                              // no tenerlo lo rechaza el despachador con faltan_materiales
  'no_es_comestible',
  'no_es_equipo',
  'no_es_ofrenda',
  'no_es_trampa',
  'terreno_invalido',         // trampa o huerto en un terreno que no lo admite
  'casilla_ocupada',          // ya hay trampa, huerto o campamento
  'nada_que_recoger',
  'huerto_no_listo',
  'sin_arco',
  'no_domesticable',
  'enemigo_fuerte',           // domesticar pide al enemigo por debajo del umbral de vida
  'no_es_miembro',
  'ya_es_jefe',
  'reputacion_insuficiente',
  // comprarMutacion (fuera de aplicar)
  'puntos_insuficientes',
  'mutacion_ya_adquirida',
] as const
export type MotivoRechazo = (typeof MOTIVOS_RECHAZO)[number]

// ---------------------------------------------------------------------------------------------
// Sucesos: datos, nunca texto. `variante` es un crudo() de la corriente `texto`.
// ---------------------------------------------------------------------------------------------

export type Suceso =
  | { tipo: 'rechazo'; motivo: MotivoRechazo }
  // mapa y busqueda
  | { tipo: 'movio'; direccion: Direccion; terreno: Terreno; variante: number }
  | { tipo: 'busco_nada'; variante: number }
  | { tipo: 'encontro_comida'; hambre: number; variante: number }
  | { tipo: 'encontro_agua'; sed: number; variante: number }
  | { tipo: 'obtuvo'; item: ItemId; cantidad: number }
  | { tipo: 'odre_relleno'; cantidad: number }            // las unidades de agua turbia que se AGREGARON
  | { tipo: 'mino'; item: ItemId; cantidad: number }
  | { tipo: 'mineral_sin_herramienta'; herramienta: ItemId }
  | { tipo: 'hallazgo_raro'; item: ItemId; cantidad: number }
  | { tipo: 'avisto_lugar'; lugar: LugarId }
  | { tipo: 'avisto_sendero'; sendero: SenderoId }
  | { tipo: 'avisto_oportunidad'; oportunidad: OportunidadId }
  | { tipo: 'viajo_bioma'; bioma: BiomaId; variante: number }
  | { tipo: 'viajo_lugar'; lugar: LugarId; variante: number }
  | { tipo: 'ignoro' }
  // campamento, trampas, huerto
  | { tipo: 'campamento_fundado' }
  | { tipo: 'campamento_mejorado'; nivel: 2 | 3 }
  | { tipo: 'campamento_perdido' }
  | { tipo: 'trampa_colocada'; trampa: ItemId }
  | { tipo: 'trampa_capturo'; trampa: ItemId }             // cayo algo; todavia no se sabe que
  | { tipo: 'trampa_recogida'; trampa: ItemId; botin: ItemId; cantidad: number }
  | { tipo: 'huerto_plantado' }
  | { tipo: 'huerto_listo' }
  | { tipo: 'cosecho' }
  // clima y migraciones
  | { tipo: 'clima_aviso'; clima: ClimaId }
  | { tipo: 'clima_inicio'; clima: ClimaId }
  | { tipo: 'clima_fin'; clima: ClimaId }
  // A la intemperie (o fuera de la casilla del campamento): el golpe completo.
  | { tipo: 'clima_dano'; clima: ClimaId; vida: number; energia: number }
  // EN el campamento, cuando su nivel no alcanza a cubrir del todo: solo quita vida (main.py:770).
  | { tipo: 'clima_dano_leve'; clima: ClimaId; vida: number }
  | { tipo: 'clima_resguardo'; clima: ClimaId }
  | { tipo: 'migracion_aparecio'; enemigo: EnemigoId; x: number; y: number }
  | { tipo: 'migracion_se_fue'; enemigo: EnemigoId }
  // jugador
  // En la casilla del campamento. A la intemperie es otro suceso (main.py:316 contra :318).
  | { tipo: 'descanso'; nivel: 1 | 2 | 3; variante: number }
  | { tipo: 'descanso_intemperie'; variante: number }
  | { tipo: 'medito'; cordura: number }
  | { tipo: 'ritual'; bendicion: BendicionId; turnos: number }
  | { tipo: 'bendicion_termino'; bendicion: BendicionId }
  | { tipo: 'ideo'; recetas: RecetaId[] }                 // nunca vacia
  | { tipo: 'ideo_nada' }                                 // el conjunto no dio ninguna receta nueva
  | { tipo: 'recetas_reveladas'; concepto: ConceptoId; recetas: RecetaId[] }
  | { tipo: 'fabrico'; receta: RecetaId; variante: number }
  | { tipo: 'consumio'; item: ItemId }
  | { tipo: 'equipo'; ranura: Ranura; item: ItemId }
  | { tipo: 'desequipo'; ranura: Ranura }                 // equipar sin item: se quito lo que habia
  | { tipo: 'item_roto'; item: ItemId }                   // se le acabaron los usos a una unidad
  | { tipo: 'concepto'; concepto: ConceptoId }
  | { tipo: 'era'; era: 2; variante: number }
  | { tipo: 'contrajo'; enfermedad: EnfermedadId }
  | { tipo: 'curo'; enfermedad: EnfermedadId }
  | { tipo: 'dano_enfermedad'; enfermedad: EnfermedadId; vida: number }
  | { tipo: 'hambre_dano'; vida: number }
  | { tipo: 'sed_dano'; vida: number }
  | { tipo: 'hambre_baja'; variante: number }
  | { tipo: 'sed_baja'; variante: number }
  | { tipo: 'nota_cronica'; variante: number }
  | { tipo: 'seguidor_produjo'; seguidor: SeguidorId; item: ItemId; cantidad: number }
  | { tipo: 'murio'; causa: CausaMuerte }                 // lo agrega el despachador
  // combate, tribu y oportunidades. `combate_inicio` lo emite quien llama a `abrirCombate`.
  | { tipo: 'combate_inicio'; enemigo: EnemigoId; origen: OrigenCombate; variante: number }
  | { tipo: 'golpeo'; enemigo: EnemigoId; dano: number }
  | { tipo: 'disparo'; enemigo: EnemigoId; dano: number }
  | { tipo: 'recibio_golpe'; enemigo: EnemigoId; dano: number }
  | { tipo: 'se_cubrio'; enemigo: EnemigoId; dano: number }
  | { tipo: 'vencio'; enemigo: EnemigoId; variante: number }
  | { tipo: 'huyo'; enemigo: EnemigoId; variante: number }
  | { tipo: 'huida_fallida'; enemigo: EnemigoId; dano: number }
  | { tipo: 'flechas_recuperadas'; cantidad: number }
  | { tipo: 'trofeo'; trofeo: TrofeoId }
  | { tipo: 'domestico'; enemigo: EnemigoId; seguidor: SeguidorId }
  | { tipo: 'seguidor_nuevo'; seguidor: SeguidorId }
  | { tipo: 'cazador_se_fue' }
  | { tipo: 'oportunidad_aprovechada'; oportunidad: OportunidadId }
  | { tipo: 'tribu_union' }
  | { tipo: 'emboscada'; enemigo: EnemigoId }
  | { tipo: 'tribu_donacion'; reputacion: number }        // la reputacion NUEVA, ya sumada (main.py:406)
  | { tipo: 'reto_jefe' }
  | { tipo: 'es_jefe' }

export type TipoSuceso = Suceso['tipo']

// Todos los tipos de suceso, para que Textos y las pruebas los recorran. El compilador exige que
// la lista este completa (ver SUCESOS_COMPLETOS abajo).
export const TIPOS_SUCESO = [
  'rechazo', 'movio', 'busco_nada', 'encontro_comida', 'encontro_agua', 'obtuvo', 'odre_relleno',
  'mino', 'mineral_sin_herramienta', 'hallazgo_raro', 'avisto_lugar', 'avisto_sendero',
  'avisto_oportunidad', 'viajo_bioma', 'viajo_lugar', 'ignoro', 'campamento_fundado',
  'campamento_mejorado', 'campamento_perdido', 'trampa_colocada', 'trampa_capturo',
  'trampa_recogida', 'huerto_plantado', 'huerto_listo', 'cosecho', 'clima_aviso', 'clima_inicio',
  'clima_fin', 'clima_dano', 'clima_dano_leve', 'clima_resguardo', 'migracion_aparecio', 'migracion_se_fue',
  'descanso', 'descanso_intemperie', 'medito', 'ritual', 'bendicion_termino', 'ideo', 'ideo_nada', 'recetas_reveladas', 'fabrico',
  'consumio', 'equipo', 'desequipo', 'item_roto', 'concepto', 'era', 'contrajo', 'curo', 'dano_enfermedad',
  'hambre_dano', 'sed_dano', 'hambre_baja', 'sed_baja', 'nota_cronica', 'seguidor_produjo',
  'murio', 'combate_inicio', 'golpeo', 'disparo', 'recibio_golpe', 'se_cubrio', 'vencio', 'huyo',
  'huida_fallida', 'flechas_recuperadas', 'trofeo', 'domestico', 'seguidor_nuevo',
  'cazador_se_fue', 'oportunidad_aprovechada', 'tribu_union', 'emboscada', 'tribu_donacion',
  'reto_jefe', 'es_jefe',
] as const satisfies readonly TipoSuceso[]
// Si a TIPOS_SUCESO le falta un tipo de la union, esta linea no compila.
export const SUCESOS_COMPLETOS: TipoSuceso extends (typeof TIPOS_SUCESO)[number] ? true : never = true

// Los que entran a la cronica (los que el prototipo narraba, core/player.py:466, main.py:736-807).
export const SUCESOS_NARRABLES: readonly TipoSuceso[] = [
  'movio', 'busco_nada', 'encontro_comida', 'encontro_agua', 'viajo_bioma', 'viajo_lugar',
  'vencio', 'huyo', 'descanso', 'descanso_intemperie', 'fabrico', 'hambre_baja', 'sed_baja', 'era', 'nota_cronica',
]

// De que clase es cada campo de cada suceso, para que Textos sepa con que seccion traducirlo y
// pueda comprobar los parametros de sus textos sin copiar esta tabla. El compilador exige que
// tenga exactamente los campos de la union `Suceso` (en los sucesos SIN campos no detecta uno de
// mas: ahi va `{}` y se revisa a ojo).
//   'numero'      se pinta tal cual
//   'variante'    no se pinta: elige la redaccion
//   una seccion   el campo es un id y se traduce con esa seccion de los textos ('item', 'enemigo'...)
//   'lista:receta' una lista de ids de esa seccion; se pintan los nombres separados por coma
//   'causa'       el objeto CausaMuerte: se usa el texto `causa.<tipo>`, con su parametro si lo trae
export type ClaseCampo =
  | 'numero' | 'variante' | 'causa' | 'lista:receta'
  | 'item' | 'receta' | 'enemigo' | 'bioma' | 'lugar' | 'sendero' | 'clima' | 'oportunidad'
  | 'enfermedad' | 'concepto' | 'trofeo' | 'seguidor' | 'bendicion' | 'terreno' | 'ranura'
  | 'direccion' | 'rechazo' | 'origen'
type CamposDe<T extends TipoSuceso> = Exclude<keyof Extract<Suceso, { tipo: T }>, 'tipo'>
export const CAMPOS_SUCESO: { [T in TipoSuceso]: Record<CamposDe<T>, ClaseCampo> } = {
  rechazo: { motivo: 'rechazo' },
  movio: { direccion: 'direccion', terreno: 'terreno', variante: 'variante' },
  busco_nada: { variante: 'variante' },
  encontro_comida: { hambre: 'numero', variante: 'variante' },
  encontro_agua: { sed: 'numero', variante: 'variante' },
  obtuvo: { item: 'item', cantidad: 'numero' },
  odre_relleno: { cantidad: 'numero' },
  mino: { item: 'item', cantidad: 'numero' },
  mineral_sin_herramienta: { herramienta: 'item' },
  hallazgo_raro: { item: 'item', cantidad: 'numero' },
  avisto_lugar: { lugar: 'lugar' },
  avisto_sendero: { sendero: 'sendero' },
  avisto_oportunidad: { oportunidad: 'oportunidad' },
  viajo_bioma: { bioma: 'bioma', variante: 'variante' },
  viajo_lugar: { lugar: 'lugar', variante: 'variante' },
  ignoro: {},
  campamento_fundado: {},
  campamento_mejorado: { nivel: 'numero' },
  campamento_perdido: {},
  trampa_colocada: { trampa: 'item' },
  trampa_capturo: { trampa: 'item' },
  trampa_recogida: { trampa: 'item', botin: 'item', cantidad: 'numero' },
  huerto_plantado: {},
  huerto_listo: {},
  cosecho: {},
  clima_aviso: { clima: 'clima' },
  clima_inicio: { clima: 'clima' },
  clima_fin: { clima: 'clima' },
  clima_dano: { clima: 'clima', vida: 'numero', energia: 'numero' },
  clima_dano_leve: { clima: 'clima', vida: 'numero' },
  clima_resguardo: { clima: 'clima' },
  migracion_aparecio: { enemigo: 'enemigo', x: 'numero', y: 'numero' },
  migracion_se_fue: { enemigo: 'enemigo' },
  descanso: { nivel: 'numero', variante: 'variante' },
  descanso_intemperie: { variante: 'variante' },
  medito: { cordura: 'numero' },
  ritual: { bendicion: 'bendicion', turnos: 'numero' },
  bendicion_termino: { bendicion: 'bendicion' },
  ideo: { recetas: 'lista:receta' },
  ideo_nada: {},
  recetas_reveladas: { concepto: 'concepto', recetas: 'lista:receta' },
  fabrico: { receta: 'receta', variante: 'variante' },
  consumio: { item: 'item' },
  equipo: { ranura: 'ranura', item: 'item' },
  desequipo: { ranura: 'ranura' },
  item_roto: { item: 'item' },
  concepto: { concepto: 'concepto' },
  era: { era: 'numero', variante: 'variante' },
  contrajo: { enfermedad: 'enfermedad' },
  curo: { enfermedad: 'enfermedad' },
  dano_enfermedad: { enfermedad: 'enfermedad', vida: 'numero' },
  hambre_dano: { vida: 'numero' },
  sed_dano: { vida: 'numero' },
  hambre_baja: { variante: 'variante' },
  sed_baja: { variante: 'variante' },
  nota_cronica: { variante: 'variante' },
  seguidor_produjo: { seguidor: 'seguidor', item: 'item', cantidad: 'numero' },
  murio: { causa: 'causa' },
  combate_inicio: { enemigo: 'enemigo', origen: 'origen', variante: 'variante' },
  golpeo: { enemigo: 'enemigo', dano: 'numero' },
  disparo: { enemigo: 'enemigo', dano: 'numero' },
  recibio_golpe: { enemigo: 'enemigo', dano: 'numero' },
  se_cubrio: { enemigo: 'enemigo', dano: 'numero' },
  vencio: { enemigo: 'enemigo', variante: 'variante' },
  huyo: { enemigo: 'enemigo', variante: 'variante' },
  huida_fallida: { enemigo: 'enemigo', dano: 'numero' },
  flechas_recuperadas: { cantidad: 'numero' },
  trofeo: { trofeo: 'trofeo' },
  domestico: { enemigo: 'enemigo', seguidor: 'seguidor' },
  seguidor_nuevo: { seguidor: 'seguidor' },
  cazador_se_fue: {},
  oportunidad_aprovechada: { oportunidad: 'oportunidad' },
  tribu_union: {},
  emboscada: { enemigo: 'enemigo' },
  tribu_donacion: { reputacion: 'numero' },
  reto_jefe: {},
  es_jefe: {},
}

export interface Resultado { partida: Partida; sucesos: Suceso[] }

// ---------------------------------------------------------------------------------------------
// El azar (seccion 4)
// ---------------------------------------------------------------------------------------------

export interface Azar {
  entero(min: number, max: number): number   // los dos incluidos
  prob(p: number): boolean
  elegir<T>(opciones: readonly T[]): T
  crudo(): number                            // entero de 32 bits sin reducir
}
export interface Azares { mundo: Azar; texto: Azar }

// ---------------------------------------------------------------------------------------------
// El molde de cada pieza (seccion 9)
// ---------------------------------------------------------------------------------------------

// Un manejador NUNCA rechaza: todo lo que puede impedir la jugada lo revisa `validar` antes de
// que el despachador cobre. Si un manejador devuelve un suceso `rechazo`, el despachador truena.
export type Manejador = (partida: Partida, accion: Accion, azar: Azares) => Resultado

// Lo que cuesta una accion en un estado dado. No incluye el peso del equipo (paso 1 del turno).
export interface Costo {
  hambre: number; sed: number; energia: number
  items: { item: ItemId; cantidad: number }[]
}

// ---------------------------------------------------------------------------------------------
// Catalogo (seccion 5)
// ---------------------------------------------------------------------------------------------

export interface Consumo {
  hambre?: number; sed?: number; vida?: number; energia?: number; cordura?: number
  cura?: EnfermedadId[]
  riesgo?: { enfermedad: EnfermedadId; prob: number }
}

export interface Item {
  id: ItemId
  consumo?: Consumo
  equipo?: { ranura: Ranura; dano?: number; defensa?: number; busqueda?: number;
             energiaPorTurno?: number; abriga?: boolean }
  pasivo?: Partial<Derivadas>
  usos?: number
  contenedor?: { item: ItemId; capacidad: number }
  sinUso?: true
}

export interface Enemigo {
  id: EnemigoId
  dano: number; vida: number
  botin: { item: ItemId; min: number; max: number }[]
  contagia?: { enfermedad: EnfermedadId; prob: number }
  trofeo?: TrofeoId
  seguidor?: SeguidorId
}

export interface Seguidor {
  id: SeguidorId
  bono?: Partial<Derivadas>
  produce?: { item: ItemId; cantidad: number; cadaTurnos: number }
}

export interface PesosBusqueda {
  enemigo: number; lugar: number; sendero: number; oportunidad: number
  mineral: number; comida: number; agua: number; nada: number
}
// El orden en que se recorren los pesos al tirar. Es el del tipo.
export const ORDEN_BUSQUEDA = [
  'enemigo', 'lugar', 'sendero', 'oportunidad', 'mineral', 'comida', 'agua', 'nada',
] as const satisfies readonly (keyof PesosBusqueda)[]

export interface Bioma {
  id: BiomaId
  inicial?: true
  frio: boolean
  // Porcentajes EXACTOS de cada terreno al generar el mapa; el resto es llanura. Ya traen la
  // conversion de `roll < n` del prototipo (core/world.py:168-176).
  terreno: { agua: number; bosque: number; montana: number }
  busqueda: PesosBusqueda            // enteros que suman 100
  enemigos: EnemigoId[]; plantas: ItemId[]; lugares: LugarId[]
  senderos: { id: SenderoId; destino: BiomaId }[]
  climas: ClimaId[]
  mineral: ItemId; hallazgoRaro: ItemId
}

export interface Trampa {
  item: ItemId
  terreno: Terreno[]
  avancesMinimos: number             // avances del mundo, uno cada dos turnos
  prob: number                       // en cada avance: primero sube `avances`; si ya llego al minimo
                                     // y no hay presa, se tira (el avance 10 ya tira, core/world.py:278-282)
  botin: ItemId[]                    // cae uno, elegido al azar
  cantidad: number                   // unidades que se recogen. Al recoger, la trampa se pierde
}

export interface Receta {
  id: RecetaId
  ingredientes: { item: ItemId; cantidad: number; alternativas?: ItemId[] }[]
  herramientas?: { cualquiera: ItemId[] }[]
  concepto?: ConceptoId
  campamento?: 1 | 2 | 3
  produce: { item: ItemId; cantidad: number }[]
  efecto?: { tipo: 'avanzarEra' }
  hito?: HitoId
}

export interface Clima { id: ClimaId; duracionMin: number; duracionMax: number }

export interface Oportunidad {
  id: OportunidadId
  energia: number                                           // costo
  items?: { item: ItemId; cantidad: number }[]              // costo en items
  botin?: { item: ItemId; min: number; max: number }[]
  sube?: { hambre?: number; sed?: number }
  riesgo?: { enfermedad: EnfermedadId; prob: number }
  especial?: 'tribu' | 'seguidor'
}

export interface Mutacion {
  id: MutacionId
  costo: number
  efecto?: Partial<Derivadas>
  inmunidad?: EnfermedadId
}

export interface Enfermedad {
  id: EnfermedadId
  porTurno: { vida?: number; hambre?: number; sed?: number; energia?: number }
}

export interface Bendicion {
  id: BendicionId
  bono: Partial<Derivadas>
  turnos: number
  ofrenda?: ItemId                   // sin ofrenda: nada la otorga todavia
}

export interface Concepto {
  id: ConceptoId
  inicial?: true
  hitos?: HitoId[]                   // basta con uno
}
