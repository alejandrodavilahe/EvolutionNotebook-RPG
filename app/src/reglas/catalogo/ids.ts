// Todos los ids del juego. Un id es ASCII con la forma ^[a-z0-9_]+$ y no cambia nunca:
// el nombre visible vive en los textos. Este archivo es de quien orquesta; si falta un id, se pide.

export const ITEMS = [
  // materiales
  'fibra', 'huesos', 'piel', 'piel_escamosa', 'piel_invierno', 'grasa', 'veneno',
  'colmillo', 'cuerno', 'caparazon',
  'pedernal', 'piedra', 'carbon', 'arcilla', 'arena', 'obsidiana', 'pepita_oro', 'pedazo_hielo',
  // comida y agua
  'miel', 'carne_cruda', 'carne_blanca', 'carne_dura', 'carne_asada', 'pescado', 'cosecha_huerto',
  'agua_turbia', 'agua_limpia',
  // plantas
  'bejuco_guaco', 'eucalipto', 'calendula', 'milenrama', 'ajenjo', 'musgo_reno',
  'cactus_curativo', 'raiz_fuerte', 'salvia', 'liquen_artico', 'loto_agua', 'bejuco_venenoso',
  'raiz_quemada', 'flor_nieve',
  // fabricados
  'cuchillo_oseo', 'lanza_caza', 'hacha_primitiva', 'pico_hueso', 'cuchillo_pedernal',
  'lanza_obsidiana', 'lanza_piedra', 'arco_primitivo', 'flecha',
  'odre', 'filtro_grava', 'filtro_ceramico', 'filtro_purificador',
  'mochila_cuero', 'abrigo_basico', 'abrigo_invierno', 'peto_escamoso', 'casco_hueso', 'botas_piel',
  'cataplasma_hematica', 'antidoto_guaco', 'antidoto_escorpion', 'infusion_eucalipto',
  'pasta_disenteria', 'te_calendula', 'unguento_termico',
  'correa_cuero', 'huerto_piedra', 'soga_fibra', 'antorcha', 'cuenco_barro', 'cuenco_ceramica',
  'caldo_fortificante', 'guiso_miel',
  'trampa_lazo', 'trampa_fosa', 'nasa_pesca', 'totem_piedra', 'ofrenda_lobo', 'ofrenda_bufalo',
] as const
export type ItemId = (typeof ITEMS)[number]

export const RECETAS = [
  'cuchillo_oseo', 'lanza_caza', 'hacha_primitiva', 'pico_hueso', 'cuchillo_pedernal',
  'lanza_obsidiana', 'odre', 'filtro_grava', 'filtro_ceramico', 'filtro_purificador',
  'mochila_cuero', 'abrigo_basico', 'peto_escamoso', 'casco_hueso', 'botas_piel', 'trampa_lazo',
  'abrigo_invierno', 'cataplasma_hematica', 'antidoto_guaco', 'antidoto_escorpion',
  'infusion_eucalipto', 'pasta_disenteria', 'te_calendula', 'unguento_termico', 'correa_cuero',
  'huerto_piedra', 'soga_fibra', 'antorcha', 'lanza_piedra', 'arco_primitivo', 'flecha_madera',
  'flecha_piedra', 'cuenco_barro', 'cuenco_ceramica', 'caldo_fortificante', 'guiso_miel',
  'trampa_fosa', 'nasa_pesca', 'totem_piedra', 'ofrenda_lobo', 'ofrenda_bufalo', 'forja_piedra',
  // nuevas: toda conversion de items es receta (contrato, seccion 2)
  'cocinar_carne', 'hervir_agua', 'filtrar_agua_grava', 'filtrar_agua',
] as const
export type RecetaId = (typeof RECETAS)[number]

export const ENEMIGOS = [
  'jaguar', 'anaconda', 'rana_dardo',
  'leon_salvaje', 'hiena_moteada', 'mamba_negra',
  'bufalo_solitario', 'perro_salvaje', 'serpiente_cascabel',
  'escorpion_gigante', 'coyote', 'cobra_real',
  'alce_enojado', 'lobo_gris', 'oso_pardo',
  'lince', 'jabali_salvaje', 'vibora',
  'oso_negro', 'jabali', 'lobo_solitario',
  'lobo_artico', 'oso_polar', 'zorro_artico',
  'cocodrilo', 'anaconda_demonio', 'enjambre_mosquitos',
  'arana_camello', 'escorpion_rey',
  'oso_pardo_feroz', 'condor_gigante', 'leopardo_nieves',
  // los que el prototipo escribia fuera de la tabla
  'guardian_zona', 'jefe_tribal', 'guerrero_canibal', 'mamut', 'manada_bufalo',
] as const
export type EnemigoId = (typeof ENEMIGOS)[number]

export const BIOMAS = [
  'selva_tropical', 'sabana', 'pradera', 'desierto', 'taiga', 'matorral', 'bosque_templado',
  'tundra', 'pantano_manglar', 'erial_volcanico', 'picos_alpinos',
] as const
export type BiomaId = (typeof BIOMAS)[number]

export const LUGARES = [
  'cenote_antiguo', 'arbol_milenario', 'cascada_selva', 'rio_fangoso',
  'baobab_gigante', 'arroyo_seco', 'llanura_alta', 'oasis_menor',
  'lago_sereno', 'colina_viento', 'madriguera_oculta', 'arroyo_abierto', 'circulo_piedras',
  'oasis_profundo', 'canon_rocoso', 'cueva_lugubre', 'mesa_elevada', 'esqueleto_gigante',
  'claro_coniferas', 'lago_taiga', 'cueva_rocosa', 'rio_frio',
  'barranco_espinoso', 'zarza_mayor', 'cueva_polvorienta', 'lecho_roca',
  'arroyo_fresco', 'cueva_oso', 'claro_iluminado', 'roble_anciano',
  'cueva_hielo', 'lago_congelado', 'refugio_piedra', 'coto_caza_polar',
  'aguas_estancadas', 'arbol_podrido', 'cenagal', 'cabana_abandonada',
  'rio_lava', 'crater_humeante', 'geiser', 'paramo_ceniza',
  'cima_nevada', 'borde_acantilado', 'cueva_helada', 'nido_condor',
  // el que da la tribu, no sale de buscar
  'asentamiento_tribal',
] as const
export type LugarId = (typeof LUGARES)[number]

export const SENDEROS = [
  'selva_a_sabana',
  'sabana_a_selva', 'sabana_a_pradera', 'sabana_a_desierto', 'sabana_a_pantano',
  'pradera_a_sabana', 'pradera_a_bosque', 'pradera_a_matorral',
  'desierto_a_sabana', 'desierto_a_matorral', 'desierto_a_erial',
  'taiga_a_tundra', 'taiga_a_bosque', 'taiga_a_picos',
  'matorral_a_pradera', 'matorral_a_desierto',
  'bosque_a_pradera', 'bosque_a_taiga',
  'tundra_a_taiga', 'tundra_a_picos',
  'pantano_a_sabana', 'pantano_a_bosque',
  'erial_a_desierto',
  'picos_a_taiga', 'picos_a_tundra',
] as const
export type SenderoId = (typeof SENDEROS)[number]

export const CLIMAS = [
  'lluvia_torrencial', 'sequia_extrema', 'tormenta_electrica', 'tormenta_arena', 'ventisca_nieve',
  'incendio_forestal', 'niebla_densa', 'tormenta_polar', 'lluvia_acida', 'lluvia_ceniza',
  'ventisca_hielo',
] as const
export type ClimaId = (typeof CLIMAS)[number]

export const OPORTUNIDADES = [
  'restos_frescos', 'arbol_frutal', 'humo_horizonte', 'cazador_herido', 'ruinas_campamento',
  'colmena_silvestre',
] as const
export type OportunidadId = (typeof OPORTUNIDADES)[number]

// El orden es el orden en que hacen dano en el turno (contrato, seccion 7, paso 4).
export const ENFERMEDADES = ['envenenamiento', 'infeccion', 'disenteria', 'hipotermia'] as const
export type EnfermedadId = (typeof ENFERMEDADES)[number]

export const CONCEPTOS = [
  'recoleccion_basica', 'manejo_fuego', 'trampeo', 'curacion', 'espiritualidad',
] as const
export type ConceptoId = (typeof CONCEPTOS)[number]

export const HITOS = [
  'tuvo_campamento', 'fabrico_trampa_lazo', 'fabrico_cataplasma', 'medito', 'fue_jefe',
  'llego_era_2',
] as const
export type HitoId = (typeof HITOS)[number]

export const TROFEOS = ['lobo', 'jaguar', 'bufalo', 'mamut', 'oso', 'jefe_tribal'] as const
export type TrofeoId = (typeof TROFEOS)[number]

export const SEGUIDORES = [
  'perro_salvaje', 'lobo', 'zorro', 'lince', 'bufalo', 'cazador_leal',
] as const
export type SeguidorId = (typeof SEGUIDORES)[number]

export const BENDICIONES = ['lobo', 'bufalo', 'aguila'] as const
export type BendicionId = (typeof BENDICIONES)[number]

export const MUTACIONES = [
  'metabolismo', 'piel_gruesa', 'brazos_gorila', 'ojos_buho', 'anticuerpos',
] as const
export type MutacionId = (typeof MUTACIONES)[number]

export const ARTES = ['fuego', 'mano', 'jefe'] as const
export type ArteId = (typeof ARTES)[number]

export const TERRENOS = ['llanura', 'agua', 'bosque', 'montana'] as const
export const RANURAS = ['cabeza', 'cuerpo', 'pies', 'arma'] as const
export const DIRECCIONES = ['norte', 'sur', 'este', 'oeste'] as const
