import type { Bioma, BiomaId, Clima, ClimaId, PesosBusqueda } from '../tipos'

// core/world.py:3-66 y :125-137.
//
// `busqueda`: las bandas del prototipo en el orden en que el codigo las recorre (enemigo, lugar,
// oportunidad 8, mineral, comida, agua), SIN el +15 de la postura, cortadas al llegar a 100; lo
// que sobra es `nada`. De la banda `lugar`, la parte entera de su cuarta parte va a `sendero`.
//
// `terreno`: porcentajes exactos. agua = water_chance - 1 (`roll < n` da n-1), bosque = 15
// (14 en el Erial, donde water_chance es 0), montana = mineral_chance.

const p = (enemigo: number, lugar: number, sendero: number, mineral: number, comida: number,
           agua: number, nada: number): PesosBusqueda =>
  ({ enemigo, lugar, sendero, oportunidad: 8, mineral, comida, agua, nada })

const LISTA: Bioma[] = [
  {
    id: 'selva_tropical', inicial: true, frio: false,
    terreno: { agua: 34, bosque: 15, montana: 10 },
    busqueda: p(20, 9, 3, 10, 45, 5, 0),
    enemigos: ['jaguar', 'anaconda', 'rana_dardo'],
    plantas: ['bejuco_guaco'],
    lugares: ['cenote_antiguo', 'arbol_milenario', 'cascada_selva', 'rio_fangoso'],
    senderos: [{ id: 'selva_a_sabana', destino: 'sabana' }],
    climas: ['lluvia_torrencial'], mineral: 'pedernal', hallazgoRaro: 'pepita_oro',
  },
  {
    id: 'sabana', inicial: true, frio: false,
    terreno: { agua: 14, bosque: 15, montana: 10 },
    busqueda: p(25, 9, 3, 10, 30, 15, 0),
    enemigos: ['leon_salvaje', 'hiena_moteada', 'mamba_negra'],
    plantas: ['eucalipto'],
    lugares: ['baobab_gigante', 'arroyo_seco', 'llanura_alta', 'oasis_menor'],
    senderos: [
      { id: 'sabana_a_selva', destino: 'selva_tropical' }, { id: 'sabana_a_pradera', destino: 'pradera' },
      { id: 'sabana_a_desierto', destino: 'desierto' }, { id: 'sabana_a_pantano', destino: 'pantano_manglar' },
    ],
    climas: ['sequia_extrema'], mineral: 'pedernal', hallazgoRaro: 'arena',
  },
  {
    id: 'pradera', inicial: true, frio: false,
    terreno: { agua: 19, bosque: 15, montana: 8 },
    busqueda: p(10, 9, 3, 8, 30, 20, 12),
    enemigos: ['bufalo_solitario', 'perro_salvaje', 'serpiente_cascabel'],
    plantas: ['calendula', 'milenrama'],
    lugares: ['lago_sereno', 'colina_viento', 'madriguera_oculta', 'arroyo_abierto', 'circulo_piedras'],
    senderos: [
      { id: 'pradera_a_sabana', destino: 'sabana' }, { id: 'pradera_a_bosque', destino: 'bosque_templado' },
      { id: 'pradera_a_matorral', destino: 'matorral' },
    ],
    climas: ['tormenta_electrica'], mineral: 'pedernal', hallazgoRaro: 'arena',
  },
  {
    id: 'desierto', frio: false,
    terreno: { agua: 4, bosque: 15, montana: 15 },
    busqueda: p(25, 12, 3, 15, 10, 5, 22),
    enemigos: ['escorpion_gigante', 'coyote', 'cobra_real'],
    plantas: ['ajenjo', 'cactus_curativo'],
    lugares: ['oasis_profundo', 'canon_rocoso', 'cueva_lugubre', 'mesa_elevada', 'esqueleto_gigante'],
    senderos: [
      { id: 'desierto_a_sabana', destino: 'sabana' }, { id: 'desierto_a_matorral', destino: 'matorral' },
      { id: 'desierto_a_erial', destino: 'erial_volcanico' },
    ],
    climas: ['tormenta_arena'], mineral: 'pedernal', hallazgoRaro: 'obsidiana',
  },
  {
    id: 'taiga', frio: true,
    terreno: { agua: 19, bosque: 15, montana: 20 },
    busqueda: p(15, 9, 3, 20, 25, 20, 0),
    enemigos: ['alce_enojado', 'lobo_gris', 'oso_pardo'],
    plantas: ['musgo_reno', 'raiz_fuerte'],
    lugares: ['claro_coniferas', 'lago_taiga', 'cueva_rocosa', 'rio_frio'],
    senderos: [
      { id: 'taiga_a_tundra', destino: 'tundra' }, { id: 'taiga_a_bosque', destino: 'bosque_templado' },
      { id: 'taiga_a_picos', destino: 'picos_alpinos' },
    ],
    climas: ['ventisca_nieve'], mineral: 'carbon', hallazgoRaro: 'arena',
  },
  {
    id: 'matorral', inicial: true, frio: false,
    terreno: { agua: 9, bosque: 15, montana: 12 },
    busqueda: p(18, 9, 3, 12, 15, 10, 25),
    enemigos: ['lince', 'jabali_salvaje', 'vibora'],
    plantas: ['ajenjo', 'salvia'],
    lugares: ['barranco_espinoso', 'zarza_mayor', 'cueva_polvorienta', 'lecho_roca'],
    senderos: [
      { id: 'matorral_a_pradera', destino: 'pradera' }, { id: 'matorral_a_desierto', destino: 'desierto' },
    ],
    climas: ['incendio_forestal'], mineral: 'pedernal', hallazgoRaro: 'arena',
  },
  {
    id: 'bosque_templado', inicial: true, frio: false,
    terreno: { agua: 24, bosque: 15, montana: 15 },
    busqueda: p(12, 12, 3, 15, 30, 20, 0),
    enemigos: ['oso_negro', 'jabali', 'lobo_solitario'],
    plantas: ['milenrama', 'calendula'],
    lugares: ['arroyo_fresco', 'cueva_oso', 'claro_iluminado', 'roble_anciano'],
    senderos: [
      { id: 'bosque_a_pradera', destino: 'pradera' }, { id: 'bosque_a_taiga', destino: 'taiga' },
    ],
    climas: ['niebla_densa'], mineral: 'pedernal', hallazgoRaro: 'arcilla',
  },
  {
    id: 'tundra', frio: true,
    terreno: { agua: 14, bosque: 15, montana: 15 },
    busqueda: p(20, 12, 3, 15, 5, 15, 22),
    enemigos: ['lobo_artico', 'oso_polar', 'zorro_artico'],
    plantas: ['liquen_artico', 'musgo_reno'],
    lugares: ['cueva_hielo', 'lago_congelado', 'refugio_piedra', 'coto_caza_polar'],
    senderos: [
      { id: 'tundra_a_taiga', destino: 'taiga' }, { id: 'tundra_a_picos', destino: 'picos_alpinos' },
    ],
    climas: ['tormenta_polar'], mineral: 'pedernal', hallazgoRaro: 'arena',
  },
  {
    id: 'pantano_manglar', frio: false,
    terreno: { agua: 14, bosque: 15, montana: 15 },
    busqueda: p(30, 8, 2, 15, 20, 15, 2),
    enemigos: ['cocodrilo', 'anaconda_demonio', 'enjambre_mosquitos'],
    plantas: ['loto_agua', 'bejuco_venenoso'],
    lugares: ['aguas_estancadas', 'arbol_podrido', 'cenagal', 'cabana_abandonada'],
    senderos: [
      { id: 'pantano_a_sabana', destino: 'sabana' }, { id: 'pantano_a_bosque', destino: 'bosque_templado' },
    ],
    climas: ['lluvia_acida'], mineral: 'arcilla', hallazgoRaro: 'arcilla',
  },
  {
    id: 'erial_volcanico', frio: false,
    terreno: { agua: 0, bosque: 14, montana: 43 },
    busqueda: p(35, 9, 3, 43, 2, 0, 0),
    enemigos: ['arana_camello', 'escorpion_rey'],
    plantas: ['raiz_quemada'],
    lugares: ['rio_lava', 'crater_humeante', 'geiser', 'paramo_ceniza'],
    senderos: [{ id: 'erial_a_desierto', destino: 'desierto' }],
    climas: ['lluvia_ceniza'], mineral: 'carbon', hallazgoRaro: 'obsidiana',
  },
  {
    // `frio` sustituye a la lista ["Tundra", "Taiga"] de main.py:747, que dejaba fuera a este.
    id: 'picos_alpinos', frio: true,
    terreno: { agua: 9, bosque: 15, montana: 20 },
    busqueda: p(20, 12, 3, 20, 5, 10, 22),
    enemigos: ['oso_pardo_feroz', 'condor_gigante', 'leopardo_nieves'],
    plantas: ['flor_nieve'],
    lugares: ['cima_nevada', 'borde_acantilado', 'cueva_helada', 'nido_condor'],
    senderos: [
      { id: 'picos_a_taiga', destino: 'taiga' }, { id: 'picos_a_tundra', destino: 'tundra' },
    ],
    climas: ['ventisca_hielo'], mineral: 'pedernal', hallazgoRaro: 'pedazo_hielo',
  },
]

export const BIOMA = Object.fromEntries(LISTA.map((b) => [b.id, b])) as Record<BiomaId, Bioma>
export const LISTA_BIOMAS: readonly Bioma[] = LISTA

const c = (id: ClimaId, duracionMin: number, duracionMax: number): Clima => ({ id, duracionMin, duracionMax })
const CLIMAS_LISTA: Clima[] = [
  c('lluvia_torrencial', 2, 4), c('sequia_extrema', 3, 5), c('tormenta_electrica', 1, 2),
  c('tormenta_arena', 2, 4), c('ventisca_nieve', 2, 3), c('incendio_forestal', 1, 3),
  c('niebla_densa', 2, 4), c('tormenta_polar', 3, 5), c('lluvia_acida', 2, 3),
  c('lluvia_ceniza', 2, 4), c('ventisca_hielo', 2, 4),
]
export const CLIMA = Object.fromEntries(CLIMAS_LISTA.map((x) => [x.id, x])) as Record<ClimaId, Clima>
