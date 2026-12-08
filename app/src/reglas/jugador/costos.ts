// Lo que cuesta cada accion del juego, y el descuento (contrato, seccion 7). El despachador usa
// los dos para TODAS las acciones: rechaza con sin_energia o faltan_materiales si no alcanza, y
// cobra antes de llamar al manejador. Ningun manejador cobra.

import {
  COSTO_BUSCAR, COSTO_FIJO, CUESTA_SU_PARAMETRO, DESCANSO, MEJORA_CAMPAMENTO, OPORTUNIDAD, RECARGO_AGUA,
} from '../catalogo'
import { casillaEn, destinoDe, momentoDelDia, nivelCampamentoAqui } from '../comun'
import type { Accion, Costo, ItemId, Partida } from '../tipos'
import { calcular } from './calculo'
import { bajar, luzEncendida, quitar } from './utiles'

type Items = Costo['items']
const copia = (items: Items | undefined): Items => (items ?? []).map((x) => ({ ...x }))

// El item que es el parametro de una accion de CUESTA_SU_PARAMETRO.
function suParametro(accion: Accion): ItemId {
  switch (accion.tipo) {
    case 'colocarTrampa': case 'consumir': return accion.item
    case 'ritual': return accion.ofrenda
    default: throw new Error(`costoDe: '${accion.tipo}' esta en CUESTA_SU_PARAMETRO y no se cual es su parametro`)
  }
}

// Lo que cuesta ESA accion en ESE estado, con la noche, la eficiencia y el agua ya contados. No
// incluye el peso del equipo (paso 1 del turno). Una accion que no esta en ninguna tabla cuesta cero.
export function costoDe(partida: Partida, accion: Accion): Costo {
  const fijo = COSTO_FIJO[accion.tipo]
  const costo: Costo = {
    hambre: fijo?.hambre ?? 0, sed: fijo?.sed ?? 0, energia: fijo?.energia ?? 0, items: copia(fijo?.items),
  }
  switch (accion.tipo) {
    case 'buscar': {
      // core/player.py:266-276: parte entera de la base entre la eficiencia; de noche y sin luz,
      // parte entera de eso por el factor.
      costo.hambre = COSTO_BUSCAR.hambre
      costo.sed = COSTO_BUSCAR.sed
      let energia = Math.floor(COSTO_BUSCAR.energiaBase / calcular(partida.jugador).busqueda)
      if (momentoDelDia(partida.turno) === 'noche' && !luzEncendida(partida.jugador)) {
        energia = Math.floor(energia * COSTO_BUSCAR.factorNoche)
      }
      costo.energia = energia
      break
    }
    case 'mover': {
      // Hacia el borde no hay casilla: la jugada la rechaza mundo/ con borde_del_mapa.
      const destino = destinoDe(partida, accion.direccion)
      if (destino && casillaEn(partida, destino.x, destino.y).terreno === 'agua') costo.energia += RECARGO_AGUA
      break
    }
    case 'descansar': {
      const nivel = DESCANSO[nivelCampamentoAqui(partida)]
      costo.hambre = nivel.hambre
      costo.sed = nivel.sed
      break
    }
    case 'mejorarCampamento': {
      // Si ese nivel no existe, costo cero: la jugada ya la rechazo mundo/.
      const siguiente = (nivelCampamentoAqui(partida) + 1) as keyof typeof MEJORA_CAMPAMENTO
      costo.items = copia(MEJORA_CAMPAMENTO[siguiente])
      break
    }
    case 'aprovechar': {
      if (partida.fase.tipo !== 'oportunidad') break
      const o = OPORTUNIDAD[partida.fase.oportunidad]
      costo.energia = o.energia
      costo.items = copia(o.items)
      break
    }
  }
  if (CUESTA_SU_PARAMETRO.includes(accion.tipo)) costo.items.push({ item: suParametro(accion), cantidad: 1 })
  return costo
}

// Descuenta un costo que ya se comprobo que alcanza. Hambre y sed se quedan en 0 si no alcanzan.
// Un costo cero devuelve la misma partida.
export function cobrar(partida: Partida, costo: Costo): Partida {
  let p = bajar(partida, 'hambre', costo.hambre)
  p = bajar(p, 'sed', costo.sed)
  p = bajar(p, 'energia', costo.energia)
  for (const { item, cantidad } of costo.items) p = quitar(p, item, cantidad)
  return p
}
