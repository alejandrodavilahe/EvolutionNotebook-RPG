// Buscar: la casilla, su especial, la tabla del bioma con el sesgo del terreno, minar y rellenar
// (contrato, secciones 5, 7 y 15).
//
// Que pasa al buscar, en este orden:
//   1. Hay una migracion en la casilla: abre su combate y NO toca la casilla (ni la agota, ni tira
//      la tabla, ni usa su especial). Gana aunque haya guardian.
//   2. Guardian vivo (especial `guardian` y no agotada): abre su combate; la casilla NO se agota.
//      Solo la agota `alTerminarCombate` si se le vence.
//   3. Cualquier otra busqueda agota la casilla, abra combate o no: el especial (mineral, planta) o,
//      sin especial, la tabla del bioma.

import {
  BIOMA, CASILLA_ESPECIAL, ENEMIGO_GUARDIAN, LISTA_ITEMS, OPORTUNIDADES, RESULTADO_BUSCAR,
  SESGO_TERRENO,
} from '../catalogo'
import {
  abrirCombate, cambiarCasillaActual, cambiarEstadistica, casillaActual, contraer, cuantos, darItems,
} from '../comun'
import { derivadas } from '../jugador'
import {
  ORDEN_BUSQUEDA,
  type Azares, type EnemigoId, type ItemId, type Manejador, type MotivoRechazo, type OrigenCombate,
  type Partida, type PesosBusqueda, type Resultado, type Suceso, type Terreno,
} from '../tipos'

export function migracionAqui(partida: Partida): Partida['mundo']['migraciones'][number] | undefined {
  const { x, y } = partida.mundo.posicion
  return partida.mundo.migraciones.find((m) => m.x === x && m.y === y)
}

export function validarBuscar(partida: Partida): MotivoRechazo | null {
  if (migracionAqui(partida)) return null
  return casillaActual(partida).agotada ? 'casilla_agotada' : null
}

export const buscar: Manejador = (partida, _accion, azar) => {
  const migracion = migracionAqui(partida)
  if (migracion) return combate(partida, migracion.enemigo, 'migracion', azar)

  const casilla = casillaActual(partida)
  if (casilla.especial === 'guardian') return combate(partida, ENEMIGO_GUARDIAN, 'guardian', azar)

  const p = cambiarCasillaActual(partida, { agotada: true })
  if (casilla.especial === 'mineral') {
    const { requiere, da } = CASILLA_ESPECIAL.mineral
    return minar(p, requiere, da)
  }
  if (casilla.especial === 'planta') {
    const { hambre, da } = CASILLA_ESPECIAL.planta
    return comer(p, hambre, da, azar)
  }
  return tabla(p, casilla.terreno, azar)
}

function combate(partida: Partida, enemigo: EnemigoId, origen: OrigenCombate, azar: Azares): Resultado {
  return {
    partida: abrirCombate(partida, enemigo, origen),
    sucesos: [{ tipo: 'combate_inicio', enemigo, origen, variante: azar.texto.crudo() }],
  }
}

// Minar pide TENER el item de `requiere`, no tener anotada su receta.
function minar(partida: Partida, requiere: ItemId, da: readonly { item: ItemId; cantidad: number }[]): Resultado {
  if (cuantos(partida, requiere) === 0) {
    return { partida, sucesos: [{ tipo: 'mineral_sin_herramienta', herramienta: requiere }] }
  }
  let p = partida
  const sucesos: Suceso[] = []
  for (const { item, cantidad } of da) {
    p = darItems(p, item, cantidad)
    sucesos.push({ tipo: 'mino', item, cantidad })
  }
  return { partida: p, sucesos }
}

// Sube el hambre (con el tope de `derivadas`) y da los items. El suceso lleva el numero nominal.
function comer(partida: Partida, hambre: number, da: readonly { item: ItemId; cantidad: number }[], azar: Azares): Resultado {
  let p = cambiarEstadistica(partida, 'hambre', hambre, derivadas(partida).hambreMax)
  const sucesos: Suceso[] = [{ tipo: 'encontro_comida', hambre, variante: azar.texto.crudo() }]
  for (const { item, cantidad } of da) {
    if (cantidad <= 0) continue
    p = darItems(p, item, cantidad)
    sucesos.push({ tipo: 'obtuvo', item, cantidad })
  }
  return { partida: p, sucesos }
}

// Los pesos del bioma ajustados por el terreno de la casilla. Ya no suman 100.
export function pesosConSesgo(pesos: PesosBusqueda, terreno: Terreno): number[] {
  const sesgo = SESGO_TERRENO[terreno]
  return ORDEN_BUSQUEDA.map((k) => pesos[k] * (sesgo[k] ?? 1))
}

// Se tira un entero entre 1 y la suma de los pesos, y se recorren en ORDEN_BUSQUEDA.
function tabla(partida: Partida, terreno: Terreno, azar: Azares): Resultado {
  const bioma = BIOMA[partida.mundo.bioma]
  const pesos = pesosConSesgo(bioma.busqueda, terreno)
  const tirada = azar.mundo.entero(1, pesos.reduce((a, b) => a + b, 0))
  let acumulado = 0
  let resultado: keyof PesosBusqueda = 'nada'
  for (let i = 0; i < pesos.length; i++) {
    acumulado += pesos[i]
    if (tirada <= acumulado) {
      resultado = ORDEN_BUSQUEDA[i]
      break
    }
  }

  switch (resultado) {
    case 'enemigo':
      return combate(partida, azar.mundo.elegir(bioma.enemigos), 'busqueda', azar)
    case 'lugar': {
      const lugar = azar.mundo.elegir(bioma.lugares)
      return { partida: { ...partida, fase: { tipo: 'decision', lugar } }, sucesos: [{ tipo: 'avisto_lugar', lugar }] }
    }
    case 'sendero': {
      const sendero = azar.mundo.elegir(bioma.senderos).id
      return { partida: { ...partida, fase: { tipo: 'decision', sendero } }, sucesos: [{ tipo: 'avisto_sendero', sendero }] }
    }
    case 'oportunidad': {
      const oportunidad = azar.mundo.elegir(OPORTUNIDADES)
      return {
        partida: { ...partida, fase: { tipo: 'oportunidad', oportunidad } },
        sucesos: [{ tipo: 'avisto_oportunidad', oportunidad }],
      }
    }
    case 'mineral': {
      const r = RESULTADO_BUSCAR.mineral
      // El hallazgo raro va en vez del mineral y no pide pico (core/world.py:243-250).
      if (azar.mundo.prob(r.probHallazgoRaro)) {
        const cantidad = azar.mundo.entero(r.cantidadHallazgoRaro.min, r.cantidadHallazgoRaro.max)
        return {
          partida: darItems(partida, bioma.hallazgoRaro, cantidad),
          sucesos: [{ tipo: 'hallazgo_raro', item: bioma.hallazgoRaro, cantidad }],
        }
      }
      if (cuantos(partida, r.requiere) === 0) return minar(partida, r.requiere, [])
      const cantidad = azar.mundo.entero(r.cantidad.min, r.cantidad.max)
      return minar(partida, r.requiere, [{ item: bioma.mineral, cantidad }])
    }
    case 'comida': {
      // El orden de las tiradas es el del prototipo (core/world.py:257-259): la planta, el
      // hambre, la fibra y cuanto de la planta.
      const r = RESULTADO_BUSCAR.comida
      const planta = azar.mundo.elegir(bioma.plantas)
      const hambre = azar.mundo.entero(r.hambre.min, r.hambre.max)
      const fibra = azar.mundo.entero(r.cantidad.min, r.cantidad.max)
      const dePlanta = azar.mundo.entero(r.cantidadPlanta.min, r.cantidadPlanta.max)
      return comer(partida, hambre, [{ item: r.item, cantidad: fibra }, { item: planta, cantidad: dePlanta }], azar)
    }
    case 'agua': {
      const r = RESULTADO_BUSCAR.agua
      const sed = azar.mundo.entero(r.sed.min, r.sed.max)
      let p = cambiarEstadistica(partida, 'sed', sed, derivadas(partida).sedMax)
      const sucesos: Suceso[] = [{ tipo: 'encontro_agua', sed, variante: azar.texto.crudo() }]
      const relleno = rellenar(p)
      p = relleno.partida
      sucesos.push(...relleno.sucesos)
      // Se tira siempre; `contraer` decide si hubo contagio (inmunidad, ya enfermo).
      if (azar.mundo.prob(r.riesgo.prob)) {
        const enfermo = contraer(p, r.riesgo.enfermedad)
        if (enfermo !== p) sucesos.push({ tipo: 'contrajo', enfermedad: r.riesgo.enfermedad })
        p = enfermo
      }
      return { partida: p, sucesos }
    }
    case 'nada':
      return { partida, sucesos: [{ tipo: 'busco_nada', variante: azar.texto.crudo() }] }
  }
}

// Al encontrar una fuente de agua, lo que guarda cada contenedor sube hasta la capacidad sumada de
// los contenedores que se TIENEN. Nunca baja por esto.
export function rellenar(partida: Partida): Resultado {
  const capacidad = new Map<ItemId, number>()
  for (const i of LISTA_ITEMS) {
    const n = cuantos(partida, i.id)
    if (!i.contenedor || n === 0) continue
    capacidad.set(i.contenedor.item, (capacidad.get(i.contenedor.item) ?? 0) + n * i.contenedor.capacidad)
  }
  let p = partida
  const sucesos: Suceso[] = []
  for (const [item, tope] of capacidad) {
    const falta = tope - cuantos(p, item)
    if (falta <= 0) continue
    p = darItems(p, item, falta)
    sucesos.push({ tipo: 'odre_relleno', cantidad: falta })
  }
  return { partida: p, sucesos }
}
