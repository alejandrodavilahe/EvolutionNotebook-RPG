// Navegacion por foco: teclado y mando mueven el foco entre botones segun su posicion en pantalla.
export type Dir = 'up' | 'down' | 'left' | 'right'
export type InputMode = 'keyboard' | 'gamepad' | 'mouse'

interface Box { cx: number; cy: number }

function center(el: HTMLElement): Box {
  const r = el.getBoundingClientRect()
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
}

/** El boton mas cercano en la direccion pedida; castiga el desvio lateral para no saltar de fila. */
export function nextInDirection(current: HTMLElement, all: HTMLElement[], dir: Dir): HTMLElement | null {
  const from = center(current)
  let best: HTMLElement | null = null
  let bestScore = Infinity
  for (const el of all) {
    if (el === current) continue
    const to = center(el)
    const dx = to.cx - from.cx
    const dy = to.cy - from.cy
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx)
    if (along <= 1) continue
    const score = along + across * 3
    if (score < bestScore) {
      bestScore = score
      best = el
    }
  }
  return best
}

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled)'))
}

/**
 * El boton con foco; si el foco se perdio (clic en un area vacia), lo devuelve al ultimo que lo tuvo.
 * `restored` avisa de que hubo que recuperarlo.
 */
function currentButton(root: HTMLElement, last: HTMLElement | null) {
  const all = focusables(root)
  const active = document.activeElement as HTMLElement | null
  if (active && all.includes(active)) return { all, el: active, restored: false }
  const el = last && all.includes(last) ? last : all[0] ?? null
  el?.focus()
  return { all, el, restored: true }
}

export function move(root: HTMLElement, dir: Dir, last: HTMLElement | null = null) {
  const { all, el, restored } = currentButton(root, last)
  // si hubo que recuperar el foco, esa pulsacion solo lo recupera: no salta ademas
  if (!el || restored) return
  nextInDirection(el, all, dir)?.focus()
}

const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
// Mapeo estandar de la Gamepad API
const PAD_DIRS: Array<[number, Dir]> = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]
const PAD_ACCEPT = 0
// Histeresis de la palanca: entra a 0.6 y no se suelta hasta bajar de 0.4, para que no tiemble en el umbral.
const STICK_ON = 0.6
const STICK_OFF = 0.4

/**
 * La direccion de la palanca. Un empujon es UNA direccion: se elige el eje dominante al entrar (asi una
 * diagonal no mueve dos casillas) y se conserva hasta que la palanca vuelve al centro, aunque el eje
 * dominante cambie por ruido mientras se sostiene.
 */
export function stickDirection(x: number, y: number, held: Dir | null): Dir | null {
  const size = Math.max(Math.abs(x), Math.abs(y))
  if (held) return size > STICK_OFF ? held : null
  if (size <= STICK_ON) return null
  if (Math.abs(x) >= Math.abs(y)) return x < 0 ? 'left' : 'right'
  return y < 0 ? 'up' : 'down'
}

/** Conecta teclado y mando. Devuelve la funcion que lo desconecta. */
export function attachNavigation(root: HTMLElement, onMode: (mode: InputMode) => void): () => void {
  let last: HTMLElement | null = null
  const onFocus = (e: FocusEvent) => {
    if (e.target instanceof HTMLButtonElement) last = e.target
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      // Enter sostenido sobre un boton: el navegador repetiria el clic en cada autorrepeticion
      if (e.repeat && e.target instanceof HTMLButtonElement) e.preventDefault()
      // Enter con el foco perdido: lo recupera, igual que una flecha; no ejecuta nada a ciegas
      // (se cancela la tecla: si no, el navegador haria clic en el boton recien enfocado)
      else if (!e.repeat && currentButton(root, last).restored) e.preventDefault()
      return
    }
    const dir = KEYS[e.key]
    if (!dir) return
    e.preventDefault()
    onMode('keyboard')
    move(root, dir, last)
  }
  const onMouse = () => onMode('mouse')
  root.addEventListener('focusin', onFocus)
  window.addEventListener('keydown', onKey)
  window.addEventListener('mousemove', onMouse)

  // El mando no emite eventos: se lee en cada cuadro y se actua solo en el FLANCO (suelto -> presionado).
  // Mantener un boton no repite la accion.
  const held = new Set<string>()
  const stickHeld = new Map<number, Dir | null>()
  let raf = 0
  const edge = (key: string, pressed: boolean) => {
    if (!pressed) {
      held.delete(key)
      return false
    }
    if (held.has(key)) return false
    held.add(key)
    return true
  }
  const poll = () => {
    for (const pad of navigator.getGamepads()) {
      // Solo el mapeo estandar: en un mando generico estos indices pueden ser otra cosa.
      if (!pad || !pad.connected || pad.mapping !== 'standard') continue
      const p = pad.index
      for (const [button, dir] of PAD_DIRS) {
        if (edge(`${p}:b${button}`, !!pad.buttons[button]?.pressed)) {
          onMode('gamepad')
          move(root, dir, last)
        }
      }
      const [x = 0, y = 0] = pad.axes
      const before = stickHeld.get(p) ?? null
      const now = stickDirection(x, y, before)
      stickHeld.set(p, now)
      if (now && now !== before) {
        onMode('gamepad')
        move(root, now, last)
      }
      if (edge(`${p}:b${PAD_ACCEPT}`, !!pad.buttons[PAD_ACCEPT]?.pressed)) {
        onMode('gamepad')
        // con el foco perdido, A solo lo recupera (como la cruceta): no ejecuta un boton que no se veia marcado
        const target = currentButton(root, last)
        if (!target.restored) target.el?.click()
      }
    }
    raf = requestAnimationFrame(poll)
  }
  raf = requestAnimationFrame(poll)

  return () => {
    root.removeEventListener('focusin', onFocus)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('mousemove', onMouse)
    cancelAnimationFrame(raf)
  }
}
