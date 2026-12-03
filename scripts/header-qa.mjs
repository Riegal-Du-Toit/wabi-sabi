import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9342', `--user-data-dir=${path.resolve('tmp/header-chrome')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9342/json')).json(); break } catch { await delay(200) } }
  assert(targets?.length, 'Chrome must launch')
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0
  const pending = new Map()
  socket.onmessage = ({ data }) => { const message = JSON.parse(data); if (message.id) { const call = pending.get(message.id); pending.delete(message.id); message.error ? call?.reject(new Error(message.error.message)) : call?.resolve(message.result) } }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; const timer = setTimeout(() => reject(new Error(`CDP timeout: ${method}`)), 25000); pending.set(id, { resolve: result => { clearTimeout(timer); resolve(result) }, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async expression => { const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (response.exceptionDetails) throw new Error(response.exceptionDetails.text); return response.result.value }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3010' })
    let ready = false
    for (let i = 0; i < 100; i++) { ready = await evaluate("document.readyState === 'complete' && !!document.querySelector('.wabi-header')"); if (ready) break; await delay(200) }
    assert(ready)
    await delay(1000)
    await evaluate('window.scrollTo(0, 650)'); await delay(600)
    assert(await evaluate("document.querySelector('.wabi-header').classList.contains('is-hidden')"), 'Scroll down hides header')
    assert(await evaluate("document.querySelector('.wabi-header').getBoundingClientRect().bottom < 1"), 'Header exits viewport')
    await evaluate('window.scrollTo(0, 400)'); await delay(600)
    assert(await evaluate("!document.querySelector('.wabi-header').classList.contains('is-hidden')"), 'Scroll up reveals header')
    assert(await evaluate("Math.abs(document.querySelector('.wabi-header').getBoundingClientRect().top) < 1"), 'Header sticks to viewport')
    if (width === 390) {
      await evaluate("document.querySelector('.mobile-menu-button').click()"); await delay(200)
      await evaluate('window.scrollTo(0, 700)'); await delay(600)
      assert(await evaluate("!document.querySelector('.wabi-header').classList.contains('is-hidden') && document.querySelector('.mobile-menu-button').getAttribute('aria-expanded') === 'true'"), 'Open mobile navigation remains visible')
      await evaluate("document.querySelector('.mobile-menu-button').click()")
    }
    await evaluate("document.querySelector('.wabi-header .wabi-wordmark').focus({preventScroll:true})"); await evaluate('window.scrollTo(0, 900)'); await delay(600)
    assert(await evaluate("!document.querySelector('.wabi-header').classList.contains('is-hidden')"), 'Focused navigation remains visible')
    console.log(`${width}px passed`)
  }
  await send('Browser.close')
} finally { socket?.close(); chrome.kill() }
