// Contrato, seccion 10, bloque "Terminal 3: textos": los tres defectos del prototipo, como pruebas.
//   1. Mensajes en espanol mezclados con las reglas (core/player.py:323-460, todo main.py).
//   2. Erratas: "gita", "CONTRAL", "Eregir", "Adversion" (core/narrative.py:54, main.py:400, :1042, :635).
//   3. search() y pass_turn() devuelven None y ese None sale en el mensaje de viaje
//      (core/player.py:276, main.py:550).
// Este archivo es ASCII: lo que lleva acento se escribe con \u.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, test } from 'vitest'
import { BIOMAS, CLAVES_DE_TEXTO, LUGARES, RECETAS } from '../reglas/catalogo'
import {
  CAMPOS_SUCESO, TIPOS_CAUSA_MUERTE, TIPOS_SUCESO,
  type CausaMuerte, type ClaseCampo, type Suceso, type TipoSuceso,
} from '../reglas/tipos'
import en from './en.json'
import es from './es.json'
import { CAMPOS_CAUSA, IDIOMAS, narrar, type Idioma } from './narrar'

type Seccion = Record<string, string | string[]>
const TEXTOS = { es, en } as unknown as Record<Idioma, Record<string, Seccion>>

// ---------------------------------------------------------------------------------------------
// Muestras: sucesos completos, con todos sus campos. Entre todas recorren cada id de cada campo,
// cada causa de muerte y cada variante de cada idioma.
// ---------------------------------------------------------------------------------------------

const NUMERO = 7
const ids = (seccion: string): readonly string[] => CLAVES_DE_TEXTO[seccion]

function causa(k: number): CausaMuerte {
  const tipo = TIPOS_CAUSA_MUERTE[k % TIPOS_CAUSA_MUERTE.length]
  const salida: Record<string, unknown> = { tipo }
  for (const [campo, seccion] of Object.entries(CAMPOS_CAUSA[tipo] as Record<string, string>)) {
    salida[campo] = ids(seccion)[k % ids(seccion).length]
  }
  return salida as CausaMuerte
}

function valor(clase: ClaseCampo, k: number): unknown {
  switch (clase) {
    case 'numero': return NUMERO
    case 'variante': return 0
    case 'causa': return causa(k)
    case 'lista:receta': return [RECETAS[k % RECETAS.length], RECETAS[(k + 1) % RECETAS.length]]
    default: return ids(clase)[k % ids(clase).length]
  }
}

// Cuantas vueltas hacen falta para pasar por todos los valores del campo mas largo.
function vueltas(tipo: TipoSuceso): number {
  const largo = (clase: ClaseCampo) =>
    clase === 'causa' ? TIPOS_CAUSA_MUERTE.length
      : clase === 'lista:receta' ? RECETAS.length
        : clase in CLAVES_DE_TEXTO ? ids(clase).length : 1
  return Math.max(1, ...Object.values(CAMPOS_SUCESO[tipo] as Record<string, ClaseCampo>).map(largo))
}

function cuantasVariantes(tipo: TipoSuceso): number {
  if (!('variante' in CAMPOS_SUCESO[tipo])) return 1
  return Math.max(...IDIOMAS.map((i) => {
    const t = TEXTOS[i].suceso[tipo]
    return Array.isArray(t) ? t.length : 1
  }))
}

function muestras(tipo: TipoSuceso): Suceso[] {
  const salida: Suceso[] = []
  for (let k = 0; k < vueltas(tipo); k++) {
    for (let v = 0; v < cuantasVariantes(tipo); v++) {
      const s: Record<string, unknown> = { tipo }
      for (const [campo, clase] of Object.entries(CAMPOS_SUCESO[tipo] as Record<string, ClaseCampo>)) {
        s[campo] = clase === 'variante' ? v : valor(clase, k)
      }
      salida.push(s as Suceso)
    }
  }
  return salida
}

const TODAS = TIPOS_SUCESO.flatMap(muestras)

// ---------------------------------------------------------------------------------------------
// Lo que la prueba espera, armado aqui con lookups directos a los JSON (no con el codigo de
// narrar.ts): la variante es el resto de la division; un numero se pinta tal cual; un id, con su
// seccion; una lista de recetas, con sus nombres separados por coma; la causa, con `causa.<tipo>`.
// Dos sucesos llevan despues de su texto, separado por un espacio, el texto propio de su id.
// ---------------------------------------------------------------------------------------------

const TEXTO_PROPIO: Partial<Record<TipoSuceso, [string, string]>> = {
  clima_aviso: ['clima', 'aviso_clima'],
  avisto_oportunidad: ['oportunidad', 'descripcion_oportunidad'],
}

function elegido(texto: string | string[], variante: unknown): string {
  if (!Array.isArray(texto)) return texto
  return texto[(typeof variante === 'number' ? variante : 0) % texto.length] ?? ''
}

function pintado(clase: ClaseCampo, v: unknown, i: Idioma): string {
  const T = TEXTOS[i]
  if (clase === 'numero') return String(v)
  if (clase === 'lista:receta') return (v as string[]).map((id) => T.receta[id]).join(', ')
  if (clase === 'causa') {
    const c = v as Record<string, string>
    return (T.causa[c.tipo] as string).replace(/\{(\w+)\}/g, (_, campo: string) => T[campo][c[campo]] as string)
  }
  return T[clase][v as string] as string
}

function esperado(s: Suceso, i: Idioma): string {
  const campos = CAMPOS_SUCESO[s.tipo] as Record<string, ClaseCampo>
  const datos = s as unknown as Record<string, unknown>
  const plantilla = elegido(TEXTOS[i].suceso[s.tipo], datos.variante)
  // Un parametro que no es campo del suceso lo reporta su propia prueba (textos.test.ts); aqui se
  // deja como esta para no tronar antes de comparar.
  let texto = plantilla.replace(/\{(\w+)\}/g, (todo, campo: string) =>
    campo in campos && campos[campo] !== 'variante' ? pintado(campos[campo], datos[campo], i) : todo)
  const propio = TEXTO_PROPIO[s.tipo]
  if (propio) texto += ` ${TEXTOS[i][propio[1]][datos[propio[0]] as string]}`
  return texto
}

const describir = (s: Suceso) => JSON.stringify(s)

// ---------------------------------------------------------------------------------------------
// 1. Mensajes en espanol mezclados con las reglas
// ---------------------------------------------------------------------------------------------

describe('defecto 1: el texto no vive en las reglas', () => {
  test('la prueba recorre todos los sucesos', () => {
    expect(new Set(TODAS.map((s) => s.tipo)).size).toBe(TIPOS_SUCESO.length)
  })

  test('narrar arma cada suceso con los textos del idioma pedido', () => {
    for (const s of TODAS) {
      for (const i of IDIOMAS) expect(narrar(s, i), `${i} ${describir(s)}`).toBe(esperado(s, i))
    }
  })

  test('el mismo suceso dice cosas distintas en espanol y en ingles', () => {
    for (const s of TODAS) expect(narrar(s, 'es'), describir(s)).not.toBe(narrar(s, 'en'))
  })

  test('ejemplos escritos a mano, sin pasar por la tabla de la prueba', () => {
    expect(narrar({ tipo: 'obtuvo', item: 'fibra', cantidad: 3 }, 'es')).toBe('Obtienes Fibra x3.')
    expect(narrar({ tipo: 'obtuvo', item: 'fibra', cantidad: 3 }, 'en')).toBe('You get Fiber x3.')
    expect(narrar({ tipo: 'rechazo', motivo: 'sin_energia' }, 'en')).toBe(en.rechazo.sin_energia)
    expect(narrar({ tipo: 'ideo', recetas: ['antorcha', 'odre'] }, 'en'))
      .toBe('Eureka! You note it down in the notebook: Torch, Waterskin.')
    expect(narrar({ tipo: 'murio', causa: { tipo: 'enemigo', enemigo: 'coyote' } }, 'en'))
      .toBe('You are dead. Cause of death: Savagely killed by the Coyote.')
  })

  // `dano_enfermedad` puede llegar con vida 0 (respuesta de Orquestador durante la ola 1): su
  // texto tiene que leerse bien, sin un "(Vida -0)".
  test('el dano de una enfermedad que llega con vida 0 no pinta un 0 ni un -0', () => {
    for (const enfermedad of CLAVES_DE_TEXTO.enfermedad) {
      for (const i of IDIOMAS) {
        const texto = narrar({ tipo: 'dano_enfermedad', enfermedad, vida: 0 } as Suceso, i)
        expect(texto, `${i} ${enfermedad}`).not.toBe('')
        expect(texto, `${i} ${enfermedad}`).not.toMatch(/(?<![0-9])-?0(?![0-9])/)
      }
    }
  })

  test('la variante es el resto de la division, tambien con el crudo mas grande', () => {
    const variantes: unknown = es.suceso.busco_nada
    expect(Array.isArray(variantes) ? variantes.length : 0).toBeGreaterThan(1)
    const n = (variantes as string[]).length
    const crudo = 4294967295
    expect(narrar({ tipo: 'busco_nada', variante: crudo }, 'es')).toBe((variantes as string[])[crudo % n])
    expect(narrar({ tipo: 'busco_nada', variante: n + 1 }, 'es')).toBe((variantes as string[])[1])
  })

  test('el aviso de clima y la oportunidad pintan el texto propio de su id', () => {
    for (const clima of CLAVES_DE_TEXTO.clima) {
      for (const i of IDIOMAS) {
        const texto = narrar({ tipo: 'clima_aviso', clima } as Suceso, i)
        expect(TEXTOS[i].aviso_clima[clima], `${i} ${clima}`).not.toBe('')
        expect(texto, `${i} ${clima}`).toContain(TEXTOS[i].aviso_clima[clima] as string)
      }
    }
    for (const oportunidad of CLAVES_DE_TEXTO.oportunidad) {
      for (const i of IDIOMAS) {
        const texto = narrar({ tipo: 'avisto_oportunidad', oportunidad } as Suceso, i)
        expect(TEXTOS[i].descripcion_oportunidad[oportunidad], `${i} ${oportunidad}`).not.toBe('')
        expect(texto, `${i} ${oportunidad}`).toContain(TEXTOS[i].descripcion_oportunidad[oportunidad] as string)
      }
    }
  })

  // La otra mitad: lo que se muestra no se escribe en reglas/. Esta prueba no reconoce el espanol:
  // busca lo que lo delataba en el prototipo (acentos, enes, signos de apertura) en el codigo sin
  // comentarios. Una frase sin nada de eso ("Te faltan materiales") pasa.
  // Y da dos falsos positivos conocidos, que reporta aunque no son texto para el jugador:
  //   - un comentario al final de una linea sin espacio antes o despues de las barras
  //     (`x = 1 //con acento` o `x = 1// con acento`): no se quita, y su acento se cuenta;
  //   - el mensaje de un `throw new Error('...')` con acento, que es para quien programa.
  // Los dos se arreglan en el codigo: un espacio a cada lado de las barras, y el mensaje sin acento.
  test('el codigo de reglas/, quitando comentarios, no trae acentos, enes ni signos de apertura', () => {
    const RAIZ = join(__dirname, '..', 'reglas')
    const archivos = (carpeta: string): string[] => readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
      const ruta = join(carpeta, e.name)
      return e.isDirectory() ? archivos(ruta) : e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [ruta] : []
    })
    const nombre = (ruta: string) => relative(RAIZ, ruta).split(sep).join('/')
    const fuente = archivos(RAIZ).filter((r) => !nombre(r).startsWith('pruebas/'))
    expect(fuente.map(nombre)).toContain('aplicar.ts')
    const sinComentarios = (t: string) =>
      t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
    const malos: string[] = []
    for (const ruta of fuente) {
      const lineas = sinComentarios(readFileSync(ruta, 'utf8')).split('\n')
      for (const linea of lineas) if (/[^\x00-\x7f]/.test(linea)) malos.push(`${nombre(ruta)}: ${linea.trim()}`)
    }
    expect(malos).toEqual([])
  })
})

// ---------------------------------------------------------------------------------------------
// 2. Erratas del prototipo
// ---------------------------------------------------------------------------------------------

// Todos los textos de los dos idiomas, con su lugar.
function* todos(): Generator<[string, string]> {
  for (const i of IDIOMAS) {
    for (const [seccion, claves] of Object.entries(TEXTOS[i])) {
      for (const [clave, valor] of Object.entries(claves)) {
        for (const t of Array.isArray(valor) ? valor : [valor]) yield [`${i}.${seccion}.${clave}`, t]
      }
    }
  }
}

const ERRATAS: [string, RegExp][] = [
  ['gita', /\bgita\b/i],                       // core/narrative.py:54, "El estomago gita vacio"
  ['contral', /\bcontral\b/i],                 // main.py:400, "EXIGIENDO EL CONTRAL"
  ['eregir', /\beregir\b/i],                   // main.py:1042, boton de la Forja
  ['adversion', /\badversi[o\u00f3]n\b/i],     // main.py:635, al salir del crafteo
]

describe('defecto 2: las erratas del prototipo', () => {
  test('ningun texto, en ningun idioma, trae una de las cuatro erratas', () => {
    const malos: string[] = []
    for (const [donde, texto] of todos()) {
      for (const [errata, patron] of ERRATAS) if (patron.test(texto)) malos.push(`${errata} en ${donde}`)
    }
    expect(malos).toEqual([])
  })

  // "Eregir" y "Adversion" eran textos de pantalla y no tienen clave en este corte (contrato,
  // seccion 15, "Respuestas durante la ola 1"). Las otras dos se portaron: aqui se fija que
  // llegaron corregidas y no que se perdieron.
  test('los dos textos que traian errata estan portados con la correccion', () => {
    expect(([] as unknown[]).concat(es.suceso.hambre_baja).some((t) => /\bgrita\b/.test(String(t)))).toBe(true)
    expect(es.suceso.reto_jefe as string).toMatch(/\bcontrol\b/i)
  })
})

// ---------------------------------------------------------------------------------------------
// 3. Un valor sin resolver que se cuela al mensaje
// ---------------------------------------------------------------------------------------------

// Lo que delata un valor que no se tradujo: lo que pinta JavaScript (y Python) de un valor que
// falta o no es texto, una llave sin resolver, o un id crudo (los ids llevan guion bajo; los
// nombres, no).
const CRUDO = /\bNone\b|\bundefined\b|\bnull\b|\bNaN\b|\[object |[{}_]/

describe('defecto 3: ningun valor sin resolver sale en el mensaje', () => {
  test('el mensaje de viaje nombra el destino y no deja ver nada crudo', () => {
    for (const i of IDIOMAS) {
      const n = Math.max(...['viajo_bioma', 'viajo_lugar'].map((t) => {
        const x = TEXTOS[i].suceso[t]
        return Array.isArray(x) ? x.length : 1
      }))
      for (let variante = 0; variante < n; variante++) {
        for (const bioma of BIOMAS) {
          const texto = narrar({ tipo: 'viajo_bioma', bioma, variante }, i)
          expect(texto, `${i} ${bioma} ${variante}`).not.toBe('')
          expect(texto, `${i} ${bioma} ${variante}`).toContain(TEXTOS[i].bioma[bioma] as string)
          expect(texto, `${i} ${bioma} ${variante}`).not.toMatch(CRUDO)
        }
        for (const lugar of LUGARES) {
          const texto = narrar({ tipo: 'viajo_lugar', lugar, variante }, i)
          expect(texto, `${i} ${lugar} ${variante}`).not.toBe('')
          expect(texto, `${i} ${lugar} ${variante}`).toContain(TEXTOS[i].lugar[lugar] as string)
          expect(texto, `${i} ${lugar} ${variante}`).not.toMatch(CRUDO)
        }
      }
    }
  })

  test('ningun suceso armado, en ningun idioma, deja ver un valor crudo', () => {
    const malos: string[] = []
    for (const s of TODAS) {
      for (const i of IDIOMAS) {
        const texto = narrar(s, i)
        if (texto.trim() === '' || CRUDO.test(texto)) malos.push(`${i} ${describir(s)} -> "${texto}"`)
      }
    }
    expect(malos.slice(0, 10)).toEqual([])
  })
})
