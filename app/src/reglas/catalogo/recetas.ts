import type { ItemId, Receta, RecetaId } from '../tipos'

// Las 42 recetas del prototipo (core/player.py:3-46) mas las cuatro conversiones que eran botones
// sueltos (cocinar, hervir, filtrar). Cantidades del prototipo.

type Ing = [ItemId, number]
const ing = (...pares: Ing[]) => pares.map(([item, cantidad]) => ({ item, cantidad }))
const da = (item: ItemId, cantidad = 1) => [{ item, cantidad }]
// Con `cualquiera` se usa la primera de la lista que se tenga.
const CUENCO = [{ cualquiera: ['cuenco_barro', 'cuenco_ceramica'] as ItemId[] }]

const LISTA: Receta[] = [
  { id: 'cuchillo_oseo', ingredientes: ing(['huesos', 1], ['fibra', 1]), produce: da('cuchillo_oseo') },
  { id: 'lanza_caza', ingredientes: ing(['huesos', 2], ['fibra', 2]), produce: da('lanza_caza') },
  { id: 'hacha_primitiva', ingredientes: ing(['huesos', 2], ['fibra', 3]), produce: da('hacha_primitiva') },
  { id: 'pico_hueso', ingredientes: ing(['huesos', 3], ['fibra', 2]), produce: da('pico_hueso') },
  { id: 'cuchillo_pedernal', ingredientes: ing(['pedernal', 1], ['fibra', 1]), produce: da('cuchillo_pedernal') },
  { id: 'lanza_obsidiana', ingredientes: ing(['obsidiana', 1], ['huesos', 2]), produce: da('lanza_obsidiana') },
  // El odre nace vacio: se llena de agua turbia en una fuente (contrato, seccion 5).
  { id: 'odre', ingredientes: ing(['piel', 1], ['fibra', 1]), produce: da('odre') },
  { id: 'filtro_grava', ingredientes: ing(['arena', 1], ['fibra', 1]), produce: da('filtro_grava', 3) },
  { id: 'filtro_ceramico', ingredientes: ing(['arcilla', 2], ['carbon', 1]), produce: da('filtro_ceramico') },
  { id: 'filtro_purificador', ingredientes: ing(['obsidiana', 2], ['carbon', 3]), produce: da('filtro_purificador') },
  { id: 'mochila_cuero', ingredientes: ing(['piel', 3], ['fibra', 3]), produce: da('mochila_cuero') },
  { id: 'abrigo_basico', ingredientes: ing(['piel', 3], ['fibra', 1]), produce: da('abrigo_basico') },
  { id: 'peto_escamoso', ingredientes: ing(['piel_escamosa', 4], ['fibra', 2]), produce: da('peto_escamoso') },
  { id: 'casco_hueso', ingredientes: ing(['huesos', 3], ['piel', 1]), produce: da('casco_hueso') },
  { id: 'botas_piel', ingredientes: ing(['piel', 2], ['fibra', 1]), produce: da('botas_piel') },
  { id: 'trampa_lazo', ingredientes: ing(['fibra', 4], ['huesos', 1]), produce: da('trampa_lazo'), hito: 'fabrico_trampa_lazo' },
  { id: 'abrigo_invierno', ingredientes: ing(['piel_invierno', 2], ['grasa', 1]), produce: da('abrigo_invierno') },
  { id: 'cataplasma_hematica', ingredientes: ing(['milenrama', 2]), produce: da('cataplasma_hematica'), hito: 'fabrico_cataplasma' },
  { id: 'antidoto_guaco', ingredientes: ing(['bejuco_guaco', 1], ['veneno', 1]), produce: da('antidoto_guaco') },
  { id: 'antidoto_escorpion', ingredientes: ing(['ajenjo', 1], ['veneno', 1]), produce: da('antidoto_escorpion') },
  { id: 'infusion_eucalipto', ingredientes: ing(['eucalipto', 1], ['fibra', 1]), produce: da('infusion_eucalipto') },
  { id: 'pasta_disenteria', ingredientes: ing(['ajenjo', 1], ['milenrama', 1]), produce: da('pasta_disenteria') },
  { id: 'te_calendula', ingredientes: ing(['calendula', 2]), produce: da('te_calendula') },
  { id: 'unguento_termico', ingredientes: ing(['musgo_reno', 1], ['grasa', 1]), produce: da('unguento_termico') },
  { id: 'correa_cuero', ingredientes: ing(['piel', 2], ['fibra', 2]), produce: da('correa_cuero') },
  { id: 'huerto_piedra', ingredientes: ing(['pedernal', 4], ['fibra', 3]), produce: da('huerto_piedra') },
  { id: 'soga_fibra', ingredientes: ing(['fibra', 3]), produce: da('soga_fibra') },
  { id: 'antorcha', ingredientes: ing(['fibra', 2], ['grasa', 1]), produce: da('antorcha') },
  { id: 'lanza_piedra', ingredientes: ing(['piedra', 1], ['fibra', 2], ['huesos', 1]), produce: da('lanza_piedra') },
  { id: 'arco_primitivo', ingredientes: ing(['soga_fibra', 1], ['huesos', 2]), produce: da('arco_primitivo') },
  { id: 'flecha_madera', ingredientes: ing(['fibra', 1], ['huesos', 1]), produce: da('flecha', 5) },
  { id: 'flecha_piedra', ingredientes: ing(['pedernal', 1], ['fibra', 1]), produce: da('flecha', 5) },
  { id: 'cuenco_barro', ingredientes: ing(['arcilla', 2], ['fibra', 1]), produce: da('cuenco_barro') },
  { id: 'cuenco_ceramica', ingredientes: ing(['arcilla', 3], ['carbon', 2]), produce: da('cuenco_ceramica') },
  { id: 'caldo_fortificante', ingredientes: ing(['agua_turbia', 1], ['huesos', 2], ['milenrama', 1]), herramientas: CUENCO, produce: da('caldo_fortificante') },
  { id: 'guiso_miel', ingredientes: ing(['carne_cruda', 1], ['miel', 1], ['agua_turbia', 1]), herramientas: CUENCO, produce: da('guiso_miel') },
  { id: 'trampa_fosa', ingredientes: ing(['fibra', 4], ['huesos', 2]), concepto: 'trampeo', produce: da('trampa_fosa') },
  { id: 'nasa_pesca', ingredientes: ing(['soga_fibra', 1], ['piedra', 2]), concepto: 'trampeo', produce: da('nasa_pesca') },
  { id: 'totem_piedra', ingredientes: ing(['piedra', 10], ['carbon', 2]), concepto: 'espiritualidad', produce: da('totem_piedra') },
  { id: 'ofrenda_lobo', ingredientes: ing(['piel', 1], ['huesos', 2]), concepto: 'espiritualidad', produce: da('ofrenda_lobo') },
  { id: 'ofrenda_bufalo', ingredientes: ing(['piel', 1], ['grasa', 2]), concepto: 'espiritualidad', produce: da('ofrenda_bufalo') },
  // Decision 3: es receta, pide campamento nivel 3, pasa a la Era 2 y no deja item.
  { id: 'forja_piedra', ingredientes: ing(['pedernal', 5], ['huesos', 10]), concepto: 'manejo_fuego', campamento: 3, produce: [], efecto: { tipo: 'avanzarEra' }, hito: 'llego_era_2' },

  // Conversiones (main.py:338-346, core/player.py:489-509). Se gasta el item principal si
  // alcanza; si no, la primera alternativa que alcance.
  // Una pieza de carne da una Carne Asada: el prototipo no tenia cocinar y el numero es nuevo.
  { id: 'cocinar_carne', ingredientes: [{ item: 'carne_cruda', cantidad: 1, alternativas: ['carne_blanca', 'carne_dura', 'pescado'] }], campamento: 1, produce: da('carne_asada') },
  { id: 'hervir_agua', ingredientes: [{ item: 'agua_turbia', cantidad: 1 }, { item: 'fibra', cantidad: 1, alternativas: ['carbon'] }], campamento: 1, produce: da('agua_limpia') },
  { id: 'filtrar_agua_grava', ingredientes: ing(['agua_turbia', 1], ['filtro_grava', 1]), produce: da('agua_limpia') },
  // El purificador permanente va primero, como en el prototipo (core/player.py:491-495).
  { id: 'filtrar_agua', ingredientes: ing(['agua_turbia', 1]), herramientas: [{ cualquiera: ['filtro_purificador', 'filtro_ceramico'] }], produce: da('agua_limpia') },
]

export const RECETA = Object.fromEntries(LISTA.map((r) => [r.id, r])) as Record<RecetaId, Receta>
export const LISTA_RECETAS: readonly Receta[] = LISTA
