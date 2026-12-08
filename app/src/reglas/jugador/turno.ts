// Los pasos del turno que son de esta pieza (contrato, seccion 7). El despachador llama a
// `iniciarTurno` (pasos 1 y 2), al `avanzarMundo` de mundo/ (paso 3) y a `cerrarTurno` (4 y 5); si
// en algun paso la fase queda en `muerto`, los siguientes no corren.

import {
  AVISOS, BIOMA, CORDURA_POR_TURNO_ERA_2, COSTO_BUSCAR, ENFERMEDAD, ENFERMEDADES, HIPOTERMIA, SEGUIDOR, VITALES,
} from '../catalogo'
import { contraer, danar, darItems } from '../comun'
import type { Azares, Partida, Resultado, Suceso } from '../tipos'
import { calcular } from './calculo'
import { bajar, gastarUso, luzEncendida } from './utiles'

// El seguidor que produce da una unidad (main.py:793-798); el catalogo no trae cantidad.
const UNIDADES_QUE_PRODUCE = 1

// Paso 1: se cobra el peso del equipo; si no alcanza, la energia queda en 0 (nunca rechaza).
// Paso 2: sube el contador de turnos; bajan los relojes de bendiciones y, con la antorcha
// encendida, sus usos; en la Era 2 la cordura baja. Ninguno de los dos depende de la Lanza de
// Obsidiana (en el prototipo quedaron metidos en su rama, core/player.py:181-188).
export function iniciarTurno(partida: Partida, _azar: Azares): Resultado {
  const sucesos: Suceso[] = []
  let p = bajar(partida, 'energia', calcular(partida.jugador).energiaPorTurno)
  p = { ...p, turno: p.turno + 1 }

  if (p.jugador.bendiciones.length > 0) {
    const bendiciones = []
    for (const b of p.jugador.bendiciones) {
      if (b.restan - 1 > 0) bendiciones.push({ id: b.id, restan: b.restan - 1 })
      else sucesos.push({ tipo: 'bendicion_termino', bendicion: b.id })
    }
    p = { ...p, jugador: { ...p.jugador, bendiciones } }
  }

  if (luzEncendida(p.jugador)) {
    const r = gastarUso(p, COSTO_BUSCAR.luz)
    p = r.partida
    sucesos.push(...r.sucesos)
  }

  if (p.era === 2) p = bajar(p, 'cordura', CORDURA_POR_TURNO_ERA_2)
  return { partida: p, sucesos }
}

// Paso 4: el seguidor produce si le toca; con abrigo se cura la hipotermia; las enfermedades
// hacen su dano en el orden del catalogo; en bioma frio y sin abrigo se tira la hipotermia.
// Paso 5: hambre en 0 quita vida; despues, sed en 0. Dos golpes separados.
// Al final, si sigue vivo, los avisos de la cronica. Todo dano pasa por `danar`.
export function cerrarTurno(partida: Partida, azar: Azares): Resultado {
  const sucesos: Suceso[] = []
  let p = partida
  const vivo = () => p.fase.tipo !== 'muerto'

  const seguidor = p.jugador.seguidor
  const produce = seguidor && SEGUIDOR[seguidor.id].produce
  if (seguidor && produce) {
    const reloj = seguidor.reloj + 1
    const toca = reloj >= produce.cadaTurnos
    p = { ...p, jugador: { ...p.jugador, seguidor: { id: seguidor.id, reloj: toca ? 0 : reloj } } }
    if (toca) {
      p = darItems(p, produce.item, UNIDADES_QUE_PRODUCE)
      sucesos.push({ tipo: 'seguidor_produjo', seguidor: seguidor.id, item: produce.item, cantidad: UNIDADES_QUE_PRODUCE })
    }
  }

  // Con abrigo, la hipotermia se quita antes del dano: ese turno ya no dana (respuesta del 2026-12-08).
  const abrigado = calcular(p.jugador).abrigado
  const hipotermia = HIPOTERMIA.enfermedad
  if (abrigado && p.jugador.enfermedades.includes(hipotermia)) {
    p = { ...p, jugador: { ...p.jugador, enfermedades: p.jugador.enfermedades.filter((e) => e !== hipotermia) } }
    sucesos.push({ tipo: 'curo', enfermedad: hipotermia })
  }

  for (const enfermedad of ENFERMEDADES) {
    if (!vivo()) break
    if (!p.jugador.enfermedades.includes(enfermedad)) continue
    const { vida = 0, hambre = 0, sed = 0, energia = 0 } = ENFERMEDAD[enfermedad].porTurno
    p = bajar(bajar(bajar(p, 'hambre', hambre), 'sed', sed), 'energia', energia)
    p = danar(p, vida, { tipo: 'enfermedad', enfermedad })
    sucesos.push({ tipo: 'dano_enfermedad', enfermedad, vida })
  }

  // Por dato: `frio` del bioma (en el prototipo, una lista de nombres que dejaba fuera a Picos
  // Alpinos, main.py:747) y `abriga` del equipo. Solo se tira si no se tiene.
  if (vivo() && BIOMA[p.mundo.bioma].frio && !abrigado && !p.jugador.enfermedades.includes(hipotermia)) {
    if (azar.mundo.prob(HIPOTERMIA.prob)) {
      const contagiado = contraer(p, hipotermia)
      if (contagiado !== p) {
        p = contagiado
        sucesos.push({ tipo: 'contrajo', enfermedad: hipotermia })
      }
    }
  }

  if (vivo() && p.jugador.hambre <= 0) {
    p = danar(p, VITALES.vidaPorHambre, { tipo: 'hambre' })
    sucesos.push({ tipo: 'hambre_dano', vida: VITALES.vidaPorHambre })
  }
  if (vivo() && p.jugador.sed <= 0) {
    p = danar(p, VITALES.vidaPorSed, { tipo: 'sed' })
    sucesos.push({ tipo: 'sed_dano', vida: VITALES.vidaPorSed })
  }

  // Los avisos, con el turno ya incrementado (main.py:736-743 y :804-807).
  if (vivo()) {
    if (p.turno % AVISOS.notaCada === 0) sucesos.push({ tipo: 'nota_cronica', variante: azar.texto.crudo() })
    if (p.turno % AVISOS.cadaTurnos === 0) {
      if (p.jugador.hambre < AVISOS.umbral) sucesos.push({ tipo: 'hambre_baja', variante: azar.texto.crudo() })
      if (p.jugador.sed < AVISOS.umbral) sucesos.push({ tipo: 'sed_baja', variante: azar.texto.crudo() })
    }
  }
  return { partida: p, sucesos }
}
