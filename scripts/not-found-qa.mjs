import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const origin = process.env.LANDING_QA_URL || 'http://127.0.0.1:3010'
const missing = `${origin}/this-page-does-not-exist`
const response = await fetch(missing)
assert.equal(response.status, 404, 'Unknown paths return HTTP 404')
const output = path.resolve('output/not-found-qa')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9346', `--user-data-dir=${path.resolve('tmp/not-found-chrome')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9346/json')).json(); break } catch { await delay(200) } }
  assert(targets?.length)
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let seq = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p?.reject(new Error(m.error.message)) : p?.resolve(m.result) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text) }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; const timer = setTimeout(() => reject(new Error(`Timeout ${method}`)), 25000); pending.set(id, { resolve: result => { clearTimeout(timer); resolve(result) }, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const [width, height] of [[929, 557], [1440, 900], [390, 844], [360, 640]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: missing })
    let ready = false
    for (let i = 0; i < 100; i++) { ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.wabi-not-found')"); if (ready) break; await delay(200) }
    assert(ready)
    await evaluate("Promise.all(Array.from(document.querySelectorAll('.wabi-not-found img')).map(i=>i.decode()))")
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true, 'No horizontal overflow')
    assert(await evaluate('document.documentElement.scrollHeight<=innerHeight+2'), 'Page fits the screen')
    assert(await evaluate("Array.from(document.querySelectorAll('.site-default-chrome > :not(main)')).every(e=>getComputedStyle(e).display==='none')"), '404 hides default navigation and footer')
    assert.equal(await evaluate("document.querySelector('.not-found-home').getAttribute('href')"), '/')
    const shot = await send('Page.captureScreenshot', { format: 'png' })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(shot.data, 'base64'))
    console.log(`${width}px passed`)
  }
  await evaluate("document.querySelector('.not-found-home').click()")
  let returned = false
  for (let i = 0; i < 100; i++) { returned = await evaluate("location.pathname==='/' && !!document.querySelector('#hero-title')"); if (returned) break; await delay(200) }
  assert(returned, 'Home link returns to the homepage')
  assert.deepEqual(errors, [])
} finally { socket?.close(); chrome.kill() }
