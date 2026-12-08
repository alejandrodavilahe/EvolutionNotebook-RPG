// Lo que mas de una pieza necesita por igual. Es de quien orquesta: si falta algo, se pide.
// Todas las funciones devuelven una partida NUEVA; ninguna modifica la que recibe.
// comun.ts no importa ninguna pieza (jugador/, mundo/, combate/): por eso los topes llegan por
// parametro en vez de leerse de `derivadas`.

import { DELTA_DIRECCION, DIA, ENEMIGO, MUTACION } from './catalogo'
import type {
  Casilla, CausaMuerte, Direccion, EnemigoId, EnfermedadId, Estadistica, HitoId, ItemId, LugarId,
  OrigenCombate, Partida,
} from './tipos'

// --- vida y enfermedades: los unicos sitios que quitan vida o agregan una enfermedad ----------

// Todo dano pasa por aqui. Si la vida llega a 0 pone la fase `muerto` con ESA causa. Con la
// partida ya en `muerto` no hace nada: gana el primer golpe que la dejo en 0.
export function danar(partida: Partida, cantidad: number, causa: CausaMuerte): Partida {
  if (partida.fase.tipo === 'muerto' || cantidad <= 0) return partida
  const vida = Math.max(0, partida.jugador.vida - cantidad)
  return {
    ...partida,
    jugador: { ...partida.jugador, vida },
    fase: vida === 0 ? { tipo: 'muerto', causa } : partida.fase,
  }
}

// El unico sitio que agrega una enfermedad. Respeta las inmunidades de las mutaciones y no la
// duplica. Si no cambia nada devuelve LA MISMA partida: quien llama sabe si hubo contagio
// comparando por referencia (`contraer(p, e) !== p`) y entonces emite el suceso `contrajo`.
export function contraer(partida: Partida, enfermedad: EnfermedadId): Partida {
  const j = partida.jugador
  if (j.enfermedades.includes(enfermedad)) return partida
  if (j.mutaciones.some((m) => MUTACION[m].inmunidad === enfermedad)) return partida
  return { ...partida, jugador: { ...j, enfermedades: [...j.enfermedades, enfermedad] } }
}

// --- inventario y estadisticas -----------------------------------------------------------------

export function cuantos(partida: Partida, item: ItemId): number {
  return partida.jugador.inventario[item] ?? 0
}

// Suma al inventario. No aplica el tope de los contenedores: eso es de quien rellena.
export function darItems(partida: Partida, item: ItemId, cantidad: number): Partida {
  if (cantidad <= 0) return partida
  const inventario = { ...partida.jugador.inventario, [item]: cuantos(partida, item) + cantidad }
  return { ...partida, jugador: { ...partida.jugador, inventario } }
}

// Resta del inventario. Si no alcanza es un defecto del programa (alguien no valido): truena.
// Al llegar a 0 la clave se borra, para que el JSON de dos partidas iguales sea igual.
export function quitarItems(partida: Partida, item: ItemId, cantidad: number): Partida {
  if (cantidad <= 0) return partida
  const queda = cuantos(partida, item) - cantidad
  if (queda < 0) throw new Error(`quitarItems: no hay ${cantidad} de ${item}`)
  const inventario = { ...partida.jugador.inventario }
  if (queda === 0) delete inventario[item]
  else inventario[item] = queda
  return { ...partida, jugador: { ...partida.jugador, inventario } }
}

// Sube una estadistica hasta el tope, o la baja hasta 0. El tope sale de `derivadas` y lo pasa
// quien llama. Si el jugador ya esta por encima del tope (el tope bajo al cambiar de seguidor),
// subir NUNCA baja y bajar no recorta al tope de paso. NO sirve para quitar vida: eso es `danar`.
export function cambiarEstadistica(partida: Partida, cual: Estadistica, cantidad: number, tope: number): Partida {
  if (cual === 'vida' && cantidad < 0) throw new Error('cambiarEstadistica: la vida solo baja con danar')
  const actual = partida.jugador[cual]
  const valor = cantidad < 0 ? Math.max(0, actual + cantidad) : Math.max(actual, Math.min(tope, actual + cantidad))
  if (valor === partida.jugador[cual]) return partida
  return { ...partida, jugador: { ...partida.jugador, [cual]: valor } }
}

// --- hitos -------------------------------------------------------------------------------------

export function anotarHito(partida: Partida, hito: HitoId): Partida {
  if (partida.jugador.hitos.includes(hito)) return partida
  return { ...partida, jugador: { ...partida.jugador, hitos: [...partida.jugador.hitos, hito] } }
}

// --- mapa y campamento -------------------------------------------------------------------------

export function dentro(partida: Partida, x: number, y: number): boolean {
  const lado = partida.mundo.lado
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < lado && y < lado
}

// Truena fuera del mapa: sin esto, x = -1 daria una casilla valida de otra fila.
export function indice(partida: Partida, x: number, y: number): number {
  if (!dentro(partida, x, y)) throw new Error(`indice: (${x}, ${y}) esta fuera del mapa`)
  return y * partida.mundo.lado + x
}

// La casilla a la que se llega desde la posicion del jugador en esa direccion, o null si es el
// borde del mapa. La usan `mover` (mundo/) y `costoDe` (jugador/, por el recargo del agua): asi
// las dos piezas entienden lo mismo por norte.
export function destinoDe(partida: Partida, direccion: Direccion): { x: number; y: number } | null {
  const d = DELTA_DIRECCION[direccion]
  const x = partida.mundo.posicion.x + d.dx
  const y = partida.mundo.posicion.y + d.dy
  return dentro(partida, x, y) ? { x, y } : null
}

export function casillaEn(partida: Partida, x: number, y: number): Casilla {
  return partida.mundo.casillas[indice(partida, x, y)]
}

export function casillaActual(partida: Partida): Casilla {
  const { x, y } = partida.mundo.posicion
  return partida.mundo.casillas[indice(partida, x, y)]
}

// Cambia la casilla donde esta el jugador.
export function cambiarCasillaActual(partida: Partida, cambios: Partial<Casilla>): Partida {
  const { x, y } = partida.mundo.posicion
  const i = indice(partida, x, y)
  const casillas = partida.mundo.casillas.slice()
  casillas[i] = { ...casillas[i], ...cambios }
  return { ...partida, mundo: { ...partida.mundo, casillas } }
}

// El nivel de campamento que vale AQUI: 0 si no hay campamento o no se esta en su casilla.
// Descansar, meditar, los rituales, las recetas con campamento y el resguardo del clima usan esto.
export function nivelCampamentoAqui(partida: Partida): 0 | 1 | 2 | 3 {
  const c = partida.mundo.campamento
  const { x, y } = partida.mundo.posicion
  return c && c.x === x && c.y === y ? c.nivel : 0
}

// Pone un campamento de ese nivel en la casilla del jugador y anota el hito `tuvo_campamento`.
// Es el UNICO sitio que crea un campamento: lo usan `fundarCampamento` (nivel 1) y la tribu
// (nivel 3). Si ya habia uno en otra casilla, se muda aqui; nunca baja de nivel.
export function otorgarCampamento(partida: Partida, nivel: 1 | 2 | 3): Partida {
  const { x, y } = partida.mundo.posicion
  const previo = partida.mundo.campamento?.nivel ?? 0
  const campamento = { x, y, nivel: (previo > nivel ? previo : nivel) as 1 | 2 | 3 }
  return anotarHito({ ...partida, mundo: { ...partida.mundo, campamento } }, 'tuvo_campamento')
}

// El UNICO sitio que escribe `mundo.lugar`: pone o quita la etiqueta. La usan `viajar` (mundo/) y
// la tribu al unirse (combate/).
export function cambiarLugar(partida: Partida, lugar: LugarId | undefined): Partida {
  const mundo = { ...partida.mundo }
  if (lugar === undefined) delete mundo.lugar
  else mundo.lugar = lugar
  return { ...partida, mundo }
}

// --- combate -----------------------------------------------------------------------------------

// El UNICO sitio que abre un combate. La vida del enemigo sale del catalogo. Solo cambia la
// fase: el suceso `combate_inicio` lo emite quien llama.
export function abrirCombate(partida: Partida, enemigo: EnemigoId, origen: OrigenCombate): Partida {
  const vida = ENEMIGO[enemigo].vida
  return { ...partida, fase: { tipo: 'combate', enemigo, vida, vidaMax: vida, flechasDisparadas: 0, origen } }
}

// --- tiempo ------------------------------------------------------------------------------------

export type Momento = 'dia' | 'atardecer' | 'noche'

// core/player.py:278-282.
export function momentoDelDia(turno: number): Momento {
  const pos = turno % DIA.turnos
  if (pos >= DIA.diaDesde && pos <= DIA.diaHasta) return 'dia'
  if (pos > DIA.diaHasta && pos <= DIA.atardecerHasta) return 'atardecer'
  return 'noche'
}
