// 11.7 del contrato: las reglas estan limpias. Esta prueba LEE los archivos de reglas/.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, test } from 'vitest'
import { ITEMS } from './catalogo'

const RAIZ = __dirname

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(carpeta, e.name)
    if (e.isDirectory()) return archivos(ruta)
    return e.name.endsWith('.ts') ? [ruta] : []
  })
}

const nombre = (ruta: string) => relative(RAIZ, ruta).split(sep).join('/')
const esPrueba = (ruta: string) => ruta.endsWith('.test.ts') || nombre(ruta).startsWith('pruebas/')
const TODOS = archivos(RAIZ)
const FUENTE = TODOS.filter((r) => !esPrueba(r))

// Los origenes de todo import: `from '...'`, `from "..."`, `import('...')` y `require('...')`.
function origenes(texto: string): string[] {
  const patrones = [/from\s+['"]([^'"]+)['"]/g, /import\s*\(\s*['"]([^'"]+)['"]/g, /require\s*\(\s*['"]([^'"]+)['"]/g, /import\s+['"]([^'"]+)['"]/g]
  return patrones.flatMap((p) => [...texto.matchAll(p)].map((m) => m[1]))
}

// Quita comentarios para no tropezar con una palabra escrita en prosa.
function sinComentarios(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
}

describe('11.7 las reglas estan limpias', () => {
  test('la prueba si esta leyendo archivos', () => {
    expect(FUENTE.length).toBeGreaterThan(10)
    expect(FUENTE.map(nombre)).toContain('aplicar.ts')
    expect(FUENTE.map(nombre)).toContain('jugador/index.ts')
  })

  test('sin el generador del sistema ni el reloj', () => {
    const prohibido = [/\bMath\s*\.\s*random\b/, /\bDate\b/, /\bperformance\b/]
    for (const ruta of TODOS.filter((r) => nombre(r) !== 'limpieza.test.ts')) {
      const texto = sinComentarios(readFileSync(ruta, 'utf8'))
      for (const patron of prohibido) expect(patron.test(texto), `${nombre(ruta)}: ${patron}`).toBe(false)
    }
  })

  test('sin imports de React, Electron, el DOM ni nada fuera de reglas/', () => {
    for (const ruta of FUENTE) {
      const texto = sinComentarios(readFileSync(ruta, 'utf8'))
      for (const origen of origenes(texto)) {
        expect(origen.startsWith('.'), `${nombre(ruta)} importa '${origen}'`).toBe(true)
        const destino = nombre(join(ruta, '..', origen))
        expect(destino.startsWith('..'), `${nombre(ruta)} sale de reglas/ con '${origen}'`).toBe(false)
      }
      expect(/\b(window|document|localStorage)\b/.test(texto), `${nombre(ruta)} toca el DOM`).toBe(false)
    }
  })

  test('sin ids de items escritos fuera del catalogo', () => {
    const fuera = FUENTE.filter((r) => !nombre(r).startsWith('catalogo/'))
    expect(fuera.length).toBeGreaterThan(5)
    const ids = new Set<string>(ITEMS)
    for (const ruta of fuera) {
      const texto = sinComentarios(readFileSync(ruta, 'utf8'))
      const literales = [...texto.matchAll(/['"`]([a-z0-9_]+)['"`]/g)].map((m) => m[1])
      const escritos = literales.filter((l) => ids.has(l))
      expect(escritos, `${nombre(ruta)} escribe ids de items a mano`).toEqual([])
    }
  })

  test('el codigo de las reglas no importa la fabrica de pruebas ni un archivo de prueba', () => {
    for (const ruta of FUENTE) {
      const destinos = origenes(sinComentarios(readFileSync(ruta, 'utf8'))).map((o) => nombre(join(ruta, '..', o)))
      for (const d of destinos) {
        expect(d.startsWith('pruebas/') || d.endsWith('.test'), `${nombre(ruta)} importa ${d}`).toBe(false)
      }
    }
  })

  // La frontera entre piezas, donde el compilador no llega: quien importa a quien.
  test('jugador/ no importa a mundo/ ni a combate/; mundo/ no importa a combate/; comun y catalogo, a ninguna', () => {
    const prohibidos: Record<string, string[]> = {
      'jugador/': ['mundo', 'combate', 'aplicar', 'partida'],
      'mundo/': ['combate', 'aplicar', 'partida'],
      'combate/': ['aplicar', 'partida'],
      'catalogo/': ['jugador', 'mundo/', 'combate/', 'aplicar', 'partida', 'comun', 'azar'],
      'comun.ts': ['jugador', 'mundo', 'combate', 'aplicar', 'partida'],
      'azar.ts': ['jugador', 'mundo', 'combate', 'aplicar', 'partida', 'comun', 'catalogo'],
    }
    for (const ruta of FUENTE) {
      const regla = Object.keys(prohibidos).find((k) => nombre(ruta).startsWith(k))
      if (!regla) continue
      const texto = sinComentarios(readFileSync(ruta, 'utf8'))
      const destinos = origenes(texto).map((o) => nombre(join(ruta, '..', o)))
      for (const destino of destinos) {
        for (const p of prohibidos[regla]) {
          const pisa = destino === p || destino.startsWith(p.endsWith('/') ? p : `${p}/`)
          expect(pisa, `${nombre(ruta)} importa ${destino}`).toBe(false)
        }
      }
    }
  })
})
