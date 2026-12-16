const { app, BrowserWindow, shell } = require('electron')
const fs = require('fs')
const http = require('http')
const mime = require('mime-types')
const path = require('path')

let localServer = null

function createStaticServer() {
  const root = path.resolve(__dirname, '../dist')
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqPath = decodeURIComponent((req.url || '/').split('?')[0])
        const safePath = reqPath === '/' ? '/index.html' : reqPath
        const abs = path.resolve(root, `.${safePath}`)
        const inside = abs.startsWith(root + path.sep) || abs === root
        const filePath = inside && fs.existsSync(abs) && fs.statSync(abs).isFile()
          ? abs
          : path.join(root, 'index.html')
        const body = fs.readFileSync(filePath)
        const type = mime.lookup(filePath) || 'application/octet-stream'
        res.writeHead(200, { 'Content-Type': type })
        res.end(body)
      } catch {
        res.writeHead(500)
        res.end('desktop ui load failed')
      }
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, url: `http://127.0.0.1:${port}` })
    })
  })
}

async function appTarget() {
  const url = (process.env.MITDO_DESKTOP_URL || '').trim()
  if (url) return { url }
  const started = await createStaticServer()
  localServer = started.server
  return { url: started.url }
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0f1115',
    autoHideMenuBar: true,
    title: 'Mitdo Garden',
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  const { url: target } = await appTarget()
  win.loadURL(target)

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (!app.isPackaged) {
    win.webContents.openDevTools({ mode: 'detach' })
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close()
    localServer = null
  }
  if (process.platform !== 'darwin') app.quit()
})
