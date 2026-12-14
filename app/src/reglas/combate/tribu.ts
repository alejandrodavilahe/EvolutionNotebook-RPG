// La tribu (main.py:394-408 y :592-601): donar, retar al jefe y unirse.

import { TRIBU } from '../catalogo'
import { abrirCombate, cambiarLugar, otorgarCampamento } from '../comun'
import type { Accion, Manejador, MotivoRechazo, Partida, Resultado } from '../tipos'

// donarTribu y retarJefe. La carne de la donacion es costo: no se revisa aqui.
export function validarTribu(partida: Partida, accion: Accion): MotivoRechazo | null {
  const tribu = partida.jugador.tribu
  if (!tribu.miembro) return 'no_es_miembro'
  if (tribu.jefe) return 'ya_es_jefe'
  if (accion.tipo === 'retarJefe' && tribu.reputacion < TRIBU.reputacionParaRetar) return 'reputacion_insuficiente'
  return null
}

// El suceso lleva la reputacion nueva, ya sumada (main.py:406).
export const donarTribu: Manejador = (partida) => {
  const tribu = { ...partida.jugador.tribu, reputacion: partida.jugador.tribu.reputacion + TRIBU.reputacionPorDonar }
  return {
    partida: { ...partida, jugador: { ...partida.jugador, tribu } },
    sucesos: [{ tipo: 'tribu_donacion', reputacion: tribu.reputacion }],
  }
}

// El duelo con el jefe: su vida y su vida maxima salen del catalogo por `abrirCombate`.
export const retarJefe: Manejador = (partida, _accion, azar) => ({
  partida: abrirCombate(partida, TRIBU.jefe, 'tribu'),
  sucesos: [
    { tipo: 'reto_jefe' },
    { tipo: 'combate_inicio', enemigo: TRIBU.jefe, origen: 'tribu', variante: azar.texto.crudo() },
  ],
})

// Entrar a la tribu por el humo en el horizonte. El campamento (que anota `tuvo_campamento`) y la
// etiqueta del lugar pasan por comun.ts.
//
// PROVISIONAL (contrato, seccion 15, respuesta 5 de la ola 2): siendo ya miembro o jefe, se porta
// el prototipo tal cual (main.py:597-601): la reputacion vuelve a la inicial y `jefe` no se toca.
// Espera la ratificacion del dueno; si cambia, cambia este renglon y su prueba nombrada
// "PROVISIONAL: el humo siendo ya miembro o jefe...".
export function unirseATribu(partida: Partida): Resultado {
  const tribu = { ...partida.jugador.tribu, miembro: true, reputacion: TRIBU.reputacionInicial }
  let p: Partida = { ...partida, jugador: { ...partida.jugador, tribu } }
  p = otorgarCampamento(p, TRIBU.campamentoAlUnirse)
  p = cambiarLugar(p, TRIBU.lugarAlUnirse)
  return { partida: p, sucesos: [{ tipo: 'tribu_union' }] }
}
