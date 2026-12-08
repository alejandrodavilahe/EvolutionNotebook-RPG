// 11.5 del contrato. La mitad de estructura (las claves existen en los dos idiomas) la dejo la
// fase 0; la mitad de contenido (cada texto esta ESCRITO y sus parametros existen) es de la pieza
// de Textos.
import { describe, expect, test } from 'vitest'
import { CLAVES_DE_TEXTO } from '../reglas/catalogo'
import { CAMPOS_SUCESO, TIPOS_SUCESO, type ClaseCampo } from '../reglas/tipos'
import en from './en.json'
import es from './es.json'
import { CAMPOS_CAUSA } from './narrar'

type Seccion = Record<string, unknown>
const IDIOMAS: Record<string, Record<string, Seccion>> = { es, en }

describe('11.5 estructura de los textos', () => {
  test('los dos idiomas tienen las mismas secciones y las mismas claves', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort())
    for (const seccion of Object.keys(es)) {
      expect(Object.keys(IDIOMAS.en[seccion]).sort(), seccion).toEqual(Object.keys(IDIOMAS.es[seccion]).sort())
    }
  })

  test('hay una clave por cada id del catalogo, cada tipo de suceso y cada motivo de rechazo', () => {
    for (const [idioma, textos] of Object.entries(IDIOMAS)) {
      for (const [seccion, claves] of Object.entries(CLAVES_DE_TEXTO)) {
        expect(textos[seccion], `${idioma}.${seccion}`).toBeDefined()
        expect(Object.keys(textos[seccion]).sort(), `${idioma}.${seccion}`).toEqual([...claves].sort())
      }
    }
  })

  test('no hay secciones de mas: solo `ui` y las del catalogo', () => {
    expect(Object.keys(es).sort()).toEqual(['ui', ...Object.keys(CLAVES_DE_TEXTO)].sort())
  })

  // Para la pieza de Textos: los parametros de cada suceso y su clase estan en CAMPOS_SUCESO.
  test('hay tabla de campos para cada suceso que tiene clave de texto', () => {
    expect(Object.keys(CAMPOS_SUCESO).sort()).toEqual(Object.keys(es.suceso).sort())
  })

  test('la pantalla del corte 1 conserva todos sus textos en `ui`, escritos en los dos idiomas', () => {
    expect(Object.keys(es.ui).length).toBe(33)
    for (const textos of [es.ui, en.ui]) {
      for (const [clave, valor] of Object.entries(textos)) expect(valor, clave).not.toBe('')
    }
  })
})

// ---------------------------------------------------------------------------------------------
// La mitad de contenido
// ---------------------------------------------------------------------------------------------

// Un valor de texto es una cadena o una lista de variantes. Lo que no sea eso se devuelve tal
// cual para que la prueba lo reporte.
function variantesDe(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : [valor]
}

const PARAMETRO = /\{([^{}]*)\}/g
const parametros = (texto: string) => [...texto.matchAll(PARAMETRO)].map((m) => m[1])
// Lo que queda de llaves despues de quitar los parametros bien formados: una llave suelta.
const llavesSueltas = (texto: string) => /[{}]/.test(texto.replace(PARAMETRO, ''))

// Recorre todos los textos de las secciones pedidas: [donde, texto].
function* textos(secciones: (seccion: string) => boolean): Generator<[string, unknown]> {
  for (const [idioma, porSeccion] of Object.entries(IDIOMAS)) {
    for (const [seccion, claves] of Object.entries(porSeccion)) {
      if (!secciones(seccion)) continue
      for (const [clave, valor] of Object.entries(claves)) {
        const lista = variantesDe(valor)
        if (Array.isArray(valor) && lista.length === 0) yield [`${idioma}.${seccion}.${clave}`, '']
        for (const [i, texto] of lista.entries()) {
          yield [Array.isArray(valor) ? `${idioma}.${seccion}.${clave}[${i}]` : `${idioma}.${seccion}.${clave}`, texto]
        }
      }
    }
  }
}

describe('11.5 contenido de los textos', () => {
  test('ningun texto esta vacio, en ninguna seccion de ningun idioma', () => {
    const vacios: string[] = []
    for (const [donde, texto] of textos(() => true)) {
      if (typeof texto !== 'string' || texto.trim() === '') vacios.push(donde)
    }
    expect(vacios).toEqual([])
  })

  test('todo parametro entre llaves de un texto de suceso existe como campo de ese suceso', () => {
    const malos: string[] = []
    for (const idioma of Object.keys(IDIOMAS)) {
      for (const tipo of TIPOS_SUCESO) {
        // `variante` es campo pero no se pinta: elige la redaccion (tipos.ts, CAMPOS_SUCESO).
        const campos = CAMPOS_SUCESO[tipo] as Record<string, ClaseCampo>
        for (const texto of variantesDe(IDIOMAS[idioma].suceso[tipo])) {
          if (typeof texto !== 'string') continue
          for (const p of parametros(texto)) {
            if (!(p in campos) || campos[p] === 'variante') malos.push(`${idioma}.suceso.${tipo}: {${p}}`)
          }
          if (llavesSueltas(texto)) malos.push(`${idioma}.suceso.${tipo}: llave suelta en "${texto}"`)
        }
      }
    }
    expect(malos).toEqual([])
  })

  test('causa.<tipo> solo usa el parametro de su causa', () => {
    const malos: string[] = []
    for (const idioma of Object.keys(IDIOMAS)) {
      for (const [tipo, campos] of Object.entries(CAMPOS_CAUSA)) {
        const texto = IDIOMAS[idioma].causa[tipo]
        if (typeof texto !== 'string') continue
        for (const p of parametros(texto)) if (!(p in campos)) malos.push(`${idioma}.causa.${tipo}: {${p}}`)
        if (llavesSueltas(texto)) malos.push(`${idioma}.causa.${tipo}: llave suelta`)
      }
    }
    expect(malos).toEqual([])
  })

  test('fuera de suceso y causa ningun texto lleva parametros: un nombre o un rechazo no tiene campos', () => {
    const malos: string[] = []
    for (const [donde, texto] of textos((s) => !['ui', 'suceso', 'causa'].includes(s))) {
      if (typeof texto === 'string' && /[{}]/.test(texto)) malos.push(`${donde}: "${texto}"`)
    }
    expect(malos).toEqual([])
  })

  // Las reglas no saben cuantas variantes hay: solo los sucesos que traen `variante` pueden
  // elegir. Un rechazo es un solo texto (contrato, seccion 3), y un nombre tambien.
  test('solo un suceso con `variante` puede tener variantes: todo lo demas es un solo texto', () => {
    const malos: string[] = []
    for (const [idioma, porSeccion] of Object.entries(IDIOMAS)) {
      for (const [seccion, claves] of Object.entries(porSeccion)) {
        for (const [clave, valor] of Object.entries(claves)) {
          const puede = seccion === 'suceso' && 'variante' in (CAMPOS_SUCESO as Record<string, object>)[clave]
          if (Array.isArray(valor) && !puede) malos.push(`${idioma}.${seccion}.${clave}`)
        }
      }
    }
    expect(malos).toEqual([])
  })

  // Contrato, seccion 8: el boton decia 80 y se cobraban 600. Un numero escrito en un texto se
  // separa del catalogo; los numeros llegan como campo del suceso.
  test('ningun texto escribe un numero a mano (fuera de `ui`, que es del corte 1)', () => {
    const malos: string[] = []
    for (const [donde, texto] of textos((s) => s !== 'ui')) {
      if (typeof texto === 'string' && /[0-9]/.test(texto)) malos.push(`${donde}: "${texto}"`)
    }
    expect(malos).toEqual([])
  })
})
