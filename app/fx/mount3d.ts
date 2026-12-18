import { createElement, Suspense, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import HeroSheets from './HeroSheets'
import SkillsField from './SkillsField'
import BandGuilloche from './BandGuilloche'
import FooterGlobe from './FooterGlobe'

/** Loaded only when WebGL is available: React, three.js and the two scenes. */
function mount(host: HTMLElement, cls: string, Comp: ComponentType<{ host: HTMLElement }>, after?: Element | null) {
  const layer = document.createElement('div')
  layer.className = cls
  layer.setAttribute('aria-hidden', 'true')
  if (after) after.after(layer)
  else host.prepend(layer)
  createRoot(layer).render(createElement(Suspense, { fallback: null }, createElement(Comp, { host })))
  requestAnimationFrame(() => setTimeout(() => layer.classList.add('on'), 250))
}

export function mountScenes() {
  const hero = document.querySelector<HTMLElement>('.hero')
  if (hero) mount(hero, 'fx-hero', HeroSheets, hero.querySelector('.desk'))
  const skills = document.querySelector<HTMLElement>('section.skills')
  if (skills) mount(skills, 'fx-skills', SkillsField)
  const cred = document.querySelector<HTMLElement>('section.cred')
  if (cred) mount(cred, 'fx-cred', BandGuilloche)
  const matters = document.querySelector<HTMLElement>('section.matters')
  if (matters) mount(matters, 'fx-cred', BandGuilloche)
  const footer = document.querySelector<HTMLElement>('footer.footer')
  if (footer) mount(footer, 'fx-foot', FooterGlobe)
}
