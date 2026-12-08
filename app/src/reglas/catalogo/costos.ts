import type { ItemId, TipoAccion } from '../tipos'

// LA tabla de costos (contrato, seccion 7). Todo lo que una accion consume esta aqui y lo
// descuenta el despachador con `costoDe` y `cobrar` de jugador/. Un manejador nunca cobra.
// No incluye el peso del equipo (paso 1 del turno).

type Items = { item: ItemId; cantidad: number }[]
interface CostoFijo { hambre: number; sed: number; energia: number; items?: Items }
const NADA: CostoFijo = { hambre: 0, sed: 0, energia: 0 }

// Una accion que no aparece en ninguna tabla de este archivo cuesta CERO de todo: idear,
// fabricar (sus ingredientes van aparte), equipar, recogerTrampa, cosechar, ignorar y retarJefe.

export const COSTO_FIJO: Partial<Record<TipoAccion, CostoFijo>> = {
  mover: { hambre: 2, sed: 2, energia: 5 },                 // provisional
  viajar: { hambre: 8, sed: 8, energia: 20 },               // main.py:544
  meditar: NADA, cubrir: NADA, atacar: NADA,                // provisional: gastan turno, cuestan 0
  ritual: NADA,                                             // provisional; ademas cuesta su ofrenda
  huir: { hambre: 0, sed: 0, energia: 15 },                 // main.py:531
  disparar: { ...NADA, items: [{ item: 'flecha', cantidad: 1 }] },          // main.py:477
  domesticar: { ...NADA, items: [{ item: 'correa_cuero', cantidad: 1 }] },  // main.py:517
  fundarCampamento: { hambre: 0, sed: 0, energia: 25, items: [{ item: 'fibra', cantidad: 2 }] },  // main.py:350-355
  plantarHuerto: { ...NADA, items: [{ item: 'huerto_piedra', cantidad: 1 }] },  // main.py:1015
  donarTribu: { ...NADA, items: [{ item: 'carne_cruda', cantidad: 5 }] },   // main.py:403-405
}

// Provisional: entrar a una casilla de agua cuesta esto de energia ademas del costo de mover.
export const RECARGO_AGUA = 4

// core/player.py:266-276. energia = parte entera de energiaBase / busqueda; de noche y sin
// antorcha con usos, parte entera de eso por factorNoche.
// `luz`: tenerla con usos es llevarla encendida; quita el recargo de noche y gasta un uso por turno.
export const COSTO_BUSCAR = { hambre: 5, sed: 5, energiaBase: 25, factorNoche: 1.3, luz: 'antorcha' as ItemId }

// core/player.py:249-264 y main.py:303-306. El indice es el nivel de campamento EN LA CASILLA
// (0 = a la intemperie, o fuera de la casilla del campamento). Lo de arriba es costo; `da` es
// efecto y lo aplica el manejador.
export const DESCANSO = [
  { hambre: 8, sed: 8, da: { energia: 30, vida: 0, cordura: -10 } },
  { hambre: 3, sed: 3, da: { energia: 60, vida: 15, cordura: 20 } },
  { hambre: 1, sed: 1, da: { energia: 80, vida: 20, cordura: 20 } },
  { hambre: 0, sed: 0, da: { energia: 100, vida: 30, cordura: 20 } },
] as const

// main.py:361-376. El indice es el nivel al que se sube.
export const MEJORA_CAMPAMENTO: Record<2 | 3, Items> = {
  2: [{ item: 'fibra', cantidad: 3 }, { item: 'huesos', cantidad: 2 }],
  3: [{ item: 'piel', cantidad: 3 }, { item: 'fibra', cantidad: 2 }],
}

// Acciones cuyo costo en items es el propio parametro de la accion, una unidad:
// colocarTrampa(item), ritual(ofrenda), consumir(item).
export const CUESTA_SU_PARAMETRO: readonly TipoAccion[] = ['colocarTrampa', 'ritual', 'consumir']

// `aprovechar` cuesta lo que diga la oportunidad de la fase (oportunidades.ts: energia e items).
// `fabricar` no esta aqui: sus ingredientes los consume el manejador, por las alternativas.
