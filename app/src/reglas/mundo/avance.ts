// Paso 3 del turno, `avanzarMundo`, y lo que le pasa al mapa al terminar un combate.
//
// Orden dentro del paso, como el prototipo (main.py:729-790; contrato, seccion 15, "Respuestas
// durante la ola 1"):
//   1. Solo si el turno, ya incrementado por `iniciarTurno`, es par: trampas, despues migraciones.
//   2. Cada turno: el clima. Si su dano mata, lo que sigue ya no corre.
//   3. Cada turno: los huertos.

import {
  AVANCE_MUNDO_CADA, BIOMA, CLIMA, CLIMA_REGLAS, ENEMIGOS_MIGRACION, HUERTO, MIGRACION,
} from '../catalogo'
import {
  cambiarCasillaActual, cambiarEstadistica, casillaEn, danar, nivelCampamentoAqui,
} from '../comun'
import { derivadas } from '../jugador'
import type {
  Azares, Casilla, Desenlace, EnemigoId, OrigenCombate, Partida, Resultado, Suceso,
} from '../tipos'
import { trampaDe } from './acciones'

export function avanzarMundo(partida: Partida, azar: Azares): Resultado {
  const sucesos: Suceso[] = []
  let p = partida
  const paso = (r: Resultado): void => {
    p = r.partida
    sucesos.push(...r.sucesos)
  }
  if (p.turno % AVANCE_MUNDO_CADA === 0) {
    paso(avanzarTrampas(p, azar))
    paso(avanzarMigraciones(p, azar))
  }
  paso(avanzarClima(p, azar))
  if (p.fase.tipo === 'muerto') return { partida: p, sucesos }
  paso(avanzarHuertos(p))
  return { partida: p, sucesos }
}

// En cada avance la trampa primero sube `avances`; si ya llego al minimo y no tiene presa, tira
// (el avance 10 ya tira, core/world.py:276-282). La presa se elige del botin de la trampa.
function avanzarTrampas(partida: Partida, azar: Azares): Resultado {
  const sucesos: Suceso[] = []
  let casillas: Casilla[] | null = null
  partida.mundo.casillas.forEach((casilla, i) => {
    const puesta = casilla.trampa
    if (!puesta) return
    const trampa = trampaDe(puesta.item)
    if (!trampa) throw new Error(`avanzarMundo: '${puesta.item}' esta puesta y no es trampa`)
    const avances = puesta.avances + 1
    let botin = puesta.botin
    if (avances >= trampa.avancesMinimos && !botin && azar.mundo.prob(trampa.prob)) {
      botin = azar.mundo.elegir(trampa.botin)
      sucesos.push({ tipo: 'trampa_capturo', trampa: puesta.item })
    }
    casillas ??= partida.mundo.casillas.slice()
    casillas[i] = { ...casilla, trampa: botin ? { ...puesta, avances, botin } : { ...puesta, avances } }
  })
  if (!casillas) return { partida, sucesos }
  return { partida: { ...partida, mundo: { ...partida.mundo, casillas } }, sucesos }
}

// Las que hay bajan `restan` y se van al llegar a 0; despues, si caben, puede aparecer una nueva
// fuera del agua (core/world.py:288-309). La nueva no baja en el avance en que aparece.
function avanzarMigraciones(partida: Partida, azar: Azares): Resultado {
  const sucesos: Suceso[] = []
  const migraciones: Partida['mundo']['migraciones'] = []
  for (const m of partida.mundo.migraciones) {
    if (m.restan - 1 > 0) migraciones.push({ ...m, restan: m.restan - 1 })
    else sucesos.push({ tipo: 'migracion_se_fue', enemigo: m.enemigo })
  }
  if (migraciones.length < MIGRACION.maximo && azar.mundo.prob(MIGRACION.prob)) {
    const lado = partida.mundo.lado
    const x = azar.mundo.entero(0, lado - 1)
    const y = azar.mundo.entero(0, lado - 1)
    if (!MIGRACION.terrenoProhibido.includes(casillaEn(partida, x, y).terreno)) {
      const enemigo = azar.mundo.elegir(ENEMIGOS_MIGRACION)
      migraciones.push({ x, y, enemigo, restan: MIGRACION.avances })
      sucesos.push({ tipo: 'migracion_aparecio', enemigo, x, y })
    }
  }
  if (migraciones.length === 0 && partida.mundo.migraciones.length === 0) return { partida, sucesos }
  return { partida: { ...partida, mundo: { ...partida.mundo, migraciones } }, sucesos }
}

// Un cambio de estado por turno (catalogo/mundo.ts, CLIMA_REGLAS):
//   calma  -> con `probInicio`, aviso con un clima del bioma y su duracion.
//   aviso  -> activo con restan = duracion; ese turno no dana.
//   activo -> restan baja 1; en 0 se disipa sin danar; si no, dana segun el resguardo.
function avanzarClima(partida: Partida, azar: Azares): Resultado {
  const actual = partida.mundo.clima
  const con = (clima: Partida['mundo']['clima']): Partida => ({ ...partida, mundo: { ...partida.mundo, clima } })

  if (actual.estado === 'calma') {
    const climas = BIOMA[partida.mundo.bioma].climas
    if (!azar.mundo.prob(CLIMA_REGLAS.probInicio) || climas.length === 0) return { partida, sucesos: [] }
    const clima = azar.mundo.elegir(climas)
    const duracion = azar.mundo.entero(CLIMA[clima].duracionMin, CLIMA[clima].duracionMax)
    return { partida: con({ estado: 'aviso', clima, duracion }), sucesos: [{ tipo: 'clima_aviso', clima }] }
  }
  if (actual.estado === 'aviso') {
    return {
      partida: con({ estado: 'activo', clima: actual.clima, restan: actual.duracion }),
      sucesos: [{ tipo: 'clima_inicio', clima: actual.clima }],
    }
  }

  const { clima } = actual
  const restan = actual.restan - 1
  if (restan <= 0) return { partida: con({ estado: 'calma' }), sucesos: [{ tipo: 'clima_fin', clima }] }
  let p = con({ estado: 'activo', clima, restan })
  // El resguardo es el nivel de campamento AQUI: fuera de su casilla se esta a la intemperie.
  // A la intemperie el golpe quita vida y energia (`clima_dano`, main.py:767); en un campamento que
  // no cubre del todo solo quita vida (`clima_dano_leve`, main.py:770). Los sucesos llevan los
  // numeros nominales de la tabla.
  const nivel = nivelCampamentoAqui(p)
  const vida = CLIMA_REGLAS.dano[nivel].vida
  const energia = nivel === 0 ? CLIMA_REGLAS.dano[nivel].energia : 0
  if (vida === 0 && energia === 0) return { partida: p, sucesos: [{ tipo: 'clima_resguardo', clima }] }
  const sucesos: Suceso[] = [nivel === 0
    ? { tipo: 'clima_dano', clima, vida, energia }
    : { tipo: 'clima_dano_leve', clima, vida }]
  p = danar(p, vida, { tipo: 'clima', clima })
  if (p.fase.tipo === 'muerto') return { partida: p, sucesos }
  p = cambiarEstadistica(p, 'energia', -energia, derivadas(p).energiaMax)
  return { partida: p, sucesos }
}

// Cada huerto crece hasta el tope; al llegar, avisa una vez.
function avanzarHuertos(partida: Partida): Resultado {
  const sucesos: Suceso[] = []
  let casillas: Casilla[] | null = null
  partida.mundo.casillas.forEach((casilla, i) => {
    const huerto = casilla.huerto
    if (!huerto || huerto.crecimiento >= HUERTO.tope) return
    const crecimiento = Math.min(HUERTO.tope, huerto.crecimiento + HUERTO.crecimientoPorTurno)
    if (crecimiento >= HUERTO.tope) sucesos.push({ tipo: 'huerto_listo' })
    casillas ??= partida.mundo.casillas.slice()
    casillas[i] = { ...casilla, huerto: { crecimiento } }
  })
  if (!casillas) return { partida, sucesos }
  return { partida: { ...partida, mundo: { ...partida.mundo, casillas } }, sucesos }
}

// Lo llama combate/ al terminar un combate, ANTES de volver la fase a `mapa`. Es el unico sitio
// que decide que le pasa al mapa (contrato, seccion 15, punto 5):
//   victoria sobre un guardian         -> su casilla (donde esta el jugador) queda agotada
//   victoria o domesticar, migracion   -> sale de la lista la primera de esta casilla con ese
//                                         enemigo; si ya caduco, nada. Nunca agota la casilla.
//   lo demas                           -> nada (buscar ya agoto la casilla al abrir el combate)
export function alTerminarCombate(
  partida: Partida, origen: OrigenCombate, enemigo: EnemigoId, desenlace: Desenlace,
): Partida {
  if (origen === 'guardian' && desenlace === 'victoria') return cambiarCasillaActual(partida, { agotada: true })
  if (origen === 'migracion' && (desenlace === 'victoria' || desenlace === 'domesticado')) {
    const { x, y } = partida.mundo.posicion
    const i = partida.mundo.migraciones.findIndex((m) => m.x === x && m.y === y && m.enemigo === enemigo)
    if (i < 0) return partida
    const migraciones = partida.mundo.migraciones.filter((_, j) => j !== i)
    return { ...partida, mundo: { ...partida.mundo, migraciones } }
  }
  return partida
}
