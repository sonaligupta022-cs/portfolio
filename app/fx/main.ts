import css from './fx.css?inline'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { fx, hasWebGL, isPhone, reducedMotion } from './state'

gsap.registerPlugin(ScrollTrigger)


const still = reducedMotion()
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches

function injectStyles() {
  const s = document.createElement('style')
  s.dataset.fx = ''
  s.textContent = css
  document.head.append(s)
}

function smoothScroll() {
  if (still) return
  const lenis = new Lenis({ duration: 1.1, anchors: true, easing: (t) => 1 - Math.pow(1 - t, 4) })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  // The menu sheet locks the body; pause smooth scroll while it is open.
  const sheet = document.getElementById('sheet')
  if (sheet) new MutationObserver(() => (sheet.classList.contains('open') ? lenis.stop() : lenis.start())).observe(sheet, { attributes: true, attributeFilter: ['class'] })
}

function pointer() {
  addEventListener('pointermove', (e) => {
    fx.pointerX = (e.clientX / innerWidth) * 2 - 1
    fx.pointerY = (e.clientY / innerHeight) * 2 - 1
  }, { passive: true })
}

function scrollMotion() {
  const hero = document.querySelector<HTMLElement>('.hero')
  if (hero) {
    ScrollTrigger.create({
      trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
      onUpdate: (s) => { fx.heroOut = s.progress },
    })
    // hero content eases up and dims as the page moves on
    gsap.to('.hero-inner', { yPercent: -10, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
    // the photo clears out early, so the floating pages behind it are seen plainly
    gsap.to('.hero-photo', { opacity: 0, scale: 0.9, yPercent: -6, filter: 'blur(8px)', ease: 'power1.in',
      scrollTrigger: { trigger: hero, start: 'top top', end: '45% top', scrub: 0.6 } })
  }

  // photographs drift inside their frames
  document.querySelectorAll<HTMLImageElement>('.photo-card .frame img').forEach((img) => {
    gsap.fromTo(img, { yPercent: -6, scale: 1.14 }, {
      yPercent: 6, scale: 1.14, ease: 'none',
      scrollTrigger: { trigger: img.closest('figure') ?? img, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  })

  // selected work: rupee figures roll up when they arrive
  document.querySelectorAll<HTMLElement>('.matter b.matter-n, .matter > b').forEach((b) => {
    const m = b.textContent!.match(/^(₹?)([\d,]+)(.*)$/)
    if (!m) return
    const [, pre, num, post] = m
    const end = Number(num.replace(/,/g, ''))
    const o = { v: 0 }
    b.setAttribute('aria-label', b.textContent!)
    ScrollTrigger.create({
      trigger: b, start: 'top 88%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'expo.out', onUpdate: () => { b.textContent = pre + Math.round(o.v).toLocaleString('en-IN') + post } }),
    })
    b.textContent = pre + '0' + post
  })

  // footer name: letters rise with the scroll
  const big = document.querySelector<HTMLElement>('.footer .big')
  if (big) {
    big.querySelectorAll<HTMLElement>(':scope > span').forEach((word) => {
      word.innerHTML = [...word.textContent!].map((ch) => `<span class="fx-ch">${ch}</span>`).join('')
    })
    gsap.fromTo(big.querySelectorAll('.fx-ch'), { yPercent: 110, y: 0 }, {
      yPercent: 0, y: 0, ease: 'power3.out', stagger: 0.04,
      scrollTrigger: { trigger: big, start: 'top 95%', end: 'top 55%', scrub: 0.6 },
    })
  }
}

/** Hero headline: letters rise in, a light passes over the first line, letters lift near the cursor. */
function headline() {
  const h1 = document.querySelector<HTMLElement>('.hero h1')
  if (!h1) return
  const lines = [...h1.querySelectorAll<HTMLElement>('.ln')]
  const words = lines.map((ln) => ln.querySelector<HTMLElement>(':scope > span')).filter(Boolean) as HTMLElement[]
  const byLine = words.map((w) => {
    w.innerHTML = [...w.textContent!].map((ch) => `<span class="fx-l">${ch}</span>`).join('')
    return [...w.querySelectorAll<HTMLElement>('.fx-l')]
  })
  const all = byLine.flat()

  // 1. Entrance: letter by letter, line by line, out of each line's mask. If this layer
  // arrives late (slow network), the page's own line rise has already played: skip it.
  const tl = gsap.timeline({ delay: 0.15 })
  const early = performance.now() < 1200
  if (early) {
    byLine.forEach((letters, i) => {
      tl.fromTo(letters, { yPercent: 115, rotate: 9, opacity: 0 }, {
        yPercent: 0, rotate: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.028,
      }, i * 0.16)
    })
  }
  // 2. A light passes over the first line once the letters have landed.
  const first = byLine[0] ?? []
  const base = words[0] ? getComputedStyle(words[0]).color : ''
  const pass = () => gsap.timeline({ onComplete: () => { gsap.set(first, { clearProps: 'color,textShadow' }) } })
    .to(first, { color: '#FFF4DA', textShadow: '0 0 28px rgba(212,178,106,.65)', duration: 0.22, stagger: 0.045, ease: 'sine.out' })
    .to(first, { color: base, textShadow: '0 0 0px rgba(212,178,106,0)', duration: 0.5, stagger: 0.045, ease: 'sine.inOut' }, 0.22)
  tl.add(pass(), '-=0.2')
  // Once every letter has landed, open the line masks so lifted letters are not clipped.
  tl.call(() => lines.forEach((l) => { l.style.overflow = 'visible' }))

  // 3. Letters near the cursor lift in a wave (mouse only).
  if (fine) {
    const lift = all.map((l) => gsap.quickTo(l, 'y', { duration: 0.5, ease: 'power3.out' }))
    let raf = 0
    h1.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        all.forEach((l, i) => {
          const r = l.getBoundingClientRect()
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), (e.clientY - (r.top + r.height / 2)) * 1.6)
          lift[i](-Math.max(0, 1 - d / 160) * 14)
        })
      })
    })
    h1.addEventListener('pointerleave', () => { lift.forEach((f) => f(0)); pass() })
  }

  // 4. Leaving the hero, the three lines slide apart.
  const hero = h1.closest('.hero')
  ;[-7, 9, -4].forEach((x, i) => {
    if (lines[i]) gsap.to(lines[i], { xPercent: x, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
  })
}

/** About heading: an editorial reveal for "Governance for groups / that grow across / borders and boardrooms". */
function aboutTitle() {
  const h2 = document.getElementById('about-title')
  if (!h2) return
  const lines = [...h2.querySelectorAll<HTMLElement>(':scope > span')]
  if (!lines.length) return
  h2.setAttribute('aria-label', lines.map((l) => l.textContent).join(' '))
  lines.forEach((line) => {
    const words = line.textContent!.trim().split(/\s+/)
    line.setAttribute('aria-hidden', 'true')
    line.innerHTML = `<span class="fx-in">${words.map((w) => `<span class="fx-w">${w}</span>`).join(' ')}</span>`
  })
  h2.classList.add('fx-split')

  // The drawn underline sits under the serif line.
  const serif = h2.querySelector<HTMLElement>('.s .fx-in')
  let path: SVGPathElement | null = null
  if (serif) {
    serif.insertAdjacentHTML('beforeend',
      '<svg class="fx-swash" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M3 15 C 70 6, 120 20, 190 12 S 320 4, 397 13" /></svg>')
    path = serif.querySelector('path')
  }
  const len = path ? path.getTotalLength() : 0
  const draw = () => path && gsap.fromTo(path, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' })
  if (path) gsap.set(path, { strokeDasharray: len, strokeDashoffset: len })

  const byLine = lines.map((l) => [...l.querySelectorAll<HTMLElement>('.fx-w')])
  const bold = h2.querySelector<HTMLElement>('.b')
  gsap.set(byLine.flat(), { yPercent: 110, opacity: 0, filter: 'blur(10px)' })
  if (bold) gsap.set(bold, { fontWeight: 300 })

  const tl = gsap.timeline({ paused: true })
  byLine.forEach((words, i) => {
    tl.to(words, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.15, ease: 'expo.out', stagger: 0.07 }, i * 0.2)
  })
  // "that grow across": the line grows from light to its full weight.
  if (bold) tl.to(bold, { fontWeight: 650, duration: 1.1, ease: 'power2.inOut' }, 0.55)
  if (path) tl.add(draw()!, 0.85)
  tl.call(() => { gsap.set(byLine.flat(), { clearProps: 'filter,willChange' }) })

  ScrollTrigger.create({ trigger: h2, start: 'top 82%', once: true, onEnter: () => tl.play() })

  // Hovering the serif line draws the underline again.
  if (fine && serif && path) serif.addEventListener('pointerenter', () => { if (!tl.isActive()) draw() })

  // The three lines drift at slightly different speeds as the section passes.
  const about = h2.closest('section')
  if (isPhone()) return // on a narrow column the drift reads as misaligned lines
  lines.forEach((line, i) => {
    gsap.fromTo(line, { x: [-14, 10, 22][i] ?? 0 }, {
      x: [8, -6, -12][i] ?? 0, ease: 'none',
      scrollTrigger: { trigger: about, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  })
}

/** Credentials: panels rise out of depth, headings and rows arrive in a measured stagger,
 *  the panels tilt toward the cursor with a glare, and the timeline writes itself in. */
function credMotion() {
  const sec = document.querySelector<HTMLElement>('section.cred')
  if (!sec) return
  const panels = [...sec.querySelectorAll<HTMLElement>('.panel-dark, .panel-light')]

  // headings: short copy only, so characters can rise individually
  const heads = [...sec.querySelectorAll<HTMLElement>('h3')].map((h3) => {
    const label = h3.textContent!.trim()
    h3.setAttribute('aria-label', label)
    const chars: HTMLElement[] = []
    ;[...h3.childNodes].forEach((n) => {
      if (n.nodeType !== Node.TEXT_NODE || !n.textContent!.trim()) return
      const wrap = document.createElement('span')
      wrap.className = 'fx-hd'
      wrap.setAttribute('aria-hidden', 'true')
      wrap.innerHTML = n.textContent!.split(/(\s+)/).map((w) => /^\s+$/.test(w) ? w
        : `<span class="fx-hw">${[...w].map((c) => `<span class="fx-hc">${c}</span>`).join('')}</span>`).join('')
      n.replaceWith(wrap)
      chars.push(...wrap.querySelectorAll<HTMLElement>('.fx-hc'))
    })
    return { h3, chars, ico: h3.querySelector<HTMLElement>(':scope > .ico-box') }
  })

  panels.forEach((panel, pi) => {
    const rows = [...panel.querySelectorAll<HTMLElement>('.creds > li')]
    const icons = [...panel.querySelectorAll<HTMLElement>('.creds .ico-box')]
    const mine = heads.filter((h) => panel.contains(h.h3))
    gsap.set(panel, { transformPerspective: 1400, transformOrigin: '50% 100%' })
    const tl = gsap.timeline({ paused: true, delay: pi * 0.12 })
    tl.fromTo(panel, { opacity: 0, y: 90, rotateX: 14, scale: 0.94, filter: 'blur(6px)' },
      { opacity: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', clearProps: 'filter' })
    mine.forEach((h, i) => {
      if (h.ico) tl.fromTo(h.ico, { scale: 0.3, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.9, ease: 'back.out(2)' }, 0.25 + i * 0.5)
      tl.fromTo(h.chars, { yPercent: 110, rotateX: -70, opacity: 0 },
        { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.022 }, 0.3 + i * 0.5)
    })
    if (rows.length) tl.fromTo(rows, { opacity: 0, y: 26, filter: 'blur(8px)' },
      { opacity: 1, y: 0, x: 0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.08, clearProps: 'filter,transform' }, 0.45)
    if (icons.length) tl.fromTo(icons, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.08 }, 0.6)
    ScrollTrigger.create({ trigger: panel, start: 'top 82%', once: true, onEnter: () => tl.play() })

    // Milestones arrive one at a time as each reaches the reader.
    panel.querySelectorAll<HTMLElement>('.timeline > li').forEach(milestone)

    // the panel leans toward the cursor; a soft glare follows it (mouse only)
    if (!fine) return
    const glare = document.createElement('span')
    glare.className = 'fx-glare'
    glare.setAttribute('aria-hidden', 'true')
    panel.append(glare)
    const rx = gsap.quickTo(panel, 'rotateX', { duration: 0.8, ease: 'power3.out' })
    const ry = gsap.quickTo(panel, 'rotateY', { duration: 0.8, ease: 'power3.out' })
    panel.addEventListener('pointermove', (e) => {
      if (tl.isActive()) return
      const r = panel.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      rx((0.5 - y) * 5)
      ry((x - 0.5) * 6)
      panel.style.setProperty('--gx', `${x * 100}%`)
      panel.style.setProperty('--gy', `${y * 100}%`)
    })
    panel.addEventListener('pointerleave', () => { rx(0); ry(0) })
  })
}

/** One milestone: the dot lands with a gold burst, the year counts up to itself,
 *  then the title and the description follow it in. */
function milestone(li: HTMLElement) {
  const yr = li.querySelector<HTMLElement>('.yr')
  const title = li.querySelector<HTMLElement>(':scope > b')
  const body = li.querySelector<HTMLElement>(':scope > p')
  const year = yr ? Number(yr.textContent) : NaN
  if (yr && year) yr.setAttribute('aria-label', String(year))
  li.classList.add('fx-ms')
  gsap.set(li, { opacity: 0, x: -28 })
  if (title) gsap.set(title, { opacity: 0, y: 16, clipPath: 'inset(0 100% 0 0)' })
  if (body) gsap.set(body, { opacity: 0, y: 12, filter: 'blur(6px)' })

  const tl = gsap.timeline({ paused: true })
  tl.to(li, { opacity: 1, x: 0, duration: 0.9, ease: 'expo.out' })
    .call(() => li.classList.add('fx-landed'), [], 0.05)
  if (yr && year) {
    const o = { v: year - 14 }
    tl.to(o, { v: year, duration: 1.1, ease: 'expo.out', onUpdate: () => { yr.textContent = String(Math.round(o.v)) } }, 0)
  }
  if (title) tl.to(title, { opacity: 1, y: 0, clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'expo.out' }, 0.18)
  if (body) tl.to(body, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out', clearProps: 'filter' }, 0.32)
  ScrollTrigger.create({ trigger: li, start: 'top 88%', once: true, onEnter: () => tl.play() })
}

/** Footer signature: "Sonali Gupta" is signed in gold ink, left to right, with a glinting nib
 *  at the pen's edge; a flourish underlines it, a glint of light runs along the flourish, then it fades and is signed again. */
function footerSignature() {
  const foot = document.querySelector<HTMLElement>('.footer')
  if (!foot) return
  const fl = 'M40 236 C 230 204, 450 262, 640 226 S 900 196, 975 214'
  const box = document.createElement('div')
  box.className = 'fx-sign'
  box.setAttribute('aria-hidden', 'true')
  box.innerHTML = `<svg viewBox="0 0 1000 280" overflow="visible">
    <defs>
      <linearGradient id="fx-ink" x1="0" x2="1" y1="0" y2="0.3">
        <stop offset="0" stop-color="#0E1B33"/><stop offset=".5" stop-color="#2C4A7C"/><stop offset="1" stop-color="#0A1428"/>
      </linearGradient>
      <clipPath id="fx-wipe"><rect class="fx-sig-wipe" x="-20" y="-40" width="0" height="360"/></clipPath>
    </defs>
    <g clip-path="url(#fx-wipe)"><text class="fx-sig-t" x="20" y="190">Sonali Gupta</text></g>
    <path class="fx-sig-fl" d="${fl}"/>
    <path class="fx-sig-glint" d="${fl}"/>
    <circle class="fx-sig-nib" r="6" cx="20" cy="170"/>
  </svg>`
  const grid = foot.querySelector('.foot')
  if (grid) grid.after(box)
  else foot.prepend(box)

  const wipe = box.querySelector<SVGRectElement>('.fx-sig-wipe')!
  const text = box.querySelector<SVGTextElement>('.fx-sig-t')!
  const flo = box.querySelector<SVGPathElement>('.fx-sig-fl')!
  const glint = box.querySelector<SVGPathElement>('.fx-sig-glint')!
  const nib = box.querySelector<SVGCircleElement>('.fx-sig-nib')!
  const len = flo.getTotalLength()
  gsap.set(flo, { strokeDasharray: len, strokeDashoffset: len })
  gsap.set(glint, { strokeDasharray: `90 ${len}`, strokeDashoffset: 90, opacity: 0 })
  gsap.set(text, { fillOpacity: 0, strokeDasharray: 420, strokeDashoffset: 420 })

  if (still) {
    gsap.set(wipe, { attr: { width: 1040 } })
    gsap.set(text, { fillOpacity: 1, strokeDashoffset: 0 })
    gsap.set(flo, { strokeDashoffset: 0 })
    gsap.set(nib, { opacity: 0 })
    return
  }

  const pen = { x: 0 }
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.5 })
  // the pen travels left to right, the ink outline is laid down, then the ink fills in
  tl.to(pen, {
    x: 1040, duration: 2.6, ease: 'power1.inOut',
    onUpdate: () => {
      wipe.setAttribute('width', String(pen.x))
      nib.setAttribute('cx', String(20 + pen.x * 0.93))
      nib.setAttribute('cy', String(160 + Math.sin(pen.x / 26) * 34))
    },
  })
    .fromTo(nib, { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.3 }, 0)
    .to(text, { strokeDashoffset: 0, duration: 2.6, ease: 'power1.inOut' }, 0)
    .to(text, { fillOpacity: 1, duration: 1.2, ease: 'power2.out' }, 1.5)
    .to(nib, { opacity: 0, scale: 0.4, duration: 0.4 }, 2.5)
    // the flourish is drawn in one stroke
    .to(flo, { strokeDashoffset: 0, duration: 1.1, ease: 'power3.inOut' }, 2.35)
    .set(glint, { opacity: 1 })
    // light runs along the flourish once
    .fromTo(glint, { strokeDashoffset: 90 }, { strokeDashoffset: -len, duration: 1.6, ease: 'power2.inOut' }, 3.6)
    // the finished signature holds, then fades before the next signing
    .to(box, { opacity: 0, duration: 0.8, ease: 'power1.inOut' }, 7)
  // loops while the footer is in view, pauses when it is not
  ScrollTrigger.create({ trigger: foot, start: 'top 70%', animation: tl, toggleActions: 'play pause resume pause' })
}

function cardSpotlight() {
  document.querySelectorAll<HTMLElement>('.svc').forEach((card) => {
    const spot = document.createElement('span')
    spot.className = 'fx-spot'
    spot.setAttribute('aria-hidden', 'true')
    card.prepend(spot)
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${e.clientX - r.left}px`)
      card.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  })
}

function magneticButtons() {
  document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
    const toX = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' })
    const toY = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' })
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect()
      toX((e.clientX - (r.left + r.width / 2)) * 0.25)
      toY((e.clientY - (r.top + r.height / 2)) * 0.35)
    })
    btn.addEventListener('pointerleave', () => { toX(0); toY(0) })
  })
}

function start() {
  injectStyles()
  // Credentials becomes a deep navy band; the aurora canvas paints over this fallback when WebGL is on.
  document.querySelectorAll('section.cred, section.matters').forEach((el) => el.classList.add('fx-band'))
  footerSignature()
  // React, three.js and the scenes load as a separate chunk, only with WebGL.
  if (hasWebGL()) import('./mount3d').then((m) => m.mountScenes())
  if (still) return
  document.documentElement.classList.add('fx-on')
  pointer()
  smoothScroll()
  headline()
  aboutTitle()
  scrollMotion()
  cardSpotlight()
  credMotion()
  if (fine) magneticButtons()
  addEventListener('load', () => ScrollTrigger.refresh())
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
else start()
