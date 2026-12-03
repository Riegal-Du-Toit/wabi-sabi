import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Uses the installed Chrome and the native DevTools protocol; no test dependency.
const baseUrl = process.env.LANDING_QA_URL || 'http://127.0.0.1:3000'
const output = path.resolve('output/landing-qa')
await mkdir(output, { recursive: true })
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9333', `--user-data-dir=${path.resolve('tmp/landing-chrome')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
chrome.on('error', error => { console.error(error); process.exitCode = 1 })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let socket

try {
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9333/json')).json(); break } catch { await delay(200) }
  }
  assert(targets?.length, 'Chrome debugging endpoint must be available')
  const target = targets.find(item => item.type === 'page')
  socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0
  const pending = new Map()
  const errors = []
  const failures = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const callback = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) callback?.reject(new Error(message.error.message))
      else callback?.resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text + ': ' + (message.params.exceptionDetails.exception?.description || ''))
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      const entry = message.params.entry
      // Browser fetch errors for optional external legacy fonts are reported separately.
      if (entry.url?.includes('fonts.googleapis') || entry.url?.includes('fonts.gstatic')) failures.push(entry.text)
      else errors.push(entry.text + ' ' + (entry.url || ''))
    }
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
    return result.result.value
  }
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')])
  const reports = []
  const widths = process.env.LANDING_QA_WIDTHS?.split(',').map(Number) || [682, 1920, 1440, 1024, 768, 390, 360]
  for (const width of widths) {
    const viewportHeight = Number(process.env.LANDING_QA_HEIGHT || 950)
    await send('Emulation.setDeviceMetricsOverride', { width, height: viewportHeight, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await send('Page.navigate', { url: baseUrl })
    for (let i = 0; i < 100; i++) {
      const ready = await evaluate("document.readyState === 'complete' && !!document.querySelector('.wabi-footer')")
      if (ready) break
      await delay(350)
    }
    await evaluate('document.fonts.ready.then(() => true)')
    // Reveal every section and load lazy images before the full-page capture.
    await evaluate(`(async () => {
      for (let y=0; y<document.documentElement.scrollHeight; y+=650) { window.scrollTo(0,y); await new Promise(r=>setTimeout(r,80)); }
      await Promise.all(Array.from(document.images).map(img=>{img.loading='eager';return img.decode().catch(()=>{})}));
      window.scrollTo(0,0);
    })()`)
    await delay(650)
    const report = await evaluate(`(() => {
      const selectors=['.wabi-header','.wabi-hero','.wabi-expertise','.wabi-work','.studio-values','.wabi-footer'];
      const rects=Object.fromEntries(selectors.map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}]}));
      return {width:innerWidth,height:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,brokenImages:Array.from(document.images).filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),heading:document.querySelector('h1').innerText,services:Array.from(document.querySelectorAll('.curved-carousel-card h3')).map(h=>h.innerText.replace(/\\s+/g,' ')),clippedFooterLinks:Array.from(document.querySelectorAll('.footer-top a')).filter(a=>a.scrollWidth>a.clientWidth+1).map(a=>a.textContent),rects};
    })()`)
    assert(report.scrollWidth <= width, `${width}px: horizontal overflow`)
    assert.equal(report.rects['.wabi-hero'].x, 0, `${width}px: hero reaches the left edge`)
    assert.equal(report.rects['.wabi-hero'].width, width, `${width}px: hero spans the viewport`)
    assert(report.rects['.wabi-header'].height + report.rects['.wabi-hero'].height >= viewportHeight - 1, `${width}px: hero and navigation fill the screen`)
    assert.equal(report.rects['.wabi-expertise'].x, 12, `${width}px: expertise has a slim left gutter`)
    assert.equal(report.rects['.wabi-expertise'].width, width - 24, `${width}px: expertise fills the viewport with matching gutters`)
    assert.equal(report.rects['.studio-values'].x, 12, `${width}px: specialties matches the expertise gutter`)
    assert.equal(report.rects['.studio-values'].width, report.rects['.wabi-expertise'].width, `${width}px: specialties matches the expertise width`)
    if(width>700) {
      assert.equal(report.rects['.studio-values'].height,viewportHeight, `${width}px: specialties fills the exact screen height`)
      assert(await evaluate("document.querySelector('.studio-values-grid').getBoundingClientRect().width > document.querySelector('.studio-values').getBoundingClientRect().width*.85"), 'Specialties cards fill the available section width')
      const viewportFit=await evaluate("document.querySelector('#about').scrollIntoView({block:'start',behavior:'instant'});(()=>{const r=document.querySelector('#about').getBoundingClientRect();return {top:r.top,bottom:r.bottom,viewport:innerHeight}})()")
      assert(Math.abs(viewportFit.top)<1&&Math.abs(viewportFit.bottom-viewportFit.viewport)<1,'About navigation aligns the section to both screen edges')
      await evaluate('scrollTo({top:0,behavior:"instant"})')
    }
    assert(await evaluate("getComputedStyle(document.querySelector('.studio-values')).backgroundColor===getComputedStyle(document.querySelector('.wabi-expertise')).backgroundColor"), 'Sections use the same background')
    assert.equal(report.brokenImages.length, 0, `${width}px: broken images`)
    assert(await evaluate("Array.from(document.querySelectorAll('.hero-applications img,.hero-dashboard img')).every(img=>getComputedStyle(img).objectFit==='contain')"), 'Hero illustrations display their full composition')
    assert.match(report.heading.replace(/\s+/g, ' '), /We Make Business Faster\./)
    assert.deepEqual(report.services, ['Fast Applications', 'Fast Funnels', 'Fast Signups', 'Instant Quotations', 'Business Automation', 'Management Systems'])
    assert.deepEqual(report.clippedFooterLinks, [], `${width}px: footer links must fit`)
    assert(await evaluate("document.querySelector('.footer-display-wordmark').scrollWidth<=document.querySelector('.footer-display-wordmark').clientWidth+1"),'Brand wordmark fits without cropping')
    assert(await evaluate("getComputedStyle(document.querySelector('.footer-display-wordmark')).fontFamily===getComputedStyle(document.querySelector('.wabi-landing')).fontFamily"),'Footer uses the established site font')
    assert.equal(report.rects['.wabi-footer'].x,0,'Footer starts at the viewport edge')
    assert.equal(report.rects['.wabi-footer'].width,width,'Footer fills the viewport width')
    const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: report.height, scale: 1 } })
    await writeFile(path.join(output, `${width}.png`), Buffer.from(screenshot.data, 'base64'))
    const heroShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:viewportHeight,scale:1}})
    await writeFile(path.join(output,`hero-${width}.png`),Buffer.from(heroShot.data,'base64'))
    const footerClip=await evaluate("(()=>{const r=document.querySelector('.wabi-footer').getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()")
    const footerShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:footerClip})
    await writeFile(path.join(output,`footer-${width}.png`),Buffer.from(footerShot.data,'base64'))
    reports.push(report)
    console.log(`Screenshot ${width}px: ${report.height}px tall; no overflow; all images loaded`)

    if (width === 390) {
      await evaluate("document.querySelector('.mobile-menu-button').click()")
      assert.equal(await evaluate("document.querySelector('.mobile-menu-button').getAttribute('aria-expanded')"), 'true')
      await evaluate("document.querySelector('#mobile-navigation a[href=\"#work\"]').click()")
      assert.equal(await evaluate("document.querySelector('.mobile-menu-button').getAttribute('aria-expanded')"), 'false')
      await delay(100)
      assert.equal(await evaluate('location.hash'), '#work')
      const focused = await evaluate("document.querySelector('.cs-card[tabindex=\"0\"]').focus(); document.activeElement.getAttribute('aria-label')")
      await delay(200)
      await evaluate("document.querySelector('.cs-card[tabindex=\"0\"]').click()")
      await delay(200)
      // Touch interaction lifts a card before a second tap opens its preview.
      if (!await evaluate("!!document.querySelector('dialog')")) {
        await evaluate("document.querySelector('.cs-card[tabindex=\"0\"]').click()")
        await delay(200)
      }
      assert.equal(await evaluate("document.querySelector('dialog').open"), true)
      assert.equal(await evaluate("document.querySelector('#detail-title').textContent"), 'Blue Wave Zone')
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      await delay(100)
      assert.equal(await evaluate("!!document.querySelector('dialog')"), false)
      assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), focused)
      await evaluate("document.querySelector('[data-legal=privacy]').click()")
      await delay(100)
      assert.equal(await evaluate("document.querySelector('#detail-title').textContent"), 'Privacy information')
      await evaluate("document.querySelector('.dialog-close').click()")
      await evaluate("document.querySelector('[data-legal=terms]').click()")
      assert.equal(await evaluate("document.querySelector('#detail-title').textContent"),'Terms of use')
      await evaluate("document.querySelector('.dialog-close').click()")
      assert.equal(await evaluate("document.querySelector('.footer-email').getAttribute('href')"),'mailto:wabisabiclick2025@gmail.com','Footer email opens an enquiry')
      assert.equal(await evaluate("document.querySelector('.footer-phone').getAttribute('href')"),'tel:+27714329190','Footer phone opens a call')
      assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('[aria-label=\"Footer navigation\"] a')).map(a=>a.getAttribute('href'))"),['#home','#about','#services','#work'],'Footer navigation uses live section anchors')
      console.log('Mobile menu, anchor navigation, project preview, Escape, focus restoration, legal modal, and contact CTAs pass')
    }
  }
  const contactStatus = (await fetch(`${baseUrl}/contact`)).status
  assert.equal(contactStatus, 404, 'Retired contact page stays removed')
  await writeFile(path.join(output, 'report.json'), JSON.stringify({ baseUrl, reports, contactStatus, errors, externalFontWarnings: failures }, null, 2))
  assert.equal(errors.length, 0, `Browser errors: ${errors.join('; ')}`)
  console.log('Browser QA passes. Evidence: output/landing-qa/')
  await send('Browser.close')
} finally {
  socket?.close()
  chrome.kill()
}
