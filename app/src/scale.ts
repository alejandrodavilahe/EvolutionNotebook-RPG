// La hoja se disena a 1280x800 (la resolucion del Steam Deck) y se escala entera a la ventana.
export const BASE_W = 1280
export const BASE_H = 800

export function fit(viewW: number, viewH: number) {
  const scale = Math.min(viewW / BASE_W, viewH / BASE_H)
  return {
    scale,
    left: (viewW - BASE_W * scale) / 2,
    top: (viewH - BASE_H * scale) / 2,
  }
}
