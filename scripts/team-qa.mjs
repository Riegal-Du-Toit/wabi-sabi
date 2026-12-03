import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = path.resolve('output/team-qa')
await mkdir(output, { recursive: true })
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9337', `--user-data-dir=${path.resolve('tmp/team-chrome')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket
try {
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9337/json')).json(); break } catch { await delay(200) }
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
  const key = async (name, code, number) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: number }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: number }); };
  for (const width of process.env.LANDING_QA_WIDTHS?.split(',').map(Number) || [1920, 1024, 768, 390, 360]) {
    console.log('Checking '+width+'px');
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await send('Page.navigate', { url: process.env.LANDING_QA_URL || 'http://127.0.0.1:3005' });
    let ready = false;
    for (let i=0;i<150;i++) {
      ready = await evaluate("!!document.querySelector('#team [data-lanyard]')?.style.transform && document.querySelector('#team [data-stage]')?.clientHeight>100");
      if (ready) break;
      await delay(200);
    }
    assert(ready, 'Team must hydrate');
    await evaluate("document.querySelector('#team').scrollIntoView({block:'start',behavior:'instant'})");
    await delay(1800);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#team [data-badge]')).map(b=>b.getAttribute('aria-label'))"), ['Theo, Developer','Riegal, Manager','Cyriel, Developer']);
    assert(await evaluate("document.querySelector('#team').nextElementSibling.matches('footer')"), 'Team immediately precedes footer');
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'), 'No page overflow');
    assert.equal(await evaluate("document.querySelectorAll('#team img').length"),0,'Initials without invented portraits');
    const geometry=await evaluate("(()=>{const r=document.querySelector('#team').getBoundingClientRect();const b=document.querySelector('#team [data-badge]').getBoundingClientRect();return {clip:{x:0,y:r.y+scrollY,width:innerWidth,height:r.height,scale:1},point:{x:b.x+b.width/2,y:b.y+b.height/2},mode:document.querySelector('#team').dataset.mode}})()");
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:geometry.clip});
    await writeFile(path.join(output,width+'.png'),Buffer.from(shot.data,'base64'));
    if(geometry.mode==='rail') assert(await evaluate("Array.from(document.querySelectorAll('#team [data-badge]')).every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})"),'All desktop badges visible');
    await evaluate("document.querySelector('#team [data-badge]').focus({preventScroll:true})");
    const before=await evaluate('scrollY');
    await key('Enter','Enter',13); await delay(1300);
    assert.equal(await evaluate("document.querySelector('#team').dataset.flipped"),'0','Enter flips badge');
    assert(await evaluate("getComputedStyle(document.querySelector('#team [data-links]')).visibility==='visible'"),'Back contact link visible');
    assert.equal(await evaluate("document.querySelector('#team [data-links] a').getAttribute('href')"),'mailto:wabisabiclick2025@gmail.com');
    await key('Escape','Escape',27); await delay(1000);
    assert.equal(await evaluate("document.querySelector('#team').dataset.flipped"),'','Escape returns front');
    await key('ArrowRight','ArrowRight',39); await delay(900);
    assert.equal(await evaluate('document.activeElement.dataset.badge'),'1','Arrow selects next member');
    assert(Math.abs(await evaluate('scrollY')-before)<2,'No focus or animation scroll jumps');
    if(geometry.mode==='rail') {
      const point=await evaluate("(()=>{const r=document.querySelector('#team [data-badge=\"1\"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
      await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
      for(let i=1;i<=8;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y+i*10,button:'left',buttons:1});await delay(25);}
      const pulled=await evaluate("document.querySelectorAll('#team [data-hang]')[1].style.transform");
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y+80,button:'left',clickCount:1});
      await delay(2200);
      const returned=await evaluate("document.querySelectorAll('#team [data-hang]')[1].style.transform");
      assert.notEqual(pulled,returned,'Pull springs back');
      assert(await evaluate("Math.abs(new DOMMatrix(getComputedStyle(document.querySelectorAll('#team [data-hang]')[1]).transform).m42)<5"),'Pull returns to rest');
    } else {
      await send('Emulation.setTouchEmulationEnabled',{enabled:true});
      await evaluate("document.querySelector('#team [aria-label=\"Show Theo\"]').click()");await delay(1100);
      const point=await evaluate("(()=>{const r=document.querySelector('#team [data-badge=\"0\"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      for(let i=1;i<=8;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x-i*12,y:point.y}]});await delay(25);}
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await delay(1300);
      assert.equal(await evaluate("document.querySelector('#team').dataset.active"),'1','Touch swipe selects Riegal');
      await evaluate("document.querySelector('#team [aria-label=\"Show Cyriel\"]').click()");await delay(1300);
      assert.equal(await evaluate("document.querySelector('#team').dataset.active"),'2','Dot selects Cyriel');
      await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    }
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]}); await delay(100);
    await evaluate("document.querySelector('#team [data-badge=\"1\"]').click()");await delay(100);
    assert.equal(await evaluate("document.querySelector('#team').dataset.flipped"),'1');
    assert(await evaluate("Math.abs(new DOMMatrix(document.querySelectorAll('#team [data-flip]')[1].style.transform).m11+1)<0.001"),'Reduced motion flips instantly');
    console.log(width+'px: roles, placement, layout, flipping, keyboard, recoil/swipe, reduced motion pass');
  }
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Team checks passed. Screenshots: output/team-qa/');
  await send('Browser.close');
} finally { socket?.close(); chrome.kill(); }
