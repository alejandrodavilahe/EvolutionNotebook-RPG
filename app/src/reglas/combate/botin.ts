// Repartir un botin declarado en el catalogo: el de un enemigo vencido o el de una oportunidad.

import { darItems } from '../comun'
import type { Azares, ItemId, Partida, Resultado, Suceso } from '../tipos'

// Un entero por renglon, en el orden del catalogo. Lo que sale en 0 no entra ni se anuncia; lo
// demas se suma y emite un `obtuvo`.
export function repartir(
  partida: Partida, botin: readonly { item: ItemId; min: number; max: number }[], azar: Azares,
): Resultado {
  let p = partida
  const sucesos: Suceso[] = []
  for (const { item, min, max } of botin) {
    const cantidad = azar.mundo.entero(min, max)
    if (cantidad <= 0) continue
    p = darItems(p, item, cantidad)
    sucesos.push({ tipo: 'obtuvo', item, cantidad })
  }
  return { partida: p, sucesos }
}
