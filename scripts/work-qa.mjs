import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = path.resolve('output/work-qa')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9335', `--user-data-dir=${path.resolve('tmp/work-chrome')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9335/json')).json(); break } catch { await delay(200) }
  }
  assert(targets?.length, 'Chrome must launch')
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const call = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) call?.reject(new Error(message.error.message))
      else call?.resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)) }, 25000)
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value) }, reject: error => { clearTimeout(timer); reject(error) } })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description)
    return response.result.value
  }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const width of process.env.LANDING_QA_WIDTHS?.split(',').map(Number) || [1440, 768, 390]) {
    console.log(`Checking ${width}px`)
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3005' })
    let ready = false
    for (let i = 0; i < 120; i++) {
      ready = await evaluate("document.readyState==='complete' && !!document.querySelector('.cs-root')?.style.getPropertyValue('--cs-cw')")
      if (ready) break
      await delay(200)
    }
    assert(ready, 'Stack must hydrate')
    await evaluate("document.querySelector('.cs-root').scrollIntoView({block:'center',behavior:'instant'})")
    await evaluate("Promise.race([Promise.all(Array.from(document.querySelectorAll('.cs-card img')).map(i=>{i.loading='eager';return i.decode().catch(()=>{})})),new Promise(r=>setTimeout(r,4000))])")
    await delay(500)
    assert.equal(await evaluate("document.querySelectorAll('.cs-card').length"), 13)
    assert.equal(await evaluate("document.querySelectorAll('.portfolio-grid').length"), 0, 'Old grid replaced')
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'No page overflow')
    assert(await evaluate("Array.from(document.querySelectorAll('.cs-card img')).every(i=>i.complete&&i.naturalWidth>0)"), 'All screenshots load')
    const geometry = await evaluate(`(() => {
      const root=document.querySelector('.cs-root').getBoundingClientRect();
      const stage=document.querySelector('.cs-stage').getBoundingClientRect();
      return {clip:{x:root.x,y:root.y+scrollY,width:root.width,height:root.height,scale:1},x:stage.x+stage.width/2,y:stage.y+stage.height*.65};
    })()`)
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: geometry.clip })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(shot.data, 'base64'))
    const workClip=await evaluate("(()=>{const r=document.querySelector('.wabi-work').getBoundingClientRect();return {x:0,y:r.top+scrollY,width:innerWidth,height:Math.min(r.height,1000),scale:1}})()")
    const workShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:workClip})
    await writeFile(path.join(output,`tree-${width}.png`),Buffer.from(workShot.data,'base64'))
    const current = () => evaluate("document.querySelector('.cs-root [role=status]').textContent")
    await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()")
    await delay(1100)
    assert.match(await current(), /Project 2 of 13: Chatspear/)
    await evaluate("document.querySelector('[aria-label=\"Previous project\"]').click()")
    await delay(1100)
    assert.match(await current(), /Project 1 of 13: Blue Wave Zone/)
    await evaluate("document.querySelector('.cs-stage').focus()")
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 })
    await delay(1100)
    assert.match(await current(), /Project 13 of 13: Gripps/, 'Loop and keyboard navigation')
    await evaluate("document.querySelector('.cs-card[tabindex=\"0\"]').focus()")
    await delay(200)
    await evaluate("document.querySelector('.cs-card[tabindex=\"0\"]').click()")
    await delay(200)
    assert.equal(await evaluate("document.querySelector('dialog')?.open"), true)
    assert.equal(await evaluate("document.querySelector('#detail-title').textContent"), 'Gripps')
    assert.equal(await evaluate("document.querySelector('.dialog-cta').href"), 'https://gripps.co.za/')
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await delay(200)
    assert.equal(await evaluate("!!document.querySelector('dialog')"), false)
    const before = await evaluate('scrollY')
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: geometry.x, y: geometry.y, deltaY: 140, deltaX: 0 })
    await delay(350)
    assert(await evaluate(`scrollY>${before}`), 'Vertical wheel still scrolls the page')
    await evaluate("document.querySelector('.cs-root').scrollIntoView({block:'center',behavior:'instant'})")
    if (width === 390) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const point = await evaluate("(() => {const r=document.querySelector('.cs-card[tabindex=\"0\"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
      const beforeSwipe = await current()
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
      for (let i = 1; i <= 8; i++) {
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y - i * 12 }] })
        await delay(25)
      }
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await delay(1400)
      assert.notEqual(await current(), beforeSwipe, 'Touch swipe changes project')
      assert.equal(await evaluate("!!document.querySelector('dialog')"), false, 'Swiping does not open preview')
    }
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await delay(100)
    const beforeReduced = await current()
    await evaluate("document.querySelector('[aria-label=\"Next project\"]').click()")
    await delay(100)
    assert.notEqual(await current(), beforeReduced, 'Reduced-motion navigation responds immediately')
    console.log(`${width}px: screenshots, controls, looping, keyboard, preview, Escape, page scrolling, reduced motion pass`)
  }
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('Work stack browser checks pass. Screenshots: output/work-qa/')
  await send('Browser.close')
} finally { socket?.close(); chrome.kill() }
