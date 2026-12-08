import type { Item, ItemId } from '../tipos'

// Numeros del prototipo salvo donde se dice. Fuentes: core/player.py:134-170 (equipo),
// :323-460 (lo que hacia cada cosa al fabricarse), main.py:324-336 y :410-416 (agua y miel).
// Los provisionales son los de la seccion 2 del contrato.

const CARNE_SIN_COCINAR = { hambre: 17, riesgo: { enfermedad: 'infeccion', prob: 0.25 } } as const
const COMO_CARNE_ASADA = { hambre: 35, vida: 15 } as const

const LISTA: Item[] = [
  // materiales
  { id: 'fibra' }, { id: 'huesos' }, { id: 'piel' }, { id: 'piel_escamosa' },
  { id: 'piel_invierno' }, { id: 'grasa' }, { id: 'veneno' },
  { id: 'colmillo', sinUso: true }, { id: 'cuerno', sinUso: true }, { id: 'caparazon', sinUso: true },
  { id: 'pedernal' }, { id: 'piedra' }, { id: 'carbon' }, { id: 'arcilla' }, { id: 'arena' },
  { id: 'obsidiana' },
  { id: 'pepita_oro', sinUso: true }, { id: 'pedazo_hielo', sinUso: true },

  // comida y agua
  { id: 'miel', consumo: { hambre: 20, sed: 10, cordura: 15 } },
  { id: 'carne_cruda', consumo: CARNE_SIN_COCINAR },
  { id: 'carne_blanca', consumo: CARNE_SIN_COCINAR },
  { id: 'carne_dura', consumo: CARNE_SIN_COCINAR },
  { id: 'carne_asada', consumo: COMO_CARNE_ASADA },
  // Lo que pesca la nasa: se come y se cocina como la carne cruda.
  { id: 'pescado', consumo: CARNE_SIN_COCINAR },
  // Lo que da el huerto: alimenta como la Carne Asada, que era su suplente (main.py:1025).
  { id: 'cosecha_huerto', consumo: COMO_CARNE_ASADA },
  { id: 'agua_turbia', consumo: { sed: 40, riesgo: { enfermedad: 'disenteria', prob: 0.35 } } },
  { id: 'agua_limpia', consumo: { sed: 40 } },

  // plantas con receta
  { id: 'bejuco_guaco' }, { id: 'eucalipto' }, { id: 'calendula' }, { id: 'milenrama' },
  { id: 'ajenjo' }, { id: 'musgo_reno' },
  // plantas sin uso hasta el corte 3
  { id: 'cactus_curativo', sinUso: true }, { id: 'raiz_fuerte', sinUso: true },
  { id: 'salvia', sinUso: true }, { id: 'liquen_artico', sinUso: true },
  { id: 'loto_agua', sinUso: true }, { id: 'bejuco_venenoso', sinUso: true },
  { id: 'raiz_quemada', sinUso: true }, { id: 'flor_nieve', sinUso: true },

  // armas
  { id: 'cuchillo_oseo', equipo: { ranura: 'arma', dano: 10 } },
  { id: 'lanza_caza', equipo: { ranura: 'arma', dano: 20 } },
  { id: 'hacha_primitiva', equipo: { ranura: 'arma', dano: 12, busqueda: 0.6 } },
  { id: 'pico_hueso', equipo: { ranura: 'arma', dano: 15 } },
  { id: 'cuchillo_pedernal', equipo: { ranura: 'arma', dano: 30 } },
  { id: 'lanza_obsidiana', equipo: { ranura: 'arma', dano: 67, energiaPorTurno: 5 } },
  { id: 'lanza_piedra', equipo: { ranura: 'arma', dano: 25 } },
  { id: 'arco_primitivo' },          // no se equipa: se pide tenerlo para disparar (combate.ts)
  { id: 'flecha' },

  // agua
  { id: 'odre', contenedor: { item: 'agua_turbia', capacidad: 3 } },
  { id: 'filtro_grava' },            // se gasta uno por filtrado
  { id: 'filtro_ceramico', usos: 15 },
  { id: 'filtro_purificador' },      // permanente

  // ropa. `abriga` sustituye a "defensa de 8 o mas" (main.py:748): la tenian las tres piezas de cuerpo.
  { id: 'mochila_cuero', pasivo: { energiaMax: 50 } },
  { id: 'abrigo_basico', equipo: { ranura: 'cuerpo', defensa: 8, abriga: true } },
  { id: 'abrigo_invierno', equipo: { ranura: 'cuerpo', defensa: 8, abriga: true } },
  { id: 'peto_escamoso', equipo: { ranura: 'cuerpo', defensa: 15, energiaPorTurno: 10, abriga: true } },
  { id: 'casco_hueso', equipo: { ranura: 'cabeza', defensa: 5 } },
  { id: 'botas_piel', equipo: { ranura: 'pies', defensa: 3 } },

  // medicinas: items que se guardan y se usan (decision 5)
  { id: 'cataplasma_hematica', consumo: { vida: 40 } },
  { id: 'antidoto_guaco', consumo: { cura: ['envenenamiento'] } },
  { id: 'antidoto_escorpion', consumo: { cura: ['envenenamiento'] } },
  { id: 'infusion_eucalipto', consumo: { cura: ['infeccion'] } },
  { id: 'pasta_disenteria', consumo: { cura: ['disenteria'] } },
  { id: 'te_calendula', consumo: { cura: ['infeccion'] } },
  { id: 'unguento_termico', consumo: { cura: ['hipotermia'] } },

  // utiles
  { id: 'correa_cuero' }, { id: 'huerto_piedra' }, { id: 'soga_fibra' },
  { id: 'antorcha', usos: 10 },
  { id: 'cuenco_barro', usos: 15 },
  { id: 'cuenco_ceramica' },         // permanente
  { id: 'caldo_fortificante', consumo: { vida: 25, energia: 30 } },
  { id: 'guiso_miel', consumo: { hambre: 60, sed: 40 } },

  // trampas y rituales
  { id: 'trampa_lazo', sinUso: true },   // se fabrica (dispara Trampeo) y todavia no se coloca
  { id: 'trampa_fosa' }, { id: 'nasa_pesca' },
  { id: 'totem_piedra', sinUso: true },
  { id: 'ofrenda_lobo' }, { id: 'ofrenda_bufalo' },
]

export const ITEM = Object.fromEntries(LISTA.map((i) => [i.id, i])) as Record<ItemId, Item>
export const LISTA_ITEMS: readonly Item[] = LISTA
