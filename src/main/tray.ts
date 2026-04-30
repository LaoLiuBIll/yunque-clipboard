import { Tray, Menu, app, BrowserWindow, nativeImage } from 'electron'

let tray: Tray | null = null

function createTrayIcon(): Electron.NativeImage {
  // Mac-style clipboard icon: rounded rect with lines, gradient feel
  // 32x32 PNG with transparency for crisp rendering
  const size = 32
  const canvas = Buffer.alloc(size * size * 4, 0)

  function setPixel(x: number, y: number, r: number, g: number, b: number, a: number) {
    if (x < 0 || x >= size || y < 0 || y >= size) return
    const i = (y * size + x) * 4
    canvas[i] = r; canvas[i + 1] = g; canvas[i + 2] = b; canvas[i + 3] = a
  }

  function dist(x1: number, y1: number, x2: number, y2: number) {
    return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2)
  }

  // Draw rounded rectangle clipboard body
  for (let y = 4; y < 30; y++) {
    for (let x = 6; x < 26; x++) {
      const cornerR = 3
      let inside = true
      // Check corners
      if (x < 6 + cornerR && y < 4 + cornerR) inside = dist(x, y, 6 + cornerR, 4 + cornerR) <= cornerR
      if (x > 25 - cornerR && y < 4 + cornerR) inside = dist(x, y, 25 - cornerR, 4 + cornerR) <= cornerR
      if (x < 6 + cornerR && y > 29 - cornerR) inside = dist(x, y, 6 + cornerR, 29 - cornerR) <= cornerR
      if (x > 25 - cornerR && y > 29 - cornerR) inside = dist(x, y, 25 - cornerR, 29 - cornerR) <= cornerR

      if (inside) {
        // Gradient: top lighter, bottom darker (Mac style)
        const t = (y - 4) / 26
        const r = Math.round(88 - t * 20)
        const g = Math.round(136 - t * 30)
        const b = Math.round(215 - t * 25)
        setPixel(x, y, r, g, b, 240)
      }
    }
  }

  // Clipboard clip (top center tab)
  for (let y = 1; y < 7; y++) {
    for (let x = 12; x < 20; x++) {
      const cornerR = 2
      let inside = true
      if (x < 12 + cornerR && y < 1 + cornerR) inside = dist(x, y, 12 + cornerR, 1 + cornerR) <= cornerR
      if (x > 19 - cornerR && y < 1 + cornerR) inside = dist(x, y, 19 - cornerR, 1 + cornerR) <= cornerR
      if (inside) {
        setPixel(x, y, 60, 60, 70, 220)
      }
    }
  }

  // Inner clip hole
  for (let y = 2; y < 5; y++) {
    for (let x = 14; x < 18; x++) {
      setPixel(x, y, 40, 40, 50, 200)
    }
  }

  // Text lines on clipboard (white)
  for (let line = 0; line < 4; line++) {
    const ly = 12 + line * 4
    const lw = line === 3 ? 8 : 12
    const lx = 10
    for (let x = lx; x < lx + lw; x++) {
      setPixel(x, ly, 255, 255, 255, line === 3 ? 140 : 200)
      setPixel(x, ly + 1, 255, 255, 255, line === 3 ? 100 : 160)
    }
  }

  // Subtle shadow at bottom
  for (let x = 7; x < 25; x++) {
    setPixel(x, 30, 0, 0, 0, 30)
    setPixel(x, 31, 0, 0, 0, 15)
  }

  return nativeImage.createFromBuffer(canvas, { width: size, height: size })
}

export function getAppIcon(): Electron.NativeImage {
  return createTrayIcon()
}

export function createTray(win: BrowserWindow) {
  const icon = createTrayIcon()

  tray = new Tray(icon)
  tray.setToolTip('云雀剪贴')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        win.show()
        win.focus()
      },
    },
    {
      label: '开机自启',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (menuItem) => {
        app.setLoginItemSettings({ openAtLogin: menuItem.checked })
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        win.removeAllListeners('close')
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    if (win.isVisible()) {
      win.hide()
    } else {
      win.show()
      win.focus()
    }
  })
}
