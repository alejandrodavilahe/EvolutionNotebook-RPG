import { describe, expect, test } from 'vitest'
import { abrirAzares, azarGuionizado, azaresGuionizados, crearAzar, sembrar } from './azar'

describe('mulberry32', () => {
  test('la misma semilla da la misma secuencia', () => {
    const a = crearAzar(12345)
    const b = crearAzar(12345)
    expect([a.crudo(), a.crudo(), a.crudo()]).toEqual([b.crudo(), b.crudo(), b.crudo()])
  })

  test('semillas distintas dan secuencias distintas', () => {
    expect(crearAzar(1).crudo()).not.toBe(crearAzar(2).crudo())
  })

  test('el estado es un solo entero de 32 bits y basta para continuar la secuencia', () => {
    const a = crearAzar(99)
    a.crudo(); a.crudo()
    const estado = a.estado()
    expect(Number.isInteger(estado)).toBe(true)
    expect(estado).toBeGreaterThanOrEqual(0)
    expect(estado).toBeLessThan(2 ** 32)
    const b = crearAzar(estado)
    expect(b.crudo()).toBe(a.crudo())
  })

  test('entero incluye los dos extremos y no se sale', () => {
    const a = crearAzar(7)
    const vistos = new Set<number>()
    for (let i = 0; i < 500; i++) vistos.add(a.entero(1, 4))
    expect([...vistos].sort()).toEqual([1, 2, 3, 4])
  })

  test('prob(0) nunca ocurre y prob(1) siempre', () => {
    const a = crearAzar(3)
    for (let i = 0; i < 100; i++) {
      expect(a.prob(0)).toBe(false)
      expect(a.prob(1)).toBe(true)
    }
  })

  test('elegir con lista vacia truena', () => {
    expect(() => crearAzar(1).elegir([])).toThrow()
  })
})

describe('las dos corrientes', () => {
  test('usar la corriente de texto no mueve la del mundo', () => {
    const sin = abrirAzares(sembrar(42))
    const con = abrirAzares(sembrar(42))
    con.azares.texto.crudo(); con.azares.texto.crudo(); con.azares.texto.crudo()
    expect(con.azares.mundo.crudo()).toBe(sin.azares.mundo.crudo())
  })

  test('las dos corrientes de una semilla no son la misma', () => {
    const e = sembrar(42)
    expect(e.mundo).not.toBe(e.texto)
  })

  test('cerrar devuelve un estado con el que la partida continua igual', () => {
    const uno = abrirAzares(sembrar(5))
    uno.azares.mundo.crudo()
    const dos = abrirAzares(uno.cerrar())
    expect(dos.azares.mundo.crudo()).toBe(uno.azares.mundo.crudo())
  })
})

describe('azar guionizado', () => {
  test('devuelve lo que se le dicta, en orden', () => {
    const a = azarGuionizado([3, 1, 0, 2, 77])
    expect(a.entero(1, 6)).toBe(3)
    expect(a.prob(0.01)).toBe(true)
    expect(a.prob(0.99)).toBe(false)
    expect(a.elegir(['a', 'b', 'c'])).toBe('c')
    expect(a.crudo()).toBe(77)
    expect(a.restantes()).toBe(0)
  })

  test('truena si el guion se acaba', () => {
    const a = azarGuionizado([1])
    a.crudo()
    expect(() => a.crudo()).toThrow(/se acabo/)
  })

  test('truena si un valor no cabe en lo que se pide', () => {
    expect(() => azarGuionizado([9]).entero(1, 6)).toThrow(/no cabe/)
    expect(() => azarGuionizado([2]).prob(0.5)).toThrow(/0 o 1/)
    expect(() => azarGuionizado([5]).elegir(['a'])).toThrow(/fuera/)
  })

  // El guion decide el resultado, asi que no ve la probabilidad. `pedidos` si: con el se afirma
  // que la regla leyo el numero correcto del catalogo.
  test('pedidos registra, en orden, que se le pidio', () => {
    const a = azarGuionizado([1, 3, 0, 9])
    a.prob(0.4)
    a.entero(2, 4)
    a.elegir(['x', 'y', 'z'])
    a.crudo()
    expect(a.pedidos()).toEqual([
      { tipo: 'prob', p: 0.4 },
      { tipo: 'entero', min: 2, max: 4 },
      { tipo: 'elegir', opciones: 3 },
      { tipo: 'crudo' },
    ])
  })

  test('sin guion de texto, la corriente de texto da siempre 0', () => {
    const a = azaresGuionizados([4])
    expect(a.texto.crudo()).toBe(0)
    expect(a.texto.crudo()).toBe(0)
    expect(a.mundo.entero(1, 6)).toBe(4)
  })
})
