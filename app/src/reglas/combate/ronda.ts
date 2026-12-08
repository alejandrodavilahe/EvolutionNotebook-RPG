// Una ronda de combate: atacar, disparar, cubrir, huir y domesticar (main.py:419-540), el golpe que
// el enemigo da de vuelta (core/player.py:284-303) y lo que pasa al vencer. Cada ronda gasta turno;
// el turno lo corre el despachador despues del manejador.
//
// Al terminar un combate (victoria, huida o domesticar) se llama a `alTerminarCombate` de mundo/
// ANTES de volver la fase a `mapa`: esta pieza no escribe en `Mundo` a mano.

import { COMBATE, COSTO_FIJO, ENEMIGO, HITOS_DE_ACCION, TRIBU } from '../catalogo'
import { anotarHito, cambiarEstadistica, contraer, danar, darItems } from '../comun'
import { derivadas } from '../jugador'
import * as mundo from '../mundo'
import type {
  Azares, Desenlace, Enemigo, Fase, HitoId, Manejador, Partida, Resultado, Suceso,
} from '../tipos'
import { repartir } from './botin'

type FaseCombate = Extract<Fase, { tipo: 'combate' }>

// El despachador solo llama a estos manejadores en fase `combate`: otra fase es un defecto.
function faseCombate(partida: Partida): FaseCombate {
  if (partida.fase.tipo !== 'combate') throw new Error(`combate: se esperaba la fase combate y es ${partida.fase.tipo}`)
  return partida.fase
}

// Los hitos que anota vencer al jefe, leidos de la tabla HITOS_DE_ACCION (hoy, `fue_jefe`). El
// concepto que abren lo otorga `revisarConceptos` de jugador/: esta pieza no sabe de conceptos.
const HITOS_DEL_JEFE = (Object.entries(HITOS_DE_ACCION) as [HitoId, { tipo: string }[]][])
  .filter(([, fuentes]) => fuentes.some((f) => f.tipo === 'vencer_jefe'))
  .map(([hito]) => hito)

// --- el golpe que entra ------------------------------------------------------------------------

// max(1, parte entera de dano * factor - defensa), por `danar` con causa el enemigo. Si el golpe fue
// mayor a danoMinimoContagio y el enemigo declara `contagia`, se tira su probabilidad y `contraer`
// decide. El golpe que mata no contagia (contrato, seccion 15, respuesta 2 de la ola 2).
function golpeDeVuelta(
  partida: Partida, factor: number, tipo: 'recibio_golpe' | 'se_cubrio' | 'huida_fallida', azar: Azares,
): Resultado {
  const { enemigo } = faseCombate(partida)
  const datos: Enemigo = ENEMIGO[enemigo]
  const dano = Math.max(1, Math.floor(datos.dano * factor) - derivadas(partida).defensa)
  let p = danar(partida, dano, { tipo: 'enemigo', enemigo })
  const sucesos: Suceso[] = [{ tipo, enemigo, dano }]
  if (p.fase.tipo !== 'muerto' && dano > COMBATE.danoMinimoContagio && datos.contagia) {
    const { enfermedad, prob } = datos.contagia
    if (azar.mundo.prob(prob)) {
      const contagiado = contraer(p, enfermedad)
      if (contagiado !== p) {
        p = contagiado
        sucesos.push({ tipo: 'contrajo', enfermedad })
      }
    }
  }
  return { partida: p, sucesos }
}

// --- terminar un combate -----------------------------------------------------------------------

function terminar(partida: Partida, desenlace: Desenlace): Partida {
  const { origen, enemigo } = faseCombate(partida)
  const p = mundo.alTerminarCombate(partida, origen, enemigo, desenlace)
  return { ...p, fase: { tipo: 'mapa' } }
}

// Vencer a cualquier enemigo, tambien al jefe y por cualquier medio. Estado y azar en el orden del
// prototipo (main.py:439-457): trofeo, botin, hambre, flechas. Sucesos: vencio, trofeo, un obtuvo
// por renglon con cantidad mayor a 0, flechas_recuperadas si hubo, es_jefe.
function vencer(partida: Partida, azar: Azares): Resultado {
  const { enemigo, flechasDisparadas } = faseCombate(partida)
  const datos = ENEMIGO[enemigo]
  const sucesos: Suceso[] = [{ tipo: 'vencio', enemigo, variante: azar.texto.crudo() }]
  let p = partida

  if (datos.trofeo && !p.jugador.trofeos.includes(datos.trofeo)) {
    p = { ...p, jugador: { ...p.jugador, trofeos: [...p.jugador.trofeos, datos.trofeo] } }
    sucesos.push({ tipo: 'trofeo', trofeo: datos.trofeo })
  }

  const botin = repartir(p, datos.botin, azar)
  p = botin.partida
  sucesos.push(...botin.sucesos)

  p = cambiarEstadistica(p, 'hambre', COMBATE.hambreAlVencer, derivadas(p).hambreMax)

  // Cada flecha disparada en este combate se recupera con su probabilidad. Lo que se recupera es
  // lo que `disparar` cuesta.
  let recuperadas = 0
  for (let i = 0; i < flechasDisparadas; i++) if (azar.mundo.prob(COMBATE.probRecuperarFlecha)) recuperadas++
  if (recuperadas > 0) {
    for (const { item, cantidad } of COSTO_FIJO.disparar?.items ?? []) p = darItems(p, item, cantidad * recuperadas)
    sucesos.push({ tipo: 'flechas_recuperadas', cantidad: recuperadas })
  }

  if (enemigo === TRIBU.jefe) {
    p = { ...p, jugador: { ...p.jugador, tribu: { ...p.jugador.tribu, jefe: true } } }
    for (const hito of HITOS_DEL_JEFE) p = anotarHito(p, hito)
    sucesos.push({ tipo: 'es_jefe' })
  }

  return { partida: terminar(p, 'victoria'), sucesos }
}

// Atacar y disparar: el golpe al enemigo; si cae, vencer; si no, su golpe de vuelta.
function golpear(partida: Partida, dano: number, conArco: boolean, azar: Azares): Resultado {
  const f = faseCombate(partida)
  const p: Partida = {
    ...partida,
    fase: { ...f, vida: f.vida - dano, flechasDisparadas: f.flechasDisparadas + (conArco ? 1 : 0) },
  }
  const golpe: Suceso = conArco
    ? { tipo: 'disparo', enemigo: f.enemigo, dano }
    : { tipo: 'golpeo', enemigo: f.enemigo, dano }
  const r = f.vida - dano <= 0
    ? vencer(p, azar)
    : golpeDeVuelta(p, conArco ? COMBATE.factorGolpe.disparar : COMBATE.factorGolpe.atacar, 'recibio_golpe', azar)
  return { partida: r.partida, sucesos: [golpe, ...r.sucesos] }
}

// --- los manejadores ---------------------------------------------------------------------------

export const atacar: Manejador = (partida, _accion, azar) =>
  golpear(partida, derivadas(partida).dano, false, azar)

// La flecha es costo: la cobra el despachador. Aqui solo se cuenta.
export const disparar: Manejador = (partida, _accion, azar) =>
  golpear(partida, Math.floor(derivadas(partida).dano * COMBATE.factorDisparo), true, azar)

// No da otra ventaja que el factor (pendiente del corte 3).
export const cubrir: Manejador = (partida, _accion, azar) =>
  golpeDeVuelta(partida, COMBATE.factorGolpe.cubrir, 'se_cubrio', azar)

// La energia es costo: la cobra el despachador.
export const huir: Manejador = (partida, _accion, azar) => {
  const { enemigo } = faseCombate(partida)
  if (azar.mundo.prob(COMBATE.probHuir)) {
    return { partida: terminar(partida, 'huida'), sucesos: [{ tipo: 'huyo', enemigo, variante: azar.texto.crudo() }] }
  }
  return golpeDeVuelta(partida, COMBATE.factorGolpe.huidaFallida, 'huida_fallida', azar)
}

// `validar` ya comprobo que el enemigo declara seguidor y que esta debajo del umbral. La correa es
// costo. Reemplaza al seguidor que hubiera, como el prototipo (main.py:518). Sin golpe de vuelta.
export const domesticar: Manejador = (partida) => {
  const { enemigo } = faseCombate(partida)
  const seguidor = ENEMIGO[enemigo].seguidor
  if (!seguidor) throw new Error(`domesticar: ${enemigo} no declara seguidor y validar lo dejo pasar`)
  const p: Partida = { ...partida, jugador: { ...partida.jugador, seguidor: { id: seguidor, reloj: 0 } } }
  return { partida: terminar(p, 'domesticado'), sucesos: [{ tipo: 'domestico', enemigo, seguidor }] }
}
