import type { Direccion, EnfermedadId, ItemId, Terreno, Trampa, PesosBusqueda } from '../tipos'

export const LADO_MAPA = 20

// Que casilla es cada direccion. El mapa va por filas desde arriba: la fila y = 0 es el norte.
// Nadie suma o resta a mano: se usa `destinoDe` de comun.ts.
export const DELTA_DIRECCION: Record<Direccion, { dx: number; dy: number }> = {
  norte: { dx: 0, dy: -1 },
  sur: { dx: 0, dy: 1 },
  este: { dx: 1, dy: 0 },
  oeste: { dx: -1, dy: 0 },
}

// Especiales al generar el mapa, en porcentaje por terreno. Salen del `elif` encadenado de
// core/world.py:179-188: mineral con tirada 1-4 en cualquier terreno; planta con 5-9 solo en
// bosque; guardian con 10-11 fuera del agua, y TAMBIEN con 5-9 en llanura y montana, donde la
// rama de planta no entra. Se tira un entero 1..100 y se recorren en este orden.
export const GENERACION_ESPECIALES: Record<Terreno, { mineral: number; planta: number; guardian: number }> = {
  llanura: { mineral: 4, planta: 0, guardian: 7 },
  montana: { mineral: 4, planta: 0, guardian: 7 },
  bosque: { mineral: 4, planta: 5, guardian: 2 },
  agua: { mineral: 4, planta: 0, guardian: 0 },
}

type Rango = { min: number; max: number }

// Lo que rinde buscar en una casilla especial (main.py:246-247). El guardian abre combate.
export const CASILLA_ESPECIAL = {
  mineral: { requiere: 'pico_hueso' as ItemId, da: [{ item: 'piedra' as ItemId, cantidad: 5 }] },
  planta: {
    hambre: 20,
    da: [{ item: 'fibra' as ItemId, cantidad: 2 }, { item: 'ajenjo' as ItemId, cantidad: 1 }],
  },
}

// Lo que rinde cada resultado de la tabla de busqueda (core/world.py:243-269, main.py:264-271).
export const RESULTADO_BUSCAR = {
  mineral: {
    requiere: 'pico_hueso' as ItemId,            // se pide TENERLO, no tener anotada su receta
    cantidad: { min: 2, max: 4 } as Rango,       // del item `mineral` del bioma
    probHallazgoRaro: 0.15,                      // en vez del mineral, y este no pide pico
    cantidadHallazgoRaro: { min: 1, max: 2 } as Rango,   // del item `hallazgoRaro` del bioma
  },
  comida: {
    hambre: { min: 15, max: 30 } as Rango,
    item: 'fibra' as ItemId, cantidad: { min: 1, max: 4 } as Rango,
    cantidadPlanta: { min: 0, max: 2 } as Rango, // de una planta del bioma, elegida al azar
  },
  agua: {
    sed: { min: 20, max: 40 } as Rango,
    riesgo: { enfermedad: 'disenteria' as EnfermedadId, prob: 0.15 },
    // Ademas el agua turbia sube hasta la capacidad sumada de los contenedores (items.ts).
  },
}

// Provisional (contrato, seccion 2): factor por el que se multiplica el peso al buscar segun el
// terreno de la casilla. Lo que no aparece vale 1. Despues del ajuste se tira sobre la suma.
export const SESGO_TERRENO: Record<Terreno, Partial<Record<keyof PesosBusqueda, number>>> = {
  llanura: {},
  agua: { agua: 2 },
  bosque: { comida: 2 },
  montana: { mineral: 2 },
}

// core/world.py:273-286 y main.py:990-997. La Trampa de Lazo no esta: el prototipo nunca le dio
// captura. Al recoger se obtiene `cantidad` del botin y la trampa NO vuelve al inventario.
export const TRAMPAS: Trampa[] = [
  { item: 'trampa_fosa', terreno: ['llanura', 'bosque', 'montana'], avancesMinimos: 10, prob: 0.4,
    botin: ['carne_cruda', 'piel', 'huesos'], cantidad: 1 },
  { item: 'nasa_pesca', terreno: ['agua'], avancesMinimos: 10, prob: 0.4, botin: ['pescado'], cantidad: 1 },
]

// main.py:786-790 y :1012-1026. Crece cada turno; se cosecha al llegar al tope y vuelve a 0.
export const HUERTO = {
  item: 'huerto_piedra' as ItemId,
  terrenoProhibido: ['agua'] as Terreno[],       // regla nueva del contrato
  crecimientoPorTurno: 10,
  tope: 100,
  tirada: { min: 3, max: 8 } as Rango,           // n
  da: [
    { item: 'cosecha_huerto' as ItemId, factor: 0.5 },   // parte entera de n * factor
    { item: 'fibra' as ItemId, factor: 1 },
  ],
}

// core/world.py:288-309. Avanzan solo en turnos pares, como las trampas.
export const MIGRACION = {
  prob: 0.05,
  maximo: 2,
  avances: 15,
  terrenoProhibido: ['agua'] as Terreno[],
}

// main.py:752-781. El clima corre en CADA TURNO (no cada dos, como trampas y migraciones). En cada
// turno, segun el estado del clima:
//   calma  -> con `probInicio`, pasa a `aviso` con un clima del bioma y su duracion tirada.
//   aviso  -> pasa a `activo` con restan = duracion. Ese turno NO hace dano.
//   activo -> restan baja 1. Si llega a 0 se disipa SIN danar; si no, hace el dano de la tabla.
// O sea que un clima de duracion n dana n - 1 veces, y uno de duracion 1 no dana nunca.
export const CLIMA_REGLAS = {
  probInicio: 0.08,
  // Por nivel de resguardo: 0 es a la intemperie o fuera de la casilla del campamento. Con nivel
  // 1 o mas el golpe, si lo hay, solo quita vida (suceso `clima_dano_leve`): una prueba lo vigila.
  dano: [
    { vida: 15, energia: 15 },
    { vida: 5, energia: 0 },
    { vida: 0, energia: 0 },
    { vida: 0, energia: 0 },
  ],
}

// core/ui.py:105-118: una casilla se ve a esta distancia mas la eficiencia de busqueda.
export const VISION_BASE = 2.5

// core/player.py:278-282. posicion = turno % 20. Dia de 1 a 10, atardecer de 11 a 13, noche de 14
// a 19 y TAMBIEN la posicion 0 (los turnos 20, 40...). Se lee con `momentoDelDia` de comun.ts.
export const DIA = { turnos: 20, diaDesde: 1, diaHasta: 10, atardecerHasta: 13 }

// main.py:731-733: trampas y migraciones avanzan cuando el turno, YA incrementado, es par.
export const AVANCE_MUNDO_CADA = 2
