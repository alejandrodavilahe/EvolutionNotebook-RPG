// Las pruebas rojas de Combate (contrato, seccion 10, bloque "Quien orquesta": las que la fase 0
// dejo en "mitad"; encargo de la ola 2). Cada una es un defecto del prototipo y el nombre de la
// prueba dice cual. Se prueban las funciones de combate/ directamente, no a traves de `aplicar`.
// La quinta del encargo (el combate no avanzaba ningun turno) la cierra quien orquesta al integrar.

import { describe, expect, test } from 'vitest'
import {
  CAZADOR, COMBATE, COSTO_FIJO, ENEMIGO, LISTA_ENEMIGOS, LISTA_OPORTUNIDADES, SEGUIDORES, TRIBU, TROFEOS,
} from '../catalogo'
import { abrirCombate, cuantos } from '../comun'
import { derivadas } from '../jugador'
import { azares, partidaDePrueba, type Parcial } from '../pruebas/fabrica'
import type {
  Accion, Azares, EnemigoId, Jugador, OportunidadId, OrigenCombate, Partida, Resultado,
} from '../tipos'
import { manejadores, validar } from '.'

function correr(p: Partida, accion: Accion, azar: Azares = azares([])): Resultado {
  const m = manejadores[accion.tipo]
  if (!m) throw new Error(`combate/ no tiene manejador para '${accion.tipo}'`)
  return m(p, accion, azar)
}

interface OpcionesCombate { vida?: number; flechasDisparadas?: number; origen?: OrigenCombate; jugador?: Parcial<Jugador> }

// Una partida en combate contra `enemigo`, abierta como la abre el juego (`abrirCombate`), con la
// vida del enemigo y las flechas ya disparadas que diga la prueba.
function enCombate(enemigo: EnemigoId, o: OpcionesCombate = {}): Partida {
  const p = abrirCombate(partidaDePrueba({ jugador: o.jugador }), enemigo, o.origen ?? 'busqueda')
  if (p.fase.tipo !== 'combate') throw new Error('abrirCombate no abrio el combate')
  return { ...p, fase: { ...p.fase, vida: o.vida ?? p.fase.vida, flechasDisparadas: o.flechasDisparadas ?? 0 } }
}

const enOportunidad = (oportunidad: OportunidadId): Partida =>
  partidaDePrueba({ fase: { tipo: 'oportunidad', oportunidad } })

// El guion de un botin que sale en su minimo, renglon por renglon.
const botinMinimo = (e: EnemigoId): number[] => ENEMIGO[e].botin.map((b) => b.min)

const ATACAR: Accion = { tipo: 'atacar' }
const DISPARAR: Accion = { tipo: 'disparar' }
const DOMESTICAR: Accion = { tipo: 'domesticar' }
const APROVECHAR: Accion = { tipo: 'aprovechar' }
const RETAR: Accion = { tipo: 'retarJefe' }
const FLECHAS = COSTO_FIJO.disparar?.items ?? []

describe('Combate: las pruebas rojas', () => {
  // main.py:439, :485: el trofeo se daba si el NOMBRE del enemigo estaba en una lista de seis, y
  // de esos seis solo dos existian como enemigo. Ahora cada enemigo declara su familia.
  test('1. vencer a un enemigo de cada familia da su trofeo, y una sola vez', () => {
    const conTrofeo = LISTA_ENEMIGOS.filter((e) => e.trofeo)
    expect(new Set(conTrofeo.map((e) => e.trofeo))).toEqual(new Set(TROFEOS))
    for (const e of conTrofeo) {
      const r = correr(enCombate(e.id, { vida: 1 }), ATACAR, azares(botinMinimo(e.id)))
      expect(r.partida.jugador.trofeos, e.id).toEqual([e.trofeo])
      expect(r.sucesos, e.id).toContainEqual({ tipo: 'trofeo', trofeo: e.trofeo })

      const otra = correr(enCombate(e.id, { vida: 1, jugador: { trofeos: [e.trofeo!] } }), ATACAR, azares(botinMinimo(e.id)))
      expect(otra.partida.jugador.trofeos, `${e.id}, la segunda vez`).toEqual([e.trofeo])
      expect(otra.sucesos.filter((s) => s.tipo === 'trofeo'), `${e.id}, la segunda vez`).toEqual([])
    }
  })

  // main.py:515: domesticar comparaba el NOMBRE con cinco, y de esos solo tres existian.
  test('1b. domesticar a uno de cada familia deja su seguidor; el Cazador Leal lo deja su oportunidad', () => {
    const dados = new Set<string>()
    for (const e of LISTA_ENEMIGOS.filter((x) => x.seguidor)) {
      const p = enCombate(e.id, { vida: 1 })
      expect(validar(p, DOMESTICAR), e.id).toBeNull()
      const r = correr(p, DOMESTICAR)
      expect(r.partida.jugador.seguidor, e.id).toEqual({ id: e.seguidor, reloj: 0 })
      dados.add(e.seguidor!)
    }
    for (const o of LISTA_OPORTUNIDADES.filter((x) => x.especial === 'seguidor')) {
      const r = correr(enOportunidad(o.id), APROVECHAR, azares([1]))
      expect(r.partida.jugador.seguidor, o.id).toEqual({ id: CAZADOR.seguidor, reloj: 0 })
      dados.add(CAZADOR.seguidor)
    }
    expect(dados).toEqual(new Set(SEGUIDORES))
  })

  // main.py:430-437 contra :483-505: vencido cuerpo a cuerpo, el jefe no daba botin, ni hambre, ni
  // flechas; con arco si daba eso pero no lo hacia jefe ni daba Espiritualidad.
  test('2. vencer al jefe con atacar y con disparar da lo mismo: botin, hambre, flechas, trofeo, jefe y fue_jefe', () => {
    const jefe = TRIBU.jefe
    const jugador: Parcial<Jugador> = {
      hambre: 50, inventario: { [COMBATE.arco]: 1 },
      tribu: { miembro: true, reputacion: TRIBU.reputacionParaRetar, jefe: false },
    }
    // Dos flechas en el aire al caer el jefe: con atacar ya se habian disparado las dos; con
    // disparar, una antes y la que lo derriba. Se pierde la primera y se recupera la segunda: si
    // la que derriba no contara, el arco recuperaria una menos.
    const guion = [...botinMinimo(jefe), 0, 1]
    const cuerpo = correr(enCombate(jefe, { vida: 1, flechasDisparadas: 2, origen: 'tribu', jugador }), ATACAR, azares(guion))
    const arco = correr(enCombate(jefe, { vida: 1, flechasDisparadas: 1, origen: 'tribu', jugador }), DISPARAR, azares(guion))

    expect(arco.partida).toEqual(cuerpo.partida)
    expect(arco.sucesos.slice(1)).toEqual(cuerpo.sucesos.slice(1))

    const p = cuerpo.partida
    expect(p.fase).toEqual({ tipo: 'mapa' })
    expect(p.jugador.tribu.jefe).toBe(true)
    expect(p.jugador.hitos).toContain('fue_jefe')
    expect(p.jugador.trofeos).toEqual([ENEMIGO[jefe].trofeo])
    for (const b of ENEMIGO[jefe].botin) expect(cuantos(p, b.item), b.item).toBe(b.min)
    for (const f of FLECHAS) expect(cuantos(p, f.item)).toBe(f.cantidad)
    expect(p.jugador.hambre).toBe(50 + COMBATE.hambreAlVencer)
    expect(cuerpo.sucesos).toContainEqual({ tipo: 'es_jefe' })
  })

  // El mismo defecto, de frente y sin flechas: si el jefe no repartiera botin, en la 2 el guion se
  // descuadra y la prueba truena por el azar antes de afirmar nada. Aqui, sin flechas, el guion
  // solo trae el botin y lo que cae es la afirmacion.
  test('2b. el jefe vencido cuerpo a cuerpo reparte su botin', () => {
    const jefe = TRIBU.jefe
    expect(ENEMIGO[jefe].botin.length).toBeGreaterThan(0)
    const r = correr(enCombate(jefe, { vida: 1, origen: 'tribu', jugador: { tribu: { miembro: true, reputacion: TRIBU.reputacionParaRetar, jefe: false } } }), ATACAR, azares(botinMinimo(jefe)))
    for (const b of ENEMIGO[jefe].botin) {
      expect(cuantos(r.partida, b.item), b.item).toBe(b.min)
      expect(r.sucesos, b.item).toContainEqual({ tipo: 'obtuvo', item: b.item, cantidad: b.min })
    }
  })

  // main.py:399 y :595: el jefe y el canibal se escribian sueltos, y el duelo no fijaba la vida
  // maxima del jefe (quedaba en el 100 por omision de :513).
  test('3. retarJefe y la emboscada abren con abrirCombate: vida y vidaMax salen del catalogo', () => {
    const reto = correr(partidaDePrueba({
      jugador: { tribu: { miembro: true, reputacion: TRIBU.reputacionParaRetar, jefe: false } },
    }), RETAR)
    const vidaJefe = ENEMIGO[TRIBU.jefe].vida
    expect(reto.partida.fase).toEqual({
      tipo: 'combate', enemigo: TRIBU.jefe, vida: vidaJefe, vidaMax: vidaJefe, flechasDisparadas: 0, origen: 'tribu',
    })

    const humo = LISTA_OPORTUNIDADES.find((o) => o.especial === 'tribu')!
    const emboscada = correr(enOportunidad(humo.id), APROVECHAR, azares([1]))
    const vidaCanibal = ENEMIGO[TRIBU.emboscador].vida
    expect(emboscada.partida.fase).toEqual({
      tipo: 'combate', enemigo: TRIBU.emboscador, vida: vidaCanibal, vidaMax: vidaCanibal, flechasDisparadas: 0,
      origen: 'oportunidad',
    })
  })

  // core/player.py:292-297: la enfermedad dependia de que el nombre del enemigo tuviera "cobra",
  // "hiena"... Ahora sale del dato `contagia` y pasa por `contraer`.
  test('4. el contagio sale de Enemigo.contagia y de contraer; un enemigo sin contagia no contagia nunca', () => {
    for (const e of LISTA_ENEMIGOS) {
      // Un golpe completo, por encima del umbral, que no mata (vida 100, defensa 0).
      const golpe = Math.floor(e.dano * COMBATE.factorGolpe.atacar)
      expect(golpe, e.id).toBeGreaterThan(COMBATE.danoMinimoContagio)
      expect(golpe, e.id).toBeLessThan(partidaDePrueba().jugador.vida)

      const azar = azares([1])
      const r = correr(enCombate(e.id, { vida: 1000 }), ATACAR, azar)
      if (e.contagia) {
        expect(azar.mundo.pedidos(), e.id).toEqual([{ tipo: 'prob', p: e.contagia.prob }])
        expect(r.partida.jugador.enfermedades, e.id).toEqual([e.contagia.enfermedad])
        expect(r.sucesos, e.id).toContainEqual({ tipo: 'contrajo', enfermedad: e.contagia.enfermedad })
      } else {
        expect(azar.mundo.pedidos(), e.id).toEqual([])
        expect(r.partida.jugador.enfermedades, e.id).toEqual([])
      }
    }
  })

  // core/player.py:290: "dmg_received > 4". El umbral es dato: un golpe de exactamente
  // danoMinimoContagio no contagia; uno mas, si.
  test('4b. el umbral del contagio es danoMinimoContagio, contado sobre el golpe que entra', () => {
    const mamba: EnemigoId = 'mamba_negra'
    expect(ENEMIGO[mamba].contagia).toBeDefined()
    // Defensa 10 (el lobo seguidor) y 11 (botas y abrigo): entran 5 y 4.
    const conLobo = enCombate(mamba, { vida: 1000, jugador: { seguidor: { id: 'lobo', reloj: 0 } } })
    const conRopa = enCombate(mamba, {
      vida: 1000,
      jugador: { inventario: { botas_piel: 1, abrigo_basico: 1 }, equipo: { pies: 'botas_piel', cuerpo: 'abrigo_basico' } },
    })
    const entra = (p: Partida) => Math.floor(ENEMIGO[mamba].dano * COMBATE.factorGolpe.atacar) - derivadas(p).defensa
    expect(entra(conLobo)).toBe(COMBATE.danoMinimoContagio + 1)
    expect(entra(conRopa)).toBe(COMBATE.danoMinimoContagio)

    const arriba = azares([1])
    correr(conLobo, ATACAR, arriba)
    expect(arriba.mundo.pedidos()).toEqual([{ tipo: 'prob', p: ENEMIGO[mamba].contagia!.prob }])

    const justo = azares([1])
    const r = correr(conRopa, ATACAR, justo)
    expect(justo.mundo.pedidos()).toEqual([])
    expect(r.partida.jugador.enfermedades).toEqual([])
  })
})
