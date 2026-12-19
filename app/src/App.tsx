import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { MotionConfig, motion, type Variants } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Fallback } from './components/Fallback'
import { CountUp } from './motion/CountUp'
import { Engraving } from './motion/Engraving'
import { RiseText } from './motion/RiseText'
import { startSmoothScroll } from './motion/smooth'
import { pose, POSES, type Part } from './scene/pose'
import { hasWebGL } from './scene/webgl'

gsap.registerPlugin(ScrollTrigger)

const Scene = lazy(() => import('./scene/Scene'))

const CONTACT = '/contact/'
const CV = './media/sonali-gupta-cv.pdf'
const LINKEDIN = 'https://www.linkedin.com/in/cssonaligupta/'
const YEAR = new Date().getFullYear()

const CHAPTERS = ['Profile', 'Record', 'Practice', 'Career', 'Work', 'Credentials', 'Contact']

const RECORD =
  'Each time the sole or senior company secretary, reporting to the CFO or MD. Board meetings from notice to minutes, every ROC filing on time with zero penalties, an agreement vault that tracks renewals, and 300+ employees trained on what the law now asks of them.'

const AREAS: { part: Part; name: string; text: string; tags: string }[] = [
  { part: 'covers', name: 'Corporate secretarial', text: 'Board, committee, EGM and AGM meetings from notice to minutes, statutory registers and annual reports for a group of companies.', tags: 'Companies Act, 2013 · SS-1, SS-2 · MGT-7, AOC-4' },
  { part: 'spine', name: 'FEMA and cross-border', text: 'ODI, APR, FLA and LEI filings, and governance for subsidiaries in the Netherlands, the UK, Germany and Dubai.', tags: 'FEMA · RBI · ECB · ODI' },
  { part: 'pages', name: 'Contracts', text: '800+ documents drafted and vetted, kept in an agreement vault with renewal tracking.', tags: 'NDAs · MSAs · SHAs · SPAs' },
  { part: 'gavel', name: 'Litigation and NCLT', text: 'Legal notices and replies, NCLT hearings attended, and outside counsel briefed for NCLT and NCLAT matters.', tags: 'NCLT · NCLAT · DPDPA 2023 · POSH' },
  { part: 'ribbon', name: 'Capital and banking', text: 'Private placements, IPO work from offer documents to listing readiness, and bank facilities reviewed for risky clauses.', tags: 'Placements · IPO · Credit ratings' },
]

const ROLES = [
  { years: '2025 – now', firm: 'Hero Cycles Limited', title: 'Company Secretary & Legal Manager', where: 'Gurugram · reports to the CFO', text: "Runs secretarial and legal work for Hero Cycles and 28 domestic and international entities with a team of three company secretaries. Part of the IPO team for Hero Motors Limited, through every stage of the process." },
  { years: '2023 – 2025', firm: 'Machino Polymers Limited', title: 'Company Secretary & Legal Adviser', where: 'Gurugram · reports to the CFO and MD', text: 'Sole CS and legal adviser to the board of a ₹1,000 crore PP compound maker with seven group companies and a Dubai subsidiary. Closed the gaps internal audit raised.' },
  { years: '2013 – 2023', firm: 'Trimula Industries Limited', title: 'Company Secretary', where: 'Varanasi · reports to the MD', text: 'Sole CS for over ten years at a ₹550 crore sponge iron and billets maker with eight group companies. Zero adverse observations in any audit.' },
  { years: '2010 – 2013', firm: 'Manoj Kr. Mandal & Associates', title: 'Company Secretary trainee', where: 'New Delhi', text: 'ROC filings and secretarial practice for 500+ client companies while completing the CS course and an LL.B., placing third in her law batch.' },
]

const WORK: { value: number; prefix?: string; suffix?: string; label?: string; title: string; text: string; where: string }[] = [
  { value: 800, prefix: '₹', suffix: ' Cr', title: 'Bank facilities, minus the risky clauses', text: "Credit facility documents worth ₹800 crore with multiple banks, including SBI and ICICI, negotiated until the clauses exposing the company were out.", where: 'Hero Cycles, 2025' },
  { value: 0, label: 'Dubai', title: 'Preference shares where only equity was expected', text: 'Reviewed UAE company law, clarified the provisions with Dubai authorities and completed the allotment in the subsidiary.', where: 'Machino Polymers, 2024' },
  { value: 150, prefix: '₹', suffix: ' Cr', title: 'A coal import, from contract to delivery', text: 'Trade agreements, FEMA filings and remittances, customs, port handling and rail freight, through to the buyer.', where: 'Trimula Industries, 2016' },
  { value: 144, prefix: '₹', suffix: ' Cr', title: 'Private placement and a new partner', text: 'Due diligence with EY and Diwan Ji Desai for a partner taking a 50% stake, through documents, filings and allotment.', where: 'Trimula Industries, 2014' },
]

const ease = [0.22, 1, 0.36, 1] as const
const enter: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, ease, delay: 0.55 + i * 0.08 } }),
}

function Button({ href, children, variant = 'solid', download }: { href: string; children: ReactNode; variant?: 'solid' | 'quiet'; download?: boolean }) {
  return (
    <motion.a
      className={`btn btn--${variant}`}
      href={href}
      download={download || undefined}
      whileHover={{ y: -2 }}
      whileTap={{ y: 0, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
    >
      {children}
    </motion.a>
  )
}

export default function App() {
  const main = useRef<HTMLElement>(null)
  const [webgl] = useState(hasWebGL)
  const [activePart, setActivePart] = useState<Part | null>(null)
  const [chapter, setChapter] = useState(0)

  useLayoutEffect(() => {
    const stopSmooth = startSmoothScroll()
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('main > section')
      Object.assign(pose, POSES[0], { turn: 0 })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Career chapters: pin the section and turn through the roles.
        const career = document.querySelector<HTMLElement>('#career')!
        const roles = gsap.utils.toArray<HTMLElement>('.role')
        career.dataset.pin = ''
        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: career, start: 'top top', end: () => `+=${(roles.length - 1) * innerHeight * 0.85}`,
            pin: true, scrub: 0.8, anticipatePin: 1,
          },
        })
        gsap.set(roles.slice(1), { autoAlpha: 0, yPercent: 12 })
        roles.slice(1).forEach((r, i) => {
          tl.to(roles[i], { autoAlpha: 0, yPercent: -12, duration: 0.5 }, i)
            .to(r, { autoAlpha: 1, yPercent: 0, duration: 0.5 }, i + 0.3)
            .to('.role-dots i', { scaleX: (k: number) => (k === i + 1 ? 1 : 0.35), opacity: (k: number) => (k === i + 1 ? 1 : 0.4), duration: 0.3 }, i + 0.3)
        })
        // The book turns once around while the roles change.
        tl.fromTo(pose, { turn: 0 }, { turn: -Math.PI * 2, ease: 'none', duration: roles.length - 1 + 0.3, immediateRender: false }, 0)

        // The record paragraph lights up word by word.
        gsap.fromTo('.record .w', { opacity: 0.16 }, {
          opacity: 1, ease: 'none', stagger: 0.1,
          scrollTrigger: { trigger: '.record', start: 'top 78%', end: 'bottom 42%', scrub: true },
        })
        return () => { delete career.dataset.pin }
      })

      // The object moves to each section's pose as the section scrolls in.
      sections.slice(1).forEach((sec, i) => {
        gsap.fromTo(pose, { ...POSES[i] }, {
          ...POSES[i + 1], ease: 'power1.inOut', immediateRender: false,
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: 1 },
        })
      })

      // Chapter rail.
      gsap.fromTo('.rail__fill', { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: main.current, start: 'top top', end: 'bottom bottom', scrub: true },
      })
      sections.forEach((el, i) => {
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setChapter(i) })
      })
    }, main)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => { ctx.revert(); mm.revert(); stopSmooth() }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">Skip to content</a>

      {webgl ? (
        <Suspense fallback={<Fallback />}>
          <Scene activePart={activePart} />
        </Suspense>
      ) : (
        <Fallback />
      )}
      <span className="stage-fade" aria-hidden="true" />

      <header className="top">
        <a className="mark" href="#profile" aria-label="Sonali Gupta, FCS: back to top">
          <span className="mark__sq" aria-hidden="true">SG</span>
          <span className="mark__name">Sonali Gupta<span>, FCS</span></span>
        </a>
        <nav className="top__nav" aria-label="Sections">
          <a className="link" href="#practice">Practice</a>
          <a className="link" href="#career">Career</a>
          <a className="link" href="#work">Work</a>
          <a className="link" href="#credentials">Credentials</a>
        </nav>
        <Button href={CONTACT}>Email Sonali</Button>
      </header>

      <nav className="rail" aria-label="Chapters">
        <span className="rail__track" aria-hidden="true"><span className="rail__fill" /></span>
        <ol>
          {CHAPTERS.map((name, i) => (
            <li key={name}>
              <a href={`#${['profile', 'record', 'practice', 'career', 'work', 'credentials', 'contact'][i]}`} aria-current={chapter === i ? 'step' : undefined}>
                <span className="rail__n">0{i + 1}</span>
                <span className="rail__name">{name}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <main id="main" ref={main}>
        {/* 1 — profile */}
        <section className="panel panel--hero" id="profile" aria-labelledby="hero-title">
          <div className="col">
            <motion.p className="kicker" initial="hidden" animate="shown" variants={enter} custom={-3}>
              <span className="dot" aria-hidden="true" />Open to senior CS and legal roles in Delhi NCR
            </motion.p>
            <RiseText id="hero-title" text="Company secretary and legal manager, Gurugram" />
            <motion.p className="lede" initial="hidden" animate="shown" variants={enter} custom={0}>
              Sonali Gupta, FCS. Thirteen years as the sole or senior company secretary at three manufacturing groups,
              now running secretarial and legal work for Hero Cycles and 28 entities.
            </motion.p>
            <motion.div className="actions" initial="hidden" animate="shown" variants={enter} custom={1}>
              <Button href={CONTACT}>Email Sonali</Button>
              <Button href={CV} variant="quiet" download>Download the CV</Button>
            </motion.div>
          </div>
          <motion.dl className="facts" initial="hidden" animate="shown">
            {[
              { v: 13, l: 'years as company secretary' },
              { v: 28, l: 'entities governed today' },
              { v: 800, s: '+', l: 'documents drafted and vetted' },
            ].map((f, i) => (
              <motion.div key={f.l} variants={enter} custom={2 + i}>
                <dt><CountUp value={f.v} suffix={f.s} /></dt>
                <dd>{f.l}</dd>
              </motion.div>
            ))}
          </motion.dl>
        </section>

        {/* 2 — record: word-by-word highlight */}
        <section className="panel" id="record" aria-labelledby="record-title">
          <div className="col">
            <h2 id="record-title" className="label">The record</h2>
            <p className="record" aria-label={RECORD}>
              {RECORD.split(' ').map((w, i) => (
                <span key={i} className="w" aria-hidden="true">{w} </span>
              ))}
            </p>
          </div>
        </section>

        {/* 3 — practice: exploded view */}
        <section className="panel" id="practice" aria-labelledby="practice-title">
          <div className="col">
            <h2 id="practice-title">Five areas of practice</h2>
            <ol className="areas" onMouseLeave={() => setActivePart(null)}>
              {AREAS.map((a, i) => (
                <li key={a.name} onMouseEnter={() => setActivePart(a.part)} data-active={activePart === a.part || undefined}>
                  <span className="areas__n" aria-hidden="true">0{i + 1}</span>
                  <h3>{a.name}</h3>
                  <p>{a.text}</p>
                  <p className="areas__tags">{a.tags}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4 — career: pinned chapters */}
        <section className="panel career" id="career" aria-labelledby="career-title">
          <div className="col">
            <h2 id="career-title">Thirteen years across three groups</h2>
            <div className="roles">
              {ROLES.map((r) => (
                <article className="role" key={r.firm}>
                  <p className="role__years">{r.years}</p>
                  <h3>{r.firm}</h3>
                  <p className="role__title">{r.title} <span>· {r.where}</span></p>
                  <p className="role__text">{r.text}</p>
                </article>
              ))}
            </div>
            <span className="role-dots" aria-hidden="true">
              {ROLES.map((r, i) => <i key={r.firm} style={i ? { transform: 'scaleX(0.35)', opacity: 0.4 } : undefined} />)}
            </span>
          </div>
        </section>

        {/* 5 — selected work */}
        <section className="panel" id="work" aria-labelledby="work-title">
          <div className="col">
            <h2 id="work-title">Selected transactions</h2>
            <ul className="work">
              {WORK.map((w) => (
                <li key={w.title}>
                  <p className="work__fig">{w.label ?? <CountUp value={w.value} prefix={w.prefix} suffix={w.suffix} />}</p>
                  <div>
                    <h3>{w.title}</h3>
                    <p>{w.text}</p>
                    <p className="work__where">{w.where}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6 — credentials: engraved portrait */}
        <section className="panel" id="credentials" aria-labelledby="cred-title">
          <div className="col col--split">
            <Engraving src="./media/sonali-gupta-portrait-600w.webp" alt="Portrait of Sonali Gupta" focusY={0.35} />
            <div>
              <h2 id="cred-title">Fellow of the ICSI, with an LL.B. and a B.Com.</h2>
              <ul className="creds">
                <li><strong>Fellow Company Secretary</strong><span>The Institute of Company Secretaries of India, since 2012</span></li>
                <li><strong>Bachelor of Laws (LL.B.)</strong><span>Third in her law batch</span></li>
                <li><strong>Chairperson, ICSI Varanasi Chapter</strong><span>2023–24, and ICSI faculty 2014–2018</span></li>
              </ul>
              <a className="link link--arrow" href="/skills/">See all 116 skills</a>
            </div>
          </div>
        </section>

        {/* 7 — contact */}
        <section className="panel panel--end" id="contact" aria-labelledby="end-title">
          <div className="close">
            <h2 id="end-title">Senior company secretary roles in Delhi NCR</h2>
            <p className="body">Send the role and the group it covers. The CV has the full record, filing by filing.</p>
            <div className="actions actions--center">
              <Button href={CONTACT}>Email Sonali</Button>
              <Button href={CV} variant="quiet" download>Download the CV</Button>
            </div>
          </div>
          <footer className="foot">
            <span>© {YEAR} Sonali Gupta, FCS · Gurugram, Haryana</span>
            <nav aria-label="Footer">
              <a className="link" href={LINKEDIN} rel="noopener">LinkedIn</a>
              <a className="link" href="/services/">Services</a>
              <a className="link" href="/">Main site</a>
            </nav>
          </footer>
        </section>
      </main>
    </MotionConfig>
  )
}
