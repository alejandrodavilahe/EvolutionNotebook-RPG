import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'

// La prueba de herramienta del corte 1. Corre contra la app REAL de Electron (dist/ ya construido).
const BASE_W = 1280
const BASE_H = 800

let app: ElectronApplication
let page: Page

test.beforeEach(async () => {
  app = await electron.launch({ args: ['.'] })
  page = await app.firstWindow()
  await page.waitForSelector('#stage')
  // el foco inicial lo pone un efecto despues de pintar, y los anchos dependen de la fuente ya cargada
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(focused).toBe('buscar')
})

const focused = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.nav ?? null)
const frames = (n: number) => page.evaluate((count) => new Promise((done) => {
  const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done(null))
  step(count)
}), n)

test.afterEach(async () => {
  await app.close()
})

async function resize(w: number, h: number) {
  await app.evaluate(({ BrowserWindow }, s) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.setContentSize(s.w, s.h)
  }, { w, h })
  // el sistema puede recortar la ventana al tamano del monitor: se mide lo que quedo, no lo pedido
  await expect.poll(async () => {
    const win = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getContentSize())
    const view = await page.evaluate(() => [window.innerWidth, window.innerHeight])
    // con la pantalla a 125 % Windows redondea: la ventana y la pagina pueden diferir en 1 px
    return Math.abs(view[0] - win[0]) <= 2 && Math.abs(view[1] - win[1]) <= 2
  }).toBe(true)
}

async function geometry() {
  return page.evaluate(() => {
    const r = document.getElementById('stage')!.getBoundingClientRect()
    return {
      iw: window.innerWidth,
      ih: window.innerHeight,
      left: r.left, top: r.top, width: r.width, height: r.height,
    }
  })
}

for (const size of [{ w: 1280, h: 800 }, { w: 1000, h: 720 }, { w: 1600, h: 900 }, { w: 1000, h: 625 }]) {
  test(`escala: la hoja cabe entera y centrada en ${size.w}x${size.h}`, async () => {
    await resize(size.w, size.h)
    // la hoja se recoloca en el evento resize: se espera a que alcance a la ventana
    await expect.poll(async () => {
      const g = await geometry()
      return Math.abs(g.width - BASE_W * Math.min(g.iw / BASE_W, g.ih / BASE_H))
    }).toBeLessThan(1)
    const g = await geometry()
    const scale = Math.min(g.iw / BASE_W, g.ih / BASE_H)
    expect(Math.abs(g.height - BASE_H * scale)).toBeLessThan(1)
    expect(Math.abs(g.left - (g.iw - g.width) / 2)).toBeLessThan(1)
    expect(Math.abs(g.top - (g.ih - g.height) / 2)).toBeLessThan(1)
    // y que la prueba no sea trivial: la ventana cambio de verdad respecto a la base
    if (size.w !== BASE_W) expect(g.iw).not.toBe(BASE_W)
  })
}

test('la ventana no baja del minimo legible aunque se le pida', async () => {
  await resize(640, 400)
  const size = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getContentSize())
  expect(size[0]).toBeGreaterThanOrEqual(1000)
  expect(size[1]).toBeGreaterThanOrEqual(625)
  // con margen sobre los 12 px, no en el filo
  const smallest = await page.evaluate(() => {
    const stage = document.getElementById('stage')!
    const scale = stage.getBoundingClientRect().width / 1280
    return Math.min(...Array.from(stage.querySelectorAll('*')).map((el) => parseFloat(getComputedStyle(el).fontSize))) * scale
  })
  expect(smallest).toBeGreaterThanOrEqual(12.4)
})

for (const size of [{ w: 1280, h: 800 }, { w: 1000, h: 625 }]) test(`legibilidad a ${size.w}x${size.h}: ningun texto por debajo de 12 px y nada se sale de la hoja`, async () => {
  await resize(size.w, size.h)
  const report = await page.evaluate(() => {
    const stage = document.getElementById('stage')!
    const sr = stage.getBoundingClientRect()
    const scale = sr.width / 1280
    const small: string[] = []
    const outside: string[] = []
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>('*'))) {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim() !== '')
      const r = el.getBoundingClientRect()
      if (own) {
        const px = parseFloat(getComputedStyle(el).fontSize) * scale
        if (px < 12) small.push(`${el.textContent!.trim().slice(0, 30)} = ${px.toFixed(1)}px`)
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') {
          outside.push(`recortado: ${el.textContent!.trim().slice(0, 30)}`)
        }
      }
      if (r.width && (r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)) {
        outside.push(`fuera: ${el.className}`)
      }
    }
    return { small, outside, scale }
  })
  expect(report.small).toEqual([])
  expect(report.outside).toEqual([])
})

test('teclado: las flechas recorren los botones y Enter activa', async () => {
  await page.keyboard.press('ArrowRight')
  expect(await focused()).toBe('descansar')
  await page.keyboard.press('ArrowRight')
  expect(await focused()).toBe('crafteo')
  await page.keyboard.press('ArrowDown')
  expect(await focused()).toBe('panteon')
  await page.keyboard.press('ArrowLeft')
  expect(await focused()).toBe('campamento')
  await page.keyboard.press('ArrowLeft')
  expect(await focused()).toBe('equipo')
  await page.keyboard.press('ArrowDown')
  expect(await focused()).toBe('idioma')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  expect(await focused()).toBe('buscar')
  const before = await page.locator('#mensaje').textContent()
  await page.keyboard.press('Enter')
  await expect(page.locator('#mensaje')).not.toHaveText(before!)
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
})

test('teclado: Enter sostenido cuenta como una sola pulsacion', async () => {
  for (let i = 0; i < 8; i++) await page.keyboard.down('Enter') // de la segunda en adelante son autorrepeticion
  await page.keyboard.up('Enter')
  await frames(3)
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
})

test('foco perdido: tras un clic en un area vacia, la primera pulsacion solo devuelve el foco a donde estaba', async () => {
  const lose = async () => {
    await page.locator('.note').click()
    expect(await focused()).toBe(null)
  }
  await page.locator('[data-nav="descansar"]').focus()
  await lose()
  await page.keyboard.press('ArrowRight') // recupera, no salta
  expect(await focused()).toBe('descansar')
  await page.keyboard.press('ArrowRight')
  expect(await focused()).toBe('crafteo')

  await page.locator('[data-nav="descansar"]').focus()
  await lose()
  await page.keyboard.press('Enter') // recupera, no ejecuta
  expect(await focused()).toBe('descansar')
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 1 días')
  await page.keyboard.press('Enter') // ya con foco visible, ejecuta
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
  await expect(page.locator('#mensaje')).toHaveText('Cierro los ojos un momento... el descanso es sagrado.')
})

test('mando: la cruceta mueve el foco, A activa y los avisos cambian a glifos de mando', async () => {
  // Mando simulado con el mapeo estandar: 12 arriba, 13 abajo, 14 izquierda, 15 derecha, 0 = A
  await page.evaluate(() => {
    const pad = {
      connected: true, index: 0, id: 'mando de prueba', mapping: 'standard', timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    ;(window as any).__pad = pad
    navigator.getGamepads = () => [pad as any]
  })
  const tap = async (i: number, lands: string) => {
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = true }, i)
    await expect.poll(focused).toBe(lands)
    await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = false }, i)
    await frames(3) // para que el lector del mando vea el boton suelto
  }
  await tap(15, 'descansar')
  await tap(13, 'campamento')
  await tap(14, 'equipo')
  await tap(12, 'buscar')
  // mantener presionado NO repite la accion (el defecto medido en el prototipo de pygame)
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = true })
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
  await frames(30)
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = false })
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
  await expect(page.locator('#stage')).toHaveAttribute('data-input', 'gamepad')
  await expect(page.locator('#ayuda')).toHaveText('Cruceta: moverse   A: elegir')

  // A con el foco perdido: la primera pulsacion devuelve el foco al ULTIMO boton (no al primero) sin ejecutar
  await page.locator('[data-nav="descansar"]').focus()
  await page.locator('.note').click()
  expect(await focused()).toBe(null)
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = true })
  await expect.poll(focused).toBe('descansar')
  await frames(5)
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 2 días')
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = false })
  await frames(3)
  // la segunda ya ejecuta
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = true })
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 3 días')
  await expect(page.locator('#mensaje')).toHaveText('Cierro los ojos un momento... el descanso es sagrado.')
  await page.evaluate(() => { (window as any).__pad.buttons[0].pressed = false })

  // y al mover el raton los avisos vuelven a los de teclado
  await page.mouse.move(300, 300)
  await page.mouse.move(320, 320)
  await expect(page.locator('#stage')).toHaveAttribute('data-input', 'mouse')
  await expect(page.locator('#ayuda')).toHaveText('Flechas: moverse   Enter: elegir   F11: pantalla completa')
})

test('mando: la palanca mueve una casilla por empujon, sin diagonal doble ni temblor en el umbral', async () => {
  await page.evaluate(() => {
    const pad = {
      connected: true, index: 0, id: 'mando de prueba', mapping: 'standard', timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    ;(window as any).__pad = pad
    navigator.getGamepads = () => [pad as any]
  })
  const axes = async (x: number, y: number) => {
    await page.evaluate((v) => { (window as any).__pad.axes = [v.x, v.y, 0, 0] }, { x, y })
    await frames(4)
  }
  // temblor alrededor del umbral: un solo movimiento (sin histeresis llegaria a 'crafteo')
  await axes(0.62, 0)
  await axes(0.58, 0)
  await axes(0.62, 0)
  await axes(0.58, 0)
  await axes(0.62, 0)
  expect(await focused()).toBe('descansar')
  await frames(30) // sostenida: no sigue avanzando
  expect(await focused()).toBe('descansar')
  await axes(0, 0)
  // diagonal: manda el eje dominante, una sola casilla
  await axes(0.7, 0.75)
  expect(await focused()).toBe('campamento')
  // sostenida en diagonal con ruido: el eje dominante cambia pero sigue siendo el mismo empujon
  for (let i = 0; i < 4; i++) {
    await axes(0.72, 0.7)
    await axes(0.7, 0.72)
  }
  expect(await focused()).toBe('campamento')
  await axes(0, 0)
  await axes(-1, 0)
  expect(await focused()).toBe('equipo')
})

test('mando: dos mandos no se pisan (uno sostenido no bloquea al otro)', async () => {
  await page.evaluate(() => {
    const make = (index: number) => ({
      connected: true, index, id: `mando ${index}`, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    })
    const pads = [make(0), make(1)]
    ;(window as any).__pads = pads
    navigator.getGamepads = () => pads as any
  })
  await page.evaluate(() => { (window as any).__pads[0].buttons[15].pressed = true }) // el primero se queda presionado
  await expect.poll(focused).toBe('descansar')
  await frames(5)
  await page.evaluate(() => { (window as any).__pads[1].buttons[15].pressed = true })
  await expect.poll(focused).toBe('crafteo')
})

test('mando: uno sin mapeo estandar se ignora en vez de leerse mal', async () => {
  await page.evaluate(() => {
    const pad = {
      connected: true, index: 0, id: 'mando generico', mapping: '', timestamp: 0,
      axes: [1, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 15 || i === 0, touched: false, value: 0 })),
    }
    navigator.getGamepads = () => [pad as any]
  })
  await frames(10)
  expect(await focused()).toBe('buscar')
  await expect(page.locator('#dias')).toHaveText('Supervivencia: 1 días')
})

test('idioma: cambiar a ingles cambia los textos sin romper la hoja', async () => {
  await page.locator('[data-nav="idioma"]').click()
  await expect(page.locator('[data-nav="buscar"]')).toHaveText('Search / Explore')
  const overflow = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('#stage button'))
      .filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent))
  expect(overflow).toEqual([])
})

test('steam: sin cliente de Steam la app no truena y lo dice', async () => {
  const status = await page.evaluate(() => (window as any).steam.status())
  test.skip(status.available, 'Steam esta corriendo: este caso es el de la maquina sin Steam')
  await page.locator('[data-nav="logro"]').click()
  await expect(page.locator('#steam-estado')).toHaveText('Steam no disponible en esta máquina')
  // la linea cambia de idioma con el resto de la hoja
  await page.locator('[data-nav="idioma"]').click()
  await expect(page.locator('#steam-estado')).toHaveText('Steam not available on this machine')
  // y la pantalla no puede pedir un logro fuera de la lista
  expect(await page.evaluate(() => (window as any).steam.unlock('OTRO'))).toEqual({ ok: false, error: 'logro desconocido' })
})

test('ventana: no queda el menu por defecto de Electron', async () => {
  // Sin menu no existen sus atajos (recargar, cerrar, herramientas). Los atajos mismos no se pueden
  // probar aqui: las teclas que inyecta Playwright no pasan por los aceleradores del menu.
  expect(await app.evaluate(({ Menu }) => Menu.getApplicationMenu())).toBe(null)
})

test('ventana: la pagina no puede abrir otra ventana ni navegar fuera', async () => {
  expect(await page.evaluate(() => window.open('https://example.com/') === null)).toBe(true)
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1)
  await page.evaluate(() => { location.href = 'https://example.com/' })
  await page.waitForTimeout(800) // tiempo de sobra para que una navegacion, si se permitiera, ocurriera
  expect(await page.evaluate(() => location.protocol)).toBe('file:')
  expect(await page.locator('#stage').count()).toBe(1)
})

test('pantalla completa: el boton y F11 la alternan', async () => {
  const isFull = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen())
  await page.locator('[data-nav="pantalla"]').click()
  await expect.poll(isFull).toBe(true)
  // en pantalla completa la hoja sigue entera y centrada
  await expect.poll(async () => {
    const g = await geometry()
    return Math.abs(g.width - BASE_W * Math.min(g.iw / BASE_W, g.ih / BASE_H))
  }).toBeLessThan(1)
  await page.keyboard.press('F11')
  await expect.poll(isFull).toBe(false)
})

test('capturas para revisar a ojo', async () => {
  await resize(1280, 800)
  await page.screenshot({ path: 'capturas/1280x800.png' })
  await resize(1000, 720)
  await page.screenshot({ path: 'capturas/1000x720.png' })
})
