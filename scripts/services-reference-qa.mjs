import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = path.resolve('output/services-reference')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9345', `--user-data-dir=${path.resolve('tmp/services-reference-chrome')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9345/json')).json(); break } catch { await delay(200) } }
  assert(targets?.length, 'Chrome must launch')
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let seq = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p?.reject(new Error(m.error.message)) : p?.resolve(m.result) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text) }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; const timer = setTimeout(() => reject(new Error(`Timeout ${method}`)), 25000); pending.set(id, { resolve: result => { clearTimeout(timer); resolve(result) }, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const width of process.env.SERVICES_QA_WIDTHS?.split(',').map(Number) || [1440, 752, 441, 390, 360]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 950, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: 'http://127.0.0.1:3010/what-we-build' })
    let ready = false
    for (let i = 0; i < 120; i++) { ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.services-contact')"); if (ready) break; await delay(200) }
    assert(ready, 'Page loads')
    await evaluate("Promise.all(Array.from(document.querySelectorAll('.services-reference img')).map(i => { i.loading='eager'; return i.decode().catch(()=>{}) }))")
    const results = await evaluate(`(() => ({ overflow: document.documentElement.scrollWidth > innerWidth,
      broken: Array.from(document.querySelectorAll('.services-reference img')).filter(i=>!i.naturalWidth).map(i=>i.src),
      clipped: Array.from(document.querySelectorAll('.services-reference h1,.services-reference h2,.services-reference h3,.services-reference p')).filter(e=>e.scrollWidth > e.clientWidth+2 || e.scrollHeight > e.clientHeight+2).map(e=>e.textContent),
      cards: document.querySelectorAll('.services-card').length, process: document.querySelectorAll('.services-process-card').length, showcase: document.querySelectorAll('.services-showcase').length,
      email: document.querySelector('.services-actions a').getAttribute('href'), whatsapp: document.querySelector('.services-actions a:nth-child(2)').getAttribute('href'), work: document.querySelector('.services-work-end a').getAttribute('href') }))()`)
    assert.equal(results.overflow, false, `${width}: overflow`)
    assert.deepEqual(results.broken, [], `${width}: broken images`)
    assert.deepEqual(results.clipped, [], `${width}: clipped text`)
    assert.deepEqual([results.cards, results.process, results.showcase], [6, 3, 4])
    const geometry = await evaluate(`(() => {
      const cards = Array.from(document.querySelectorAll('.services-card')).map(e => e.getBoundingClientRect());
      const section = document.querySelector('#solutions').getBoundingClientRect();
      const grid = document.querySelector('.services-grid').getBoundingClientRect();
      return { widths: cards.map(r=>r.width), heights: cards.map(r=>r.height),
        clip: { x: section.x, y: section.y+scrollY, width: section.width, height: grid.bottom-section.top+36, scale: 1 } };
    })()`)
    assert(geometry.widths[0] < geometry.widths[1], 'First row has narrow left card')
    assert(geometry.widths[2] > geometry.widths[3], 'Second row has wide left card')
    assert(Math.abs(geometry.widths[4] - geometry.widths[5]) < 2, 'Last row has equal widths')
    assert(geometry.heights[4] < geometry.heights[0], 'Last row is shorter')
    const cardShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: geometry.clip })
    await writeFile(path.join(output, `cards-${width}.png`), Buffer.from(cardShot.data, 'base64'))
    const showcaseClip = await evaluate(`(() => {
      const section = document.querySelector('.services-difference').getBoundingClientRect();
      const heading = section.top;
      const cards = Array.from(document.querySelectorAll('.services-showcase')).map(e => e.getBoundingClientRect());
      return { x: section.x, y: heading+scrollY, width: section.width, height: cards.at(-1).bottom-heading+16, scale: 1 };
    })()`)
    const showcaseHeights = await evaluate("Array.from(document.querySelectorAll('.services-showcase')).map(e=>e.getBoundingClientRect().height)")
    assert(showcaseHeights[2] > showcaseHeights[0], 'Customer journey has the taller reference composition')
    assert(showcaseHeights[3] < showcaseHeights[1], 'Modules card has the shorter reference composition')
    const showcaseShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: showcaseClip })
    await writeFile(path.join(output, `${process.env.SERVICES_QA_CAPTURE_TAG || 'showcase'}-${width}.png`), Buffer.from(showcaseShot.data, 'base64'))
    assert.match(results.email, /^mailto:/); assert.match(results.whatsapp, /^https:\/\/wa\.me\/27714329190/); assert.equal(results.work, '/#work')
    assert.equal(await evaluate("document.querySelector('.wabi-footer .footer-display-wordmark')?.textContent"), 'Wabi-sabi.click')
    assert.equal(await evaluate("document.querySelector('.wabi-footer [aria-label=\"Footer navigation\"] a:nth-of-type(2)')?.getAttribute('href')"), '/#about')
    if (width === 390) {
      await evaluate("document.querySelector('.wabi-footer [data-legal=privacy]').click()")
      await delay(300)
      assert.equal(await evaluate("document.querySelector('.wabi-dialog')?.open"), true, 'Privacy dialog opens')
      await evaluate("document.querySelector('.wabi-dialog .dialog-close').click()")
      await delay(200)
      assert.equal(await evaluate("!!document.querySelector('.wabi-dialog')"), false, 'Privacy dialog closes')
    }
    const metrics = await send('Page.getLayoutMetrics')
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: metrics.cssContentSize.height, scale: 1 } })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(shot.data, 'base64'))
    console.log(`${width}px passed`)
  }
  assert.deepEqual(errors, [])
} finally { socket?.close(); chrome.kill() }
