import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9343', `--user-data-dir=${path.resolve('tmp/entrance-chrome')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9343/json')).json(); break } catch { await delay(200) } }
  assert(targets?.length)
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = ({ data }) => { const message = JSON.parse(data); if (message.id) { const call = pending.get(message.id); pending.delete(message.id); message.error ? call?.reject(new Error(message.error.message)) : call?.resolve(message.result) } if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text) }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; const timer = setTimeout(() => reject(new Error(`CDP timeout: ${method}`)), 25000); pending.set(id, { resolve: result => { clearTimeout(timer); resolve(result) }, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async expression => { const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (response.exceptionDetails) throw new Error(response.exceptionDetails.text); return response.result.value }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 950, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3010' })
    let ready = false
    for (let i = 0; i < 120; i++) { ready = await evaluate("document.readyState === 'complete' && !!document.querySelector('.studio-feature-card[data-entrance]')"); if (ready) break; await delay(200) }
    assert(ready, 'Entrances registered')
    assert.equal(await evaluate("document.querySelector('.work-intro h2').dataset.entrance"), 'pending')
    for (const selector of ['.expertise-header', '.work-intro', '.studio-values-header', '.wabi-team header', '.footer-top']) {
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'})`)
      const before = await evaluate('scrollY')
      await delay(1200)
      assert(await evaluate(`Array.from(document.querySelector(${JSON.stringify(selector)}).children).some(e=>e.dataset.entrance==='done') || !!document.querySelector(${JSON.stringify(selector)}).querySelector('[data-entrance="done"]')`), `${selector} enters`)
      assert(Math.abs(await evaluate('scrollY') - before) < 2, 'Animation must not move scroll position')
    }
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await delay(200)
    assert.equal(await evaluate("document.querySelectorAll('[data-entrance=pending]').length"), 0, 'Reduced motion reveals all content')
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'No horizontal overflow')
    console.log(`${width}px: entrances, scrolling and reduced motion pass`)
  }
  assert.deepEqual(errors, [])
} finally { socket?.close(); chrome.kill() }
