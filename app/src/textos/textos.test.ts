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
  // separa del catalogo; los numeros llegan como campo del suceso. En cifra no va en ningun texto;
  // en letra, de uno a diez, no va en ninguna oracion ("de uno a tres materiales" repetia el
  // limite de IDEAR). En un nombre si puede ir, y por eso las secciones de nombres no se miran.
  // Lo que se escapa: "un" y "una", que son tambien el articulo y la prueba no los distingue del
  // numero ("se gasto una unidad" pasa). Eso se lee a mano.
  test('ningun texto escribe un numero a mano, ni en cifra ni en letra (fuera de `ui`, que es del corte 1)', () => {
    const malos: string[] = []
    for (const [donde, texto] of textos((s) => s !== 'ui')) {
      if (typeof texto === 'string' && /[0-9]/.test(texto)) malos.push(`${donde}: "${texto}"`)
    }
    for (const [donde, texto] of textos((s) => s !== 'ui' && !NOMBRES.includes(s))) {
      const palabra = NUMEROS_EN_LETRA[donde.slice(0, 2)].exec(String(texto))
      if (palabra) malos.push(`${donde}: "${palabra[0]}" en "${texto}"`)
    }
    expect(malos).toEqual([])
  })
})

// Las secciones cuyos textos son nombres (de un id del catalogo). Las demas son oraciones; una
// seccion nueva cuenta como oracion hasta que se agregue aqui.
const NOMBRES = [
  'item', 'receta', 'enemigo', 'bioma', 'lugar', 'sendero', 'clima', 'oportunidad', 'enfermedad',
  'concepto', 'trofeo', 'seguidor', 'bendicion', 'mutacion', 'arte', 'terreno', 'ranura', 'direccion',
]

// De uno a diez, como palabra entera (una letra pegada, acentuada o no, la hace otra palabra).
const NUMEROS_EN_LETRA: Record<string, RegExp> = {
  es: /(?<!\p{L})(?:uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)(?!\p{L})/iu,
  en: /(?<!\p{L})(?:one|two|three|four|five|six|seven|eight|nine|ten)(?!\p{L})/iu,
}

// ---------------------------------------------------------------------------------------------
// Los nombres: bien formados, y dentro de una oracion con su articulo
// Decisiones del dueno, contrato seccion 15, "Respuestas durante la ola 1" (2026-12-08).
// ---------------------------------------------------------------------------------------------

// Los nombres que el prototipo escribia mal formados (falta la preposicion o el articulo dentro
// del nombre, o lleva la que no es), con el texto del prototipo. El ingles no tenia ninguno: ahi
// el nombre compuesto no pide preposicion ("Hunting Spear", "Snow Leopard").
const MAL_FORMADOS: [seccion: string, id: string, prototipo: string][] = [
  ['item', 'lanza_caza', 'Lanza Caza'],
  ['receta', 'lanza_caza', 'Lanza Caza'],
  ['item', 'pasta_disenteria', 'Pasta Disenter\u00eda'],
  ['receta', 'pasta_disenteria', 'Pasta Disenter\u00eda'],
  ['item', 'bejuco_guaco', 'Bejuco Guaco'],
  ['enemigo', 'enjambre_mosquitos', 'Enjambre Mosquitos'],
  ['enemigo', 'leopardo_nieves', 'Leopardo Nieves'],
  ['enemigo', 'serpiente_cascabel', 'Serpiente Cascabel'],
  ['mutacion', 'piel_gruesa', 'Piel Rinoceronte'],
  ['bioma', 'pantano_manglar', 'Pantano Manglar'],
  ['lugar', 'cascada_selva', 'Cascada de Selva'],
  ['lugar', 'lago_taiga', 'Lago de Taiga'],
  ['sendero', 'matorral_a_pradera', 'Ir a Pradera'],
  ['sendero', 'pantano_a_sabana', 'Salir a Sabana'],
  ['sendero', 'pantano_a_bosque', 'Ir a Bosque'],
  ['sendero', 'sabana_a_pantano', 'Adentrarse al Pantano'],
  ['sendero', 'pradera_a_bosque', 'Adentrarse al Bosque Templado'],
  ['sendero', 'matorral_a_desierto', 'Adentrarse al Desierto'],
]

// El espanol pide el articulo segun el genero del nombre, y ese dato no existe. Por eso un nombre
// dentro de una oracion va en uno de estos sitios, que no dependen del genero:
//   - tras un determinante que sirve a los dos: "tu" ("tu Trampa de Lazo"); en ingles "the", "your";
//   - entre parentesis, junto a un sustantivo que ya lleva el suyo ("tu rival (Jaguar)");
//   - como etiqueta: tras dos puntos y cerrando la frase ("Aviso: Niebla Densa."), al inicio de la
//     frase seguido de dos puntos ("Cabeza: Casco de Hueso."), o con su cantidad ("Fibra x3").
// Dos excepciones con razon: en espanol la direccion y la bendicion llevan "el", "al" o "del",
// porque todos sus ids lo piden (el norte, el sur, el este, el oeste; el Lobo, el Bufalo, el
// Aguila); en ingles la direccion es adverbio y va sola ("You walk north").
// No se miran los campos que no son un nombre: un numero, una lista de recetas, una causa (va tras
// "Causa de muerte:"), un motivo de rechazo y un origen (son frases enteras).
const NO_ES_NOMBRE: readonly ClaseCampo[] = ['numero', 'variante', 'lista:receta', 'causa', 'rechazo', 'origen']
const DETERMINANTE: Record<string, RegExp> = {
  es: /(?:^|\s)[Tt]u $/,
  en: /(?:^|\s)(?:[Tt]he|[Yy]our) $/,
}
const EXCEPCION: Record<string, Partial<Record<ClaseCampo, RegExp>>> = {
  es: { direccion: /(?:^|\s)(?:el|al) $/, bendicion: /(?:^|\s)del $/ },
  en: { direccion: /$/ },
}

function sinArticulo(idioma: string, clase: ClaseCampo, antes: string, despues: string): boolean {
  if (DETERMINANTE[idioma].test(antes)) return false
  if (EXCEPCION[idioma][clase]?.test(antes)) return false
  if (antes.endsWith('(') && despues.startsWith(')')) return false
  if (antes.endsWith(': ') && /^(?:[.!?]|$)/.test(despues)) return false
  if (/(?:^|[.!?] )$/.test(antes) && despues.startsWith(':')) return false
  if (despues.startsWith(' x{')) return false
  return true
}

describe('los nombres', () => {
  test('ningun texto escribe un nombre como lo traia mal formado el prototipo', () => {
    const malos: string[] = []
    for (const [seccion, id, prototipo] of MAL_FORMADOS) {
      if (!(id in (es as Record<string, Seccion>)[seccion])) malos.push(`no existe es.${seccion}.${id}`)
      for (const [donde, texto] of textos((s) => s !== 'ui')) {
        if (donde.startsWith('es.') && String(texto).includes(prototipo)) malos.push(`${donde}: "${prototipo}"`)
      }
    }
    expect(malos).toEqual([])
  })

  test('un nombre dentro de una oracion lleva su articulo o va como etiqueta', () => {
    const malos: string[] = []
    for (const idioma of Object.keys(IDIOMAS)) {
      for (const tipo of TIPOS_SUCESO) {
        const campos = CAMPOS_SUCESO[tipo] as Record<string, ClaseCampo>
        for (const texto of variantesDe(IDIOMAS[idioma].suceso[tipo])) {
          if (typeof texto !== 'string') continue
          for (const m of texto.matchAll(PARAMETRO)) {
            const clase = campos[m[1]]
            if (clase === undefined || NO_ES_NOMBRE.includes(clase)) continue
            const antes = texto.slice(0, m.index)
            const despues = texto.slice((m.index ?? 0) + m[0].length)
            if (sinArticulo(idioma, clase, antes, despues)) malos.push(`${idioma}.suceso.${tipo}: "${texto}"`)
          }
        }
      }
    }
    expect(malos).toEqual([])
  })
})

// ---------------------------------------------------------------------------------------------
// Dos sucesos cuyo campo es lo que los distingue (auditoria de 4a6a067): la era a la que se llega
// y el nivel del campamento donde se descansa. Una variante que no los nombra dice menos que el
// suceso.
// ---------------------------------------------------------------------------------------------

test('cada variante de `era` nombra la era, y cada una de `descanso` el nivel del campamento', () => {
  const malos: string[] = []
  for (const [idioma, porSeccion] of Object.entries(IDIOMAS)) {
    for (const [tipo, campo] of [['era', 'era'], ['descanso', 'nivel']]) {
      for (const [i, texto] of variantesDe(porSeccion.suceso[tipo]).entries()) {
        if (!String(texto).includes(`{${campo}}`)) malos.push(`${idioma}.suceso.${tipo}[${i}]`)
      }
    }
  }
  expect(malos).toEqual([])
})
