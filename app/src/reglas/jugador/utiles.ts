// Lo que las partes de la pieza Jugador usan por igual: bajar una estadistica, quitar items con
// su limpieza, gastar usos y leer la luz. Todas devuelven una partida NUEVA, o la misma si no
// cambia nada.

import { COSTO_BUSCAR, ITEM, RANURAS } from '../catalogo'
import { cuantos, quitarItems } from '../comun'
import type { Accion, Estadistica, ItemId, Jugador, Partida, Resultado, TipoAccion } from '../tipos'

// Un manejador recibe cualquier Accion; esto la estrecha a la suya o truena (defecto del programa).
export function como<T extends TipoAccion>(accion: Accion, tipo: T): Extract<Accion, { tipo: T }> {
  if (accion.tipo !== tipo) throw new Error(`se esperaba '${tipo}' y llego '${accion.tipo}'`)
  return accion as Extract<Accion, { tipo: T }>
}

// Baja hambre, sed, energia o cordura sin pasar de 0. No usa tope: bajar nunca lo necesita, y asi
// un valor por encima del maximo de hoy no se recorta de paso. La vida solo baja con `danar`.
export function bajar(partida: Partida, cual: Exclude<Estadistica, 'vida'>, cantidad: number): Partida {
  if (cantidad <= 0) return partida
  const valor = Math.max(0, partida.jugador[cual] - cantidad)
  if (valor === partida.jugador[cual]) return partida
  return { ...partida, jugador: { ...partida.jugador, [cual]: valor } }
}

// Usos que le quedan a la unidad en uso. Ausente en `usos` = al maximo del catalogo.
export function usosRestantes(jugador: Jugador, item: ItemId): number {
  return jugador.usos[item] ?? ITEM[item].usos ?? 0
}

// Quita unidades. Si el item se acaba, sale tambien de `usos` y de `equipo`: nada queda equipado
// con cero unidades (contrato, seccion 15).
export function quitar(partida: Partida, item: ItemId, cantidad: number): Partida {
  if (cantidad <= 0) return partida
  const p = quitarItems(partida, item, cantidad)
  if (cuantos(p, item) > 0) return p
  const usos = { ...p.jugador.usos }
  delete usos[item]
  const equipo = { ...p.jugador.equipo }
  for (const ranura of RANURAS) if (equipo[ranura] === item) delete equipo[ranura]
  return { ...p, jugador: { ...p.jugador, usos, equipo } }
}

// Gasta un uso de la unidad en uso de un item con `usos`. Al llegar a 0 se gasta esa unidad y se
// emite `item_roto`; si quedan mas, la siguiente empieza al maximo (la clave sale de `usos`).
// Un item sin `usos` es permanente: no pasa nada.
export function gastarUso(partida: Partida, item: ItemId): Resultado {
  if (!ITEM[item].usos) return { partida, sucesos: [] }
  const queda = usosRestantes(partida.jugador, item) - 1
  if (queda > 0) {
    const usos = { ...partida.jugador.usos, [item]: queda }
    return { partida: { ...partida, jugador: { ...partida.jugador, usos } }, sucesos: [] }
  }
  const p = quitar(partida, item, 1)
  const usos = { ...p.jugador.usos }
  delete usos[item]
  return { partida: { ...p, jugador: { ...p.jugador, usos } }, sucesos: [{ tipo: 'item_roto', item }] }
}

// La antorcha: tenerla con usos es llevarla encendida (contrato, seccion 5).
export function luzEncendida(jugador: Jugador): boolean {
  const luz = COSTO_BUSCAR.luz
  return (jugador.inventario[luz] ?? 0) > 0 && usosRestantes(jugador, luz) > 0
}
