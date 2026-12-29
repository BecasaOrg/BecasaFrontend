import { campRoutes, type Camp, type PriceTier } from '../data/becasa'
import type { ApiCamp } from './types'

/* ============================================================
   Campamentos del backoffice (GET /camps) → formato del sitio.
   Fechas, precios, cupos, lugar y horario salen siempre del backend;
   del código solo salen los textos y fotos de cada ruta.
   ============================================================ */

const TZ = 'America/Bogota'
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const slugify = (s: string) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const day = (v?: string | null) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined)
const num = (v: unknown) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v))

const SPORTS: Record<string, string> = {
  futbol: 'Fútbol', football: 'Fútbol', soccer: 'Fútbol', voleibol: 'Voleibol', volleyball: 'Voleibol', tenis: 'Tenis', tennis: 'Tenis',
  natacion: 'Natación', swimming: 'Natación', atletismo: 'Atletismo', athletics: 'Atletismo', beisbol: 'Béisbol', baseball: 'Béisbol',
  basquetbol: 'Básquetbol', baloncesto: 'Básquetbol', basketball: 'Básquetbol',
}
export const sportName = (s?: string | null) => (s ? SPORTS[plain(s)] ?? cap(s) : 'Voleibol')

/* Las fechas del backend son días (sin hora): se formatean a mediodía UTC para que no cambien de día. */
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-CO', { ...o, timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'))
const dayN = (iso: string) => String(Number(iso.slice(8)))
const month = (iso: string) => fmt(iso, { month: 'long' })
const prevDay = (iso: string) => new Date(Date.parse(iso + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10)

function range(a: string, b: string) {
  if (a === b) return `${dayN(a)} de ${month(a)}`
  return a.slice(0, 7) === b.slice(0, 7) ? `${dayN(a)} al ${dayN(b)} de ${month(b)}` : `${dayN(a)} de ${month(a)} al ${dayN(b)} de ${month(b)}`
}
function longDates(a: string, b: string) {
  const year = b.slice(0, 4)
  const w = (d: string) => fmt(d, { weekday: 'long' })
  if (a === b) return cap(`${w(a)} ${dayN(a)} de ${month(a)} de ${year}`)
  if (prevDay(b) === a) return cap(`${w(a)} ${dayN(a)}${a.slice(0, 7) === b.slice(0, 7) ? '' : ` de ${month(a)}`} y ${w(b)} ${dayN(b)} de ${month(b)} de ${year}`)
  return `Del ${range(a, b)} de ${year}`
}

/** Convierte un campamento del backend. Devuelve undefined si no tiene fecha de inicio. */
export function toCamp(c: ApiCamp): Camp | undefined {
  const start = day(c.start_date)
  if (!start) return undefined
  const end = day(c.end_date) ?? start
  const city = c.city?.name ?? ''
  const opens = day(c.registration_start_date)
  const closes = day(c.registration_end_date) ?? start
  const from = opens ?? '2000-01-01'
  const label = (a: string, b: string) => (a === '2000-01-01' ? `Hasta el ${range(b, b)}` : range(a, b))

  // El registro extraordinario solo se muestra si el backoffice indica desde qué día aplica.
  const prices: PriceTier[] = []
  const regular = num(c.price)
  const extra = num(c.extraordinary_price)
  const extraFrom = day(c.extraordinary_price_from)
  const split = !!(extra && extraFrom && extraFrom > from && extraFrom <= closes)
  if (regular !== undefined) {
    const to = split ? prevDay(extraFrom!) : closes
    prices.push({ name: 'Registro regular', amount: regular, from, to, label: label(from, to) })
  }
  if (split) prices.push({ name: 'Registro extraordinario', amount: extra!, from: extraFrom!, to: closes, label: range(extraFrom!, closes) })

  const min = num(c.min_age), max = num(c.max_age)
  const routes = campRoutes
    .filter(r => (min ?? r.min) <= r.max && (max ?? r.max) >= r.min)
    .map(({ min: a, max: b, ...r }) => {
      // Discovery empieza en la edad mínima del campamento y Performance termina en la máxima.
      const lo = r.name === 'Ruta Discovery' ? min ?? a : Math.max(a, min ?? a)
      const hi = r.name === 'Ruta Performance' ? max ?? b : Math.min(b, max ?? b)
      return { ...r, ages: `${lo} a ${hi} años`, agesShort: `${lo}–${hi}` }
    })
  const state = c.city?.state?.name
  return {
    id: Number(c.id),
    slug: `${slugify(city || c.name)}-${c.id}`,
    name: c.name,
    sport: sportName(c.sport_type),
    city: city || c.name,
    title: `BECASA Camp ${start.slice(0, 4)} · ${city || c.name}`,
    year: start.slice(0, 4),
    dates: {
      start, end,
      days: start === end ? dayN(start) : `${dayN(start)}–${dayN(end)}`,
      month: fmt(end, { month: 'short' }).replace('.', ''),
      label: range(start, end), long: longDates(start, end),
    },
    venue: { name: c.address?.trim() || 'Lugar por confirmar', city: [city, state && state !== city ? state : ''].filter(Boolean).join(', ') },
    hours: c.schedule?.trim() || undefined,
    ages: { min, max },
    routes: routes.length ? routes : campRoutes.map(({ min: a, max: b, ...r }) => ({ ...r, ages: `${a} a ${b} años`, agesShort: `${a}–${b}` })),
    seats: num(c.available_spots),
    registration: { opens: from, closes },
    prices,
  }
}

const isActive = (c: ApiCamp) => c.is_active === undefined || c.is_active === true || Number(c.is_active) === 1

/** Campamentos para mostrar: activos en el backoffice y que no han terminado, del más próximo al más lejano. */
export function visibleCamps(list: ApiCamp[], now = new Date()): Camp[] {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now)
  return list.filter(isActive).map(toCamp).filter((c): c is Camp => !!c && c.dates.end >= today)
    .sort((a, b) => a.dates.start.localeCompare(b.dates.start))
}

/** Busca un campamento activo por la dirección del sitio (`cali-8` → id 8). */
export function campBySlug(list: ApiCamp[], slug?: string): Camp | undefined {
  const id = Number(slug?.match(/(?:^|-)(\d+)$/)?.[1])
  const found = id ? list.find(c => Number(c.id) === id && isActive(c)) : undefined
  return found && toCamp(found)
}
