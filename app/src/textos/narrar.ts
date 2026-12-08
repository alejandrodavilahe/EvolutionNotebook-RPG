// La pieza de Textos (contrato, secciones 9 y 15): convierte un suceso en texto.
//
// Las reglas emiten datos (un `tipo` y parametros con ids y numeros); aqui se arma lo que se lee,
// en el idioma que se pida. Importa solo de tipos.ts y del catalogo: no conoce las piezas,
// `aplicar` ni React.
//
// Como se arma (contrato, seccion 15, `CAMPOS_SUCESO`):
//   - `suceso.<tipo>` es un texto o una lista de variantes. La variante del suceso, un crudo() de la
//     corriente `texto`, se reduce con el resto de la division entre el numero de variantes.
//   - Cada `{campo}` se pinta segun su clase: un numero tal cual; un id con la seccion que dice la
//     tabla; `lista:receta`, los nombres separados por coma; `causa`, el texto `causa.<tipo>` con el
//     parametro de su causa; un motivo de rechazo, con `rechazo.<motivo>`.
//   - `clima_aviso` y `avisto_oportunidad` llevan despues, separado por un espacio, el texto propio
//     de su id (`aviso_clima.<clima>`, `descripcion_oportunidad.<oportunidad>`).
// Un parametro que no se puede resolver se deja como esta, con sus llaves, para que se vea: las
// pruebas impiden que eso llegue a un texto.

import type { CausaMuerte, ClaseCampo, Suceso, TipoSuceso } from '../reglas/tipos'
import { CAMPOS_SUCESO } from '../reglas/tipos'
import en from './en.json'
import es from './es.json'

export type Idioma = 'es' | 'en'
export const IDIOMAS: readonly Idioma[] = ['es', 'en']

type Texto = string | readonly string[]
type Textos = Record<string, Record<string, Texto>>
const TEXTOS = { es, en } as unknown as Record<Idioma, Textos>

// Los campos de cada causa de muerte, como CAMPOS_SUCESO para los sucesos. El compilador exige
// que tenga exactamente los campos de cada causa.
type CamposDeCausa<T extends CausaMuerte['tipo']> = Exclude<keyof Extract<CausaMuerte, { tipo: T }>, 'tipo'>
export const CAMPOS_CAUSA: { [T in CausaMuerte['tipo']]: Record<CamposDeCausa<T>, ClaseCampo> } = {
  hambre: {},
  sed: {},
  enfermedad: { enfermedad: 'enfermedad' },
  enemigo: { enemigo: 'enemigo' },
  clima: { clima: 'clima' },
}

// Los sucesos que, despues de su texto, llevan el texto propio de uno de sus ids.
type TextoPropio<T extends TipoSuceso> = { campo: Exclude<keyof Extract<Suceso, { tipo: T }>, 'tipo'>; seccion: string }
const TEXTO_PROPIO: { [T in TipoSuceso]?: TextoPropio<T> } = {
  clima_aviso: { campo: 'clima', seccion: 'aviso_clima' },
  avisto_oportunidad: { campo: 'oportunidad', seccion: 'descripcion_oportunidad' },
}

function elegir(texto: Texto | undefined, variante: unknown): string | undefined {
  if (texto === undefined || typeof texto === 'string') return texto
  if (texto.length === 0) return undefined
  const v = typeof variante === 'number' && Number.isFinite(variante) ? Math.trunc(variante) : 0
  return texto[((v % texto.length) + texto.length) % texto.length]
}

// El nombre de un id en su seccion. Si falta, el marcador con llaves, que las pruebas cazan.
function nombre(t: Textos, seccion: string, id: unknown): string {
  const texto = t[seccion]?.[String(id)]
  return typeof texto === 'string' ? texto : `{${seccion}.${String(id)}}`
}

function rellenar(plantilla: string, campos: Record<string, ClaseCampo>, datos: Record<string, unknown>, t: Textos): string {
  return plantilla.replace(/\{(\w+)\}/g, (todo, campo: string) => {
    const clase = campos[campo]
    if (clase === undefined || clase === 'variante' || !(campo in datos)) return todo
    return pintar(clase, datos[campo], t)
  })
}

function pintar(clase: ClaseCampo, valor: unknown, t: Textos): string {
  switch (clase) {
    case 'numero':
      return String(valor)
    case 'lista:receta':
      return (valor as unknown[]).map((id) => nombre(t, 'receta', id)).join(', ')
    case 'causa': {
      const causa = valor as CausaMuerte
      const plantilla = elegir(t.causa?.[causa.tipo], undefined)
      if (plantilla === undefined) return `{causa.${causa.tipo}}`
      const campos = CAMPOS_CAUSA[causa.tipo] as Record<string, ClaseCampo>
      return rellenar(plantilla, campos, causa as unknown as Record<string, unknown>, t)
    }
    default:
      // Las demas clases son el nombre de una seccion de los textos ('item', 'enemigo', 'rechazo'...).
      return nombre(t, clase, valor)
  }
}

export function narrar(suceso: Suceso, idioma: Idioma): string {
  const t = TEXTOS[idioma]
  const datos = suceso as unknown as Record<string, unknown>
  const plantilla = elegir(t.suceso?.[suceso.tipo], datos.variante)
  if (plantilla === undefined) return `{suceso.${suceso.tipo}}`
  const campos = CAMPOS_SUCESO[suceso.tipo] as Record<string, ClaseCampo>
  let texto = rellenar(plantilla, campos, datos, t)
  const propio = TEXTO_PROPIO[suceso.tipo] as TextoPropio<TipoSuceso> | undefined
  if (propio) texto += ` ${nombre(t, propio.seccion, datos[propio.campo as string])}`
  return texto
}
