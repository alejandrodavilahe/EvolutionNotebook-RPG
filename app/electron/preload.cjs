// Puente minimo entre la pantalla y el proceso principal. La pantalla no ve Node.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('steam', {
  status: () => ipcRenderer.invoke('steam:status'),
  unlock: (achievementId) => ipcRenderer.invoke('steam:unlock', achievementId),
})

contextBridge.exposeInMainWorld('shell', {
  toggleFullscreen: () => ipcRenderer.invoke('shell:toggle-fullscreen'),
})
