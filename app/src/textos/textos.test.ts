// 11.5 del contrato, la mitad de estructura: las claves existen en los dos idiomas. Que cada
// texto este ESCRITO (no vacio) es el trabajo de la pieza de Textos, que agrega aqui sus pruebas.
import { describe, expect, test } from 'vitest'
import { CLAVES_DE_TEXTO } from '../reglas/catalogo'
import { CAMPOS_SUCESO } from '../reglas/tipos'
import en from './en.json'
import es from './es.json'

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
