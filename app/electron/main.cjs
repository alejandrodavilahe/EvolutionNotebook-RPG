// Proceso principal de Electron. Sin reglas de juego: ventana, pantalla completa y Steam.
const { app, BrowserWindow, ipcMain, Menu } = require('electron')
const path = require('node:path')

// 480 es Spacewar, el identificador publico de pruebas de Steamworks.
// Se cambia por el AppID propio cuando exista (variable STEAM_APP_ID).
const STEAM_APP_ID = Number.parseInt(process.env.STEAM_APP_ID || '480', 10)
// Lista cerrada: la pantalla no puede pedir un logro que no este aqui.
const ACHIEVEMENTS = new Set(['ACH_WIN_ONE_GAME'])

let steam = null
let steamError = null
try {
  if (!Number.isInteger(STEAM_APP_ID) || STEAM_APP_ID <= 0) throw new Error('STEAM_APP_ID no es un numero valido')
  const steamworks = require('steamworks.js')
  steam = steamworks.init(STEAM_APP_ID)
  // Solo con Steam vivo: cambia el modo de composicion para que el overlay pueda dibujarse.
  steamworks.electronEnableSteamOverlay()
} catch (err) {
  steamError = String((err && err.message) || err)
}

ipcMain.handle('steam:status', () => {
  if (!steam) return { available: false, appId: STEAM_APP_ID, error: steamError }
  return { available: true, appId: STEAM_APP_ID, name: steam.localplayer.getName() }
})

ipcMain.handle('steam:unlock', (_event, achievementId) => {
  if (!ACHIEVEMENTS.has(achievementId)) return { ok: false, error: 'logro desconocido' }
  if (!steam) return { ok: false, error: steamError }
  try {
    return { ok: steam.achievement.activate(String(achievementId)) }
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) }
  }
})

ipcMain.handle('shell:toggle-fullscreen', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  win.setFullScreen(!win.isFullScreen())
  return win.isFullScreen()
})

function createWindow() {
  const win = new BrowserWindow({
    useContentSize: true,
    width: 1280,
    height: 800,
    // La letra mas chica de la hoja mide 16 px; por debajo de 960x600 bajaria de 12 px en pantalla.
    // Se deja margen (12.5 px) porque Windows redondea el tamano segun la escala del monitor.
    minWidth: 1000,
    minHeight: 625,
    backgroundColor: '#1b1410',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  // Todo el contenido es local: no se abre ni se navega a nada mas.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

// Sin el menu por defecto: quita sus atajos (recargar, cerrar, herramientas de desarrollo y un segundo F11).
Menu.setApplicationMenu(null)

app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
