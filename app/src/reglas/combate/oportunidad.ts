// Las oportunidades (main.py:564-620): aprovechar e ignorar. `ignorar` tambien sirve en la fase
// `decision`: solo vuelve al mapa.

import { CAZADOR, OPORTUNIDAD, TRIBU } from '../catalogo'
import { abrirCombate, cambiarEstadistica, contraer } from '../comun'
import { derivadas } from '../jugador'
import type { Azares, Manejador, Partida, Resultado, Suceso } from '../tipos'
import { repartir } from './botin'
import { unirseATribu } from './tribu'

// La energia y los items de la oportunidad son costo: los cobra el despachador. Estado y azar en el
// orden del prototipo: botin, lo que sube, riesgo, especial (main.py:569-617). Sucesos:
// oportunidad_aprovechada, los obtuvo, contrajo si hubo, y lo del especial.
export const aprovechar: Manejador = (partida, _accion, azar) => {
  if (partida.fase.tipo !== 'oportunidad') throw new Error(`aprovechar: la fase es ${partida.fase.tipo}`)
  const o = OPORTUNIDAD[partida.fase.oportunidad]
  const sucesos: Suceso[] = [{ tipo: 'oportunidad_aprovechada', oportunidad: o.id }]
  let p: Partida = { ...partida, fase: { tipo: 'mapa' } }

  const botin = repartir(p, o.botin ?? [], azar)
  p = botin.partida
  sucesos.push(...botin.sucesos)

  if (o.sube?.hambre) p = cambiarEstadistica(p, 'hambre', o.sube.hambre, derivadas(p).hambreMax)
  if (o.sube?.sed) p = cambiarEstadistica(p, 'sed', o.sube.sed, derivadas(p).sedMax)

  // El riesgo se tira siempre y `contraer` decide, como al consumir.
  if (o.riesgo && azar.mundo.prob(o.riesgo.prob)) {
    const contagiado = contraer(p, o.riesgo.enfermedad)
    if (contagiado !== p) {
      p = contagiado
      sucesos.push({ tipo: 'contrajo', enfermedad: o.riesgo.enfermedad })
    }
  }

  const especial = o.especial === 'tribu' ? humo(p, azar) : o.especial === 'seguidor' ? cazador(p, azar) : null
  if (especial) {
    p = especial.partida
    sucesos.push(...especial.sucesos)
  }
  return { partida: p, sucesos }
}

// El humo en el horizonte: emboscada del canibal o entrar a la tribu.
function humo(partida: Partida, azar: Azares): Resultado {
  if (azar.mundo.prob(TRIBU.probEmboscada)) {
    const enemigo = TRIBU.emboscador
    return {
      partida: abrirCombate(partida, enemigo, 'oportunidad'),
      sucesos: [
        { tipo: 'emboscada', enemigo },
        { tipo: 'combate_inicio', enemigo, origen: 'oportunidad', variante: azar.texto.crudo() },
      ],
    }
  }
  return unirseATribu(partida)
}

// El cazador herido: con su probabilidad se vuelve seguidor, y reemplaza al que hubiera. La Carne
// Asada es costo declarado en la oportunidad.
function cazador(partida: Partida, azar: Azares): Resultado {
  if (azar.mundo.prob(CAZADOR.prob)) {
    return {
      partida: { ...partida, jugador: { ...partida.jugador, seguidor: { id: CAZADOR.seguidor, reloj: 0 } } },
      sucesos: [{ tipo: 'seguidor_nuevo', seguidor: CAZADOR.seguidor }],
    }
  }
  return { partida, sucesos: [{ tipo: 'cazador_se_fue' }] }
}

// Vuelve al mapa sin gastar turno.
export const ignorar: Manejador = (partida) => ({ partida: { ...partida, fase: { tipo: 'mapa' } }, sucesos: [{ tipo: 'ignoro' }] })
