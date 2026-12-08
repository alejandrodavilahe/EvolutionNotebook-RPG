// Las estadisticas derivadas se CALCULAN sobre el jugador; no se guardan (contrato, seccion 3).
// En el prototipo se acumulaban en cada recalculo (core/player.py:167-169). Aqui cada llamada
// parte de una copia de DERIVADAS_BASE y solo lee: el jugador no cambia.

import { BENDICION, DERIVADAS_BASE, ITEM, MUTACION, RANURAS, SEGUIDOR } from '../catalogo'
import type { Derivadas, ItemId, Jugador } from '../tipos'

function sumar(d: Derivadas, bono: Partial<Derivadas> | undefined): void {
  if (!bono) return
  for (const [clave, valor] of Object.entries(bono) as [keyof Derivadas, number | boolean | undefined][]) {
    if (valor === undefined) continue
    if (clave === 'abrigado') d.abrigado = d.abrigado || valor === true
    else d[clave] += valor as number
  }
}

export function calcular(jugador: Jugador): Derivadas {
  const d: Derivadas = { ...DERIVADAS_BASE }
  for (const m of jugador.mutaciones) sumar(d, MUTACION[m].efecto)
  // El equipo suma por pieza (en el prototipo un if/elif cobraba solo una, core/player.py:179-182).
  // Abriga lo que lleva `abriga`, no "defensa de 8 o mas" (main.py:748).
  for (const ranura of RANURAS) {
    const item = jugador.equipo[ranura]
    if (!item || (jugador.inventario[item] ?? 0) <= 0) continue
    const equipo = ITEM[item].equipo
    if (!equipo) continue
    const { ranura: _ranura, abriga, ...numeros } = equipo
    sumar(d, numeros)
    if (abriga) d.abrigado = true
  }
  // `pasivo` vale con solo tenerlo, una vez por tipo de item (respuesta del 2026-12-08).
  for (const [item, n] of Object.entries(jugador.inventario) as [ItemId, number | undefined][]) {
    if ((n ?? 0) > 0) sumar(d, ITEM[item].pasivo)
  }
  for (const b of jugador.bendiciones) sumar(d, BENDICION[b.id].bono)
  // Todo seguidor da su bono, tambien el Cazador Leal (main.py:609 no lo daba).
  if (jugador.seguidor) sumar(d, SEGUIDOR[jugador.seguidor.id].bono)
  return d
}
