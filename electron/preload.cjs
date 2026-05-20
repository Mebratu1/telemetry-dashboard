const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('telemetryDesktop', {
  platform: process.platform,
  isDesktop: true,
})
