import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = path.resolve('output/expertise-qa')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9334', `--user-data-dir=${path.resolve('tmp/expertise-chrome')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9334/json')).json(); break } catch { await delay(200) }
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
      if (message.error) call.reject(new Error(message.error.message))
      else call.resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)) }, 20000)
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value) }, reject: error => { clearTimeout(timer); reject(error) } })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description)
    return response.result.value
  }
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  for (const width of process.env.LANDING_QA_WIDTHS?.split(',').map(Number) || [1440, 682, 390, 360]) {
    console.log(`Checking ${width}px`)
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3000' })
    for (let i = 0; i < 100; i++) {
      if (await evaluate("!!document.querySelector('.curved-carousel')?.style.getPropertyValue('--curved-card-width') && document.readyState === 'complete'")) break
      await delay(200)
    }
    await evaluate("document.querySelector('.curved-carousel').scrollIntoView({block:'center',behavior:'instant'})")
    await delay(700)
    await evaluate("document.querySelector('.curved-carousel-play').click()")
    await delay(200)
    assert.equal(await evaluate("document.querySelector('.curved-carousel-play').getAttribute('aria-pressed')"), 'true', `Pause control must respond; errors: ${errors}`)
    await evaluate("Promise.race([Promise.all(Array.from(document.querySelectorAll('#services img')).map(i=>{i.loading='eager';return i.decode().catch(()=>{})})),new Promise(r=>setTimeout(r,3000))])")
    assert.equal(await evaluate("document.querySelectorAll('.curved-carousel-card').length"), 6)
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `${width}: no horizontal overflow`)
    const current = async () => { await delay(600); return evaluate("document.querySelector('.curved-carousel-count strong').textContent") }
    await evaluate("document.querySelector('[aria-label=\"Show Fast Funnels\"]').click()")
    assert.equal(await current(), '02')
    const edges = await evaluate(`(() => {
      const stage=document.querySelector('.curved-carousel-stage'),r=stage.getBoundingClientRect();
      return {mask:getComputedStyle(stage).maskImage,left:r.left,right:r.right,
        cards:Array.from(document.querySelectorAll('.curved-carousel-card[aria-hidden="false"]')).map(el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right}}),
        painted:Array.from(document.querySelectorAll('.curved-carousel-card')).filter(el=>Number(getComputedStyle(el).opacity)>.01).length};
    })()`)
    assert.match(edges.mask,/linear-gradient/,'Both stage edges fade into the background')
    assert.equal(edges.painted,3,'Only the centre and its neighbours remain visible at rest')
    if(width>600)assert(edges.cards.every(card=>card.left>=edges.left+1&&card.right<=edges.right-1),`${width}px: three main cards fit within the stage: ${JSON.stringify(edges)}`)
    await evaluate("document.querySelector('[aria-label=\"Next service\"]').click()")
    assert.equal(await current(), '03')
    await evaluate("document.querySelector('[aria-label=\"Show Management Systems\"]').click()")
    await delay(100)
    await evaluate("document.querySelector('[aria-label=\"Next service\"]').click()")
    assert.equal(await current(), '01', 'last slide loops to first')
    await evaluate("document.querySelector('[aria-label=\"Previous service\"]').click()")
    assert.equal(await current(), '06', 'first slide loops to last')
    await evaluate("document.querySelector('.curved-carousel-stage').focus()")
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    assert.equal(await current(), '01', 'keyboard advances')
    const serviceLabels = await evaluate("Array.from(document.querySelectorAll('.curved-carousel-dots button')).map(b=>b.getAttribute('aria-label'))")
    for (const serviceLabel of serviceLabels) {
      await evaluate(`document.querySelector('[aria-label="${serviceLabel}"]').click()`)
      await delay(900)
      const state = await evaluate(`(() => {
        const active=document.querySelectorAll('.curved-carousel-card[data-active="true"]');
        const card=active[0];
        return {count:active.length,label:card.querySelector('h3').innerText.replace(/\\s+/g,' '),
          color:getComputedStyle(card.querySelector('.service-surface')).backgroundColor,
          cutout:getComputedStyle(card.querySelector('.service-surface')).maskImage,
          circles:Array.from(document.querySelectorAll('.yellow-arrow')).filter(a=>getComputedStyle(a).opacity==='1').length};
      })()`)
      assert.equal(state.count, 1, 'exactly one active card')
      assert.equal(state.label, serviceLabel.replace('Show ', ''))
      assert.equal(state.color, 'rgb(182, 138, 23)', 'active service becomes yellow')
      assert.notEqual(state.cutout, 'none', 'active service receives the cutout')
      assert.equal(state.circles, 1, 'only active service shows the circular CTA')
    }
    await evaluate("document.querySelector('[aria-label=\"Show Fast Funnels\"]').click()")
    await delay(1000)
    await evaluate('document.activeElement.blur()')
    const geometry = await evaluate(`(() => {
      const stage=document.querySelector('.curved-carousel-stage').getBoundingClientRect();
      const root=document.querySelector('#services').getBoundingClientRect();
      const end=document.querySelector('.curved-carousel-controls').getBoundingClientRect();
      return {x:stage.x+stage.width*.55,y:stage.y+stage.height*.65,dragDistance:document.querySelector('.curved-carousel-card[data-active="true"]').offsetWidth*.8,
        clip:{x:0,y:root.y+scrollY,width:innerWidth,height:end.bottom-root.top+20,scale:1},
        transforms:Array.from(document.querySelectorAll('.curved-carousel-card')).map(c=>c.style.transform)};
    })()`)
    assert(geometry.transforms.some(t => /rotateY\(-?18/.test(t)), 'neighbour cards have 3D rotation')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: geometry.x, y: geometry.y })
    await delay(250)
    assert(await evaluate("document.querySelector('.expertise-cursor').classList.contains('is-visible')"), 'Mouse gets a guided cursor')
    assert.equal(await evaluate("document.querySelector('.expertise-cursor').dataset.mode"), 'drag')
    assert(await evaluate("document.querySelector('.expertise-cursor').textContent.includes('TO EXPLORE')"))
    const arrow = await evaluate("(() => {const r=document.querySelector('.curved-carousel-card[data-active=\"true\"] .service-arrow').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...arrow })
    await delay(200)
    assert.equal(await evaluate("document.querySelector('.expertise-cursor').dataset.mode"), 'enquire', 'Arrow shows the enquiry action')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: geometry.x, y: geometry.y })
    await delay(200)
    const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: geometry.clip })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(screenshot.data, 'base64'))
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: geometry.x, y: geometry.y, button: 'left', clickCount: 1 })
    for (let i = 1; i <= 8; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: geometry.x - geometry.dragDistance * i / 8, y: geometry.y, buttons: 1 })
      await delay(25)
    }
    assert(await evaluate("document.querySelector('.expertise-cursor').textContent.includes('RELEASE')"), 'Dragging shows release guidance')
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: geometry.x - geometry.dragDistance, y: geometry.y, button: 'left', clickCount: 1 })
    await delay(1000)
    assert.notEqual(await current(), '02', 'drag advances service')
    const control = await evaluate("(() => {const r=document.querySelector('[aria-label=\"Next service\"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...control })
    await delay(200)
    assert.equal(await evaluate("document.querySelector('.expertise-cursor').classList.contains('is-visible')"), false, 'Guidance hides over controls')
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await delay(300)
    assert(await evaluate("document.querySelector('.curved-carousel-play').disabled"), 'autoplay disabled for reduced motion')
    console.log(`${width}px: layout, arrows, dots, loop, keyboard, drag, reduced motion pass`)
  }
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('Browser QA passed. Screenshots: output/expertise-qa/')
  await send('Browser.close')
} finally {
  socket?.close()
  chrome.kill()
}
