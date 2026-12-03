import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = path.resolve('output/values-qa')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9336', `--user-data-dir=${path.resolve('tmp/values-chrome')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9336/json')).json(); break } catch { await delay(200) }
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
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)) }, 20000)
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value) }, reject: error => { clearTimeout(timer); reject(error) } })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description)
    return response.result.value
  }
  const pill = () => evaluate(`(() => {
    const el=document.querySelector('.studio-value-pill'),r=el.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(el).transform);
    return {x:r.x+r.width/2,y:r.y+r.height/2,dx:m.m41,dy:m.m42};
  })()`)
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__scrollCalls=[];
    for (const name of ['scrollTo','scrollBy']) { const original=window[name];window[name]=function(...args){window.__scrollCalls.push({name,args,stack:new Error().stack});return original.apply(this,args)}; }
  ` })
  // Visitors can reach the section while client JavaScript is still downloading.
  await send('Emulation.setDeviceMetricsOverride', { width:1440,height:1000,deviceScaleFactor:1,mobile:false })
  await send('Network.enable')
  await send('Network.setCacheDisabled', { cacheDisabled:true })
  await send('Fetch.enable', { patterns:[{urlPattern:'*',resourceType:'Script',requestStage:'Request'}] })
  await send('Page.navigate', { url:process.env.LANDING_QA_URL || 'http://127.0.0.1:3005' })
  let serverReady=false
  for(let i=0;i<100;i++) {
    serverReady=await evaluate("!!document.querySelector('.studio-values-circle') && getComputedStyle(document.querySelector('.studio-values')).backgroundColor==='rgb(25, 25, 23)'")
    if(serverReady)break
    await delay(100)
  }
  assert(serverReady,'Server-rendered section loads before client scripts')
  await evaluate("document.querySelector('.studio-values-circle').scrollIntoView({block:'center',behavior:'instant'})")
  const beforeHydration=await evaluate('scrollY')
  assert(beforeHydration>1000,'Visitor reaches section before hydration')
  await evaluate('window.__hydrationPositions=[];window.__trackHydration=true;const track=()=>{if(!window.__trackHydration)return;window.__hydrationPositions.push(scrollY);requestAnimationFrame(track)};requestAnimationFrame(track)')
  await send('Fetch.disable')
  for(let i=0;i<100;i++) {
    if(await evaluate("!!document.querySelector('.curved-carousel')?.style.getPropertyValue('--curved-card-width')"))break
    await delay(100)
  }
  await delay(1900)
  const hydration=await evaluate('window.__trackHydration=false;({positions:window.__hydrationPositions,calls:window.__scrollCalls})')
  await writeFile(path.join(output,'hydration-scroll.json'),JSON.stringify({beforeHydration,...hydration},null,2))
  assert(hydration.positions.every(y=>Math.abs(y-beforeHydration)<2),'Late hydration must not push the visitor back to the hero')
  console.log('Delayed hydration preserves viewport while drop animation runs')
  await send('Network.setCacheDisabled', { cacheDisabled:false })
  for (const width of process.env.LANDING_QA_WIDTHS?.split(',').map(Number) || [1440, 768, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3005' })
    for (let i = 0; i < 100; i++) {
      if (await evaluate("document.readyState==='complete' && !!document.querySelector('.curved-carousel')?.style.getPropertyValue('--curved-card-width')")) break
      await delay(200)
    }
    await evaluate("scrollTo({top:0,behavior:'instant'})")
    assert.equal(await evaluate("document.querySelectorAll('#about').length"), 1)
    assert.equal(await evaluate("document.querySelectorAll('.studio-value-pill').length"), 10)
    const layout = await evaluate(`(() => {
      const bounds = s => {const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
      return {feature:bounds('.studio-feature-card'),services:bounds('.studio-service-card'),values:bounds('.studio-values-visual'),goal:bounds('.studio-goal-card'),projects:document.querySelector('.studio-feature-card strong').textContent,serviceCount:document.querySelector('.studio-service-card strong').textContent};
    })()`)
    assert.equal(layout.projects,'13','Project count uses actual portfolio')
    assert.equal(layout.serviceCount,'06','Service count uses actual offerings')
    if (width>700) {
      assert.equal(layout.feature.y,layout.services.y,'Top cards share a row')
      assert.equal(layout.values.y,layout.goal.y,'Bottom cards share a row')
      assert(layout.feature.w>layout.services.w*1.8,'Image card takes roughly two thirds')
      assert(layout.goal.w>layout.values.w,'Bottom right card is slightly wider')
      assert(Math.abs(layout.feature.h-layout.values.h)<1,'Rows have equal heights')
      assert(Math.abs(layout.values.y-layout.feature.y-layout.feature.h-8)<1,'Tight eight pixel row gap')
    } else {
      assert(layout.feature.y<layout.services.y && layout.services.y<layout.values.y && layout.values.y<layout.goal.y,'Mobile cards follow reference reading order')
    }
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.studio-value-drop')).opacity"), '0', 'Values wait for their section')
    await evaluate(`window.__dropScroll=[];window.__recordScroll=true;const record=()=>{if(!window.__recordScroll)return;window.__dropScroll.push({y:scrollY,drop:new DOMMatrix(getComputedStyle(document.querySelector('.studio-value-drop')).transform).m42,opacity:getComputedStyle(document.querySelector('.studio-value-drop')).opacity});requestAnimationFrame(record)};requestAnimationFrame(record);`)
    let entered=false
    for (let i=0;i<40;i++) {
      await send('Input.dispatchMouseEvent', { type:'mouseWheel',x:width-5,y:500,deltaX:0,deltaY:120 })
      await delay(70)
      entered=await evaluate("getComputedStyle(document.querySelector('.studio-value-drop')).opacity!=='0'")
      if(entered)break
    }
    assert(entered,'Normal page scrolling reaches the animation')
    assert(await evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.studio-value-drop')).transform).m42 < -1"), 'Values drop into circle on entry')
    await delay(1800)
    const scrollTrace=await evaluate('window.__recordScroll=false;({frames:window.__dropScroll,calls:window.__scrollCalls})')
    await writeFile(path.join(output,`scroll-${width}.json`),JSON.stringify(scrollTrace,null,2))
    const visibleFrames=scrollTrace.frames.filter(frame=>Number(frame.opacity)>0)
    assert(Math.max(...visibleFrames.map(f=>f.y))-Math.min(...visibleFrames.map(f=>f.y))<125,`Animation must not shift viewport: ${JSON.stringify(visibleFrames)}`)
    assert(await evaluate("Array.from(document.querySelectorAll('.studio-value-drop')).every(el=>Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42)<1)"), 'Every value settles')
    await evaluate("document.querySelector('.studio-values-circle').scrollIntoView({block:'center',behavior:'instant'})")
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'), 'No horizontal overflow')
    const home = await pill()
    assert(await evaluate(`document.elementFromPoint(${home.x},${home.y}).closest('.studio-value-pill')===document.querySelector('.studio-value-pill')`), 'First pill is accessible for dragging')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: home.x, y: home.y })
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: home.x, y: home.y, button: 'left', clickCount: 1 })
    for (let i = 1; i <= 6; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: home.x+i*10, y: home.y+i*8, buttons: 1 })
      await delay(30)
    }
    const moved = await pill()
    assert(moved.dx > 30 && moved.dy > 20, `Mouse drag moves value: ${JSON.stringify(moved)}`)
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: home.x+60, y: home.y+48, button: 'left', clickCount: 1 })
    await delay(1300)
    const returned = await pill()
    assert(Math.abs(returned.dx)<1 && Math.abs(returned.dy)<1, 'Release springs back to exact original position')
    await evaluate("document.querySelector('.studio-value-pill').focus()")
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await delay(70)
    assert((await pill()).dx > 20, 'Keyboard arrows move value')
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await delay(1000)
    assert(Math.abs((await pill()).dx)<1, 'Keyboard release returns value')
    await evaluate('document.activeElement.blur()')
    if (width===390) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      const touch = await pill()
      const scrollBefore = await evaluate('scrollY')
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touch.x, y: touch.y }] })
      for (let i=1;i<=6;i++) {
        await send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{x:touch.x+i*7,y:touch.y+i*6}] })
        await delay(30)
      }
      assert((await pill()).dx>20, 'Touch moves value')
      await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] })
      await delay(1300)
      assert(Math.abs((await pill()).dx)<1 && Math.abs((await pill()).dy)<1, 'Touch release springs home')
      assert.equal(await evaluate('scrollY'),scrollBefore,'Dragging does not scroll page')
      await send('Emulation.setTouchEmulationEnabled', { enabled:false })
    }
    const clip = await evaluate("(()=>{const r=document.querySelector('.studio-values').getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()")
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(shot.data, 'base64'))
    await evaluate("scrollTo({top:0,behavior:'instant'})")
    await delay(150)
    await evaluate("document.querySelector('.studio-values-circle').scrollIntoView({block:'center',behavior:'instant'})")
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.studio-value-drop')).opacity"), '1', 'Drop plays only once')
    console.log(`${width}px: drop-in, mouse drag, spring return, keyboard, overflow${width===390?', touch':''} pass`)
  }
  await send('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] })
  await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3005' })
  for(let i=0;i<100;i++) {
    if(await evaluate("!!document.querySelector('.curved-carousel')?.style.getPropertyValue('--curved-card-width') && Array.from(document.querySelectorAll('.studio-value-drop')).every(el=>getComputedStyle(el).opacity==='1')"))break
    await delay(100)
  }
  assert(await evaluate("Array.from(document.querySelectorAll('.studio-value-drop')).every(el=>getComputedStyle(el).opacity==='1'&&Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42)<1)"), 'Reduced motion shows values without drop')
  assert.equal(errors.length,0,errors.join('\n'))
  console.log('Reduced motion passes. Evidence: output/values-qa/')
  await send('Browser.close')
} finally {
  socket?.close()
  chrome.kill()
}
