'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import s from './Landing.module.css'
import { Icon, LinkButton, Pending, Pill } from '../components/ui/ui'
import Experience from '../components/Experience'
import { BecasaBanner } from '../components/SiteBlocks'
import Faq from '../components/Faq'
import Video from '../components/Video'
import { cop, img, promoActive, sports as baseSports, valueProps, brands, type Camp } from '../data/becasa'
import { waBecasa } from '../data/asa'
import c from './CampDetail.module.css'
import { campStatus, daysUntil, useSession } from '../lib/app'

// pos: encuadre en celular para que se vean los rostros (ajuste 14 dic).
const slidePos: Record<number, string> = { 12: '69% center', 13: '67% center', 14: '77% center', 15: '87% center', 16: '84% center' }
const slides = [12, 13, 14, 15, 16].map(n => ({ src: img(`slider/slide${n}.webp`), sm: img(`slider/slide${n}-sm.webp`), pos: slidePos[n] }))

/** `camps`: campamentos vigentes del backoffice (null si no se pudieron cargar). */
export default function Landing({ camps: loaded }: { camps: Camp[] | null }) {
  const camps = loaded ?? []
  // Destacado: el próximo con inscripciones abiertas o, si no hay, el más cercano.
  const camp: Camp | undefined = camps.find(c => campStatus(c).kind === 'open') ?? camps[0]
  // Pestañas: los deportes del sitio y cualquier otro que tenga un campamento vigente.
  const sports = [...new Set([...baseSports, ...camps.map(c => c.sport)])]
  const [slide, setSlide] = useState(0)
  const [sport, setSport] = useState(camp?.sport ?? 'Voleibol')
  const status = camp && campStatus(camp)
  const user = useSession()
  const reg = (slug: string) => (user ? `/becasa/registrate?camp=${slug}` : `/becasa/crea-tu-perfil?camp=${slug}`)
  const days = camp ? daysUntil(camp.dates.start) : 0

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const t = setInterval(() => setSlide(v => (v + 1) % slides.length), 6000)
    return () => clearInterval(t)
  }, [])

  const campsBySport = camps.filter(c => c.sport === sport)

  return (
    <>
      {/* HERO */}
      <section className={s.hero} aria-labelledby="hero-title">
        <div className={s.slides} aria-hidden="true">
          {slides.map((x, k) => <img key={x.src} src={x.src} srcSet={`${x.sm} 960w, ${x.src} 1920w`} sizes="(max-width: 899px) 250vw, 100vw" alt="" className={k === slide ? s.on : ''} style={{ '--pos': x.pos } as CSSProperties} fetchPriority={k === 0 ? 'high' : 'low'} />)}
        </div>
        <div className={s.shade} />
        <div className={`container ${s.heroInner}`}>
          <div>
            <h1 id="hero-title" className={`display ${s.heroTitle}`}>BECASA Camp{camp && ` ${camp.year}`}<span>{camp ? `Próxima parada: ${camp.city}` : 'Nuevas fechas muy pronto'}</span></h1>
            <p className={s.heroText}>Tu talento no es suficiente si no sabes qué hacer con él. BECASA Camp te da <strong>claridad, mentoría y herramientas</strong> para convertirlo en un camino real donde combinas la academia y el deporte.</p>
            <div className={s.heroActions}>
              <LinkButton href="#campamentos" onClick={e => { e.preventDefault(); document.getElementById('campamentos')?.scrollIntoView({ behavior: 'smooth' }) }}>Ver deportes y fechas {Icon.arrow}</LinkButton>
            </div>
            <div className={s.dots} role="group" aria-label="Fotos del encabezado">
              {slides.map((_, k) => <button key={k} aria-label={`Foto ${k + 1}`} aria-current={k === slide} onClick={() => setSlide(k)} />)}
            </div>
          </div>

          {camp && status ? (
          <aside className={s.ticket} aria-label="Próximo campamento">
            <div className={s.ticketHead}>
              <small>Próximo campamento</small>
              {days > 0 && <Pill>Faltan {days} días</Pill>}
            </div>
            <div className={s.ticketMain}>
              <div className={s.date}><b>{camp.dates.days}</b><span>{camp.dates.month}</span></div>
              <div>
                <p className={s.ticketCity}>{camp.city}</p>
                <p>{camp.venue.name}</p>
                <p>{camp.dates.long}</p>
              </div>
            </div>
            <p className={`${s.status} ${status.kind === 'open' ? s.open : ''}`}>{status.label}</p>
            {status.tier && (
              <div className={s.price}><small>{status.kind === 'soon' ? 'Registro desde' : status.tier.name}</small><b>{cop(status.tier.amount)} <small>COP</small></b></div>
            )}
            {status.kind === 'open'
              ? <LinkButton className={s.ticketCta} variant="dark" href={reg(camp.slug)}>Inscríbete ahora</LinkButton>
              : <LinkButton className={s.ticketCta} variant="dark" href={`/becasa/${camp.slug}`}>Ver campamento</LinkButton>}
          </aside>
          ) : (
          <aside className={s.ticket} aria-label="Próximo campamento">
            <div className={s.ticketHead}><small>Próximo campamento</small></div>
            <div><p className={s.soonTitle}>Muy pronto</p><p>Estamos preparando las próximas fechas. Crea tu perfil y marca tu deporte: te avisamos apenas se abra un campamento.</p></div>
            <LinkButton className={s.ticketCta} variant="dark" href="/becasa/crea-tu-perfil">Crea tu perfil</LinkButton>
          </aside>
          )}
        </div>
      </section>

      {/* BANNER BUCARAMANGA (en móvil se usa la pieza vertical) */}
      {promoActive() && <div className={`container ${s.bannerWrap}`}><BecasaBanner section={false} /></div>}


      {/* INTRO + PROPUESTA DE VALOR */}
      <section className={s.intro} aria-labelledby="intro-title">
        <div className={`container ${s.introGrid}`}>
          <h2 id="intro-title" className={`display ${s.introTitle}`}>Entrenas, entiendes tu nivel y descubres cómo convertir tu talento en <mark>oportunidades académicas</mark> y de vida.</h2>
          <ol className={s.props}>
            {valueProps.map(v => <li key={v.k}><b>{v.k}</b><p>{v.t}</p></li>)}
          </ol>
        </div>
      </section>

      {/* CAMPAMENTOS */}
      <section className={`glow ${s.camps}`} id="campamentos" aria-labelledby="camps-title">
        <div className="container">
          <div className={s.campsHead}>
            <h2 id="camps-title" className="display">Campamentos</h2>
            <p>Elige tu deporte. Cada campamento tiene su ruta, fechas y valor de inscripción.</p>
          </div>

          <div role="tablist" aria-label="Deportes" className={s.sportTabs}>
            {sports.map(sp => {
              const n = camps.filter(c => c.sport === sp).length
              return (
                <button key={sp} role="tab" aria-selected={sport === sp} aria-controls="camps-panel" onClick={() => setSport(sp)}>
                  {sp}{n > 0 && <span className={s.count}>{n}</span>}
                </button>
              )
            })}
          </div>

          <div id="camps-panel" role="tabpanel" aria-label={sport}>
            {campsBySport.length ? campsBySport.map(c => {
              const st = campStatus(c)
              return (
                <article key={c.slug} className={s.campCard}>
                  <div className={s.campTop}>
                    <div className={s.badge}><img src={img('icons/becasa-ok.svg')} alt="BECASA Camp" /></div>
                    <div>
                      <h3 className="display">{c.name}</h3>
                      <p>{c.sport} · {c.city} · {c.dates.long}</p>
                    </div>
                  </div>
                  <dl className={s.facts}>
                    <div><dt>Lugar</dt><dd>{c.venue.name}</dd></div>
                    <div><dt>Horario</dt><dd>{c.hours ?? <Pending />}</dd></div>
                    <div><dt>Rutas</dt><dd>{c.routes.map(r => `${r.name.replace(/^Ruta /, '')} ${r.agesShort}`).join(' · ')}</dd></div>
                    <div><dt>Cupos</dt><dd>{c.seats === undefined ? <Pending /> : c.seats > 0 ? `${c.seats} disponibles` : 'Agotados'}</dd></div>
                  </dl>
                  <div className={s.campBottom}>
                    <p className={s.status}>{st.label}{st.tier && ` · ${cop(st.tier.amount)} COP`}</p>
                    <div className={s.campActions}>
                      <LinkButton variant="light" href={`/becasa/${c.slug}`}>Información</LinkButton>
                      {st.kind === 'open' && <LinkButton href={reg(c.slug)}>Regístrate</LinkButton>}
                    </div>
                  </div>
                </article>
              )
            }) : loaded === null ? (
              <div className={s.emptySport}>
                <h3>No pudimos cargar los campamentos</h3>
                <p>Intenta de nuevo en unos minutos o escríbenos por WhatsApp y te contamos las próximas fechas.</p>
                <LinkButton href={waBecasa()} target="_blank" rel="noreferrer">Escribir por WhatsApp</LinkButton>
              </div>
            ) : (
              <div className={s.emptySport}>
                <h3>{sport}: muy pronto</h3>
                <p>Aún no hay fechas de BECASA Camp para {sport.toLowerCase()}. Crea tu perfil y marca tu deporte: te avisamos apenas se abra un campamento.</p>
                <LinkButton href="/becasa/crea-tu-perfil">Crea tu perfil</LinkButton>
              </div>
            )}
          </div>

          <p className={s.campsNote}>Claridad para entender tu nivel, dirección para dar el siguiente paso, herramientas para construir tu proceso y confianza para creer en tu futuro, mientras compartes con otros atletas.</p>
        </div>
      </section>

      <Experience />

      {/* MARCAS HISTÓRICAS (H16): quienes han apoyado ediciones anteriores; no implica patrocinio de la próxima edición */}
      <section className={c.partners} aria-labelledby="marcas-title">
        <div className={c.partnerRow}>
          <div className={`container ${c.rowHead}`}>
            <h2 id="marcas-title" className="sr-only">Marcas que han hecho posible BECASA</h2>
          </div>
          <div className={c.track}>
            <div className={`${c.marquee} ${c.left}`}>
              {[0, 1].map(g => (
                <ul key={g} className={c.marqueeGroup} aria-hidden={g === 1 || undefined}>
                  {[...brands, ...brands].map((x, k) => (
                    <li key={k} className={c.logo}><img src={x.logo} alt={g || k >= brands.length ? '' : x.name} loading="lazy" /></li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + VIDEO */}
      <section className={`glow ${s.faq}`} aria-labelledby="faq-title">
        <img className={s.swoosh} src={img('icons/forma.svg')} alt="" aria-hidden="true" />
        <div className="container">
          <h2 id="faq-title" className={`display ${s.faqTitle}`}>Preguntas frecuentes</h2>
          <div className={s.faqGrid}>
            <Faq />
            <div className={s.faqAside}>
              <Video vertical src="https://www.instagram.com/reel/DcSIWupN-ac/embed/" link="https://www.instagram.com/reel/DcSIWupN-ac/" />
              <p>¿Tienes otra pregunta? Escríbenos y un mentor de ASA te responde.</p>
              <div><LinkButton variant="ghost" href={waBecasa()} target="_blank" rel="noreferrer">Escribir por WhatsApp</LinkButton></div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
