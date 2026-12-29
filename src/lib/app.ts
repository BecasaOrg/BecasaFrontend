import { useSyncExternalStore } from 'react'
import type { Camp, PriceTier } from '../data/becasa'
import type { ApiRegistration } from './types'
import { getSession, logout as logoutAction } from '../app/actions'

/* ============================================================
   Navegación y sesión del sitio.
   - `go(path)` navega con el router de Next.js (lo registra SiteShell).
   - La sesión viene del backend (cookie httpOnly) a través de getSession().
   ============================================================ */

type Router = { push: (href: string) => void }
let router: Router | null = null
export const setRouter = (r: Router) => { router = r }
export const go = (path: string) => { if (router) router.push(path); else if (typeof window !== 'undefined') window.location.assign(path) }

/** Perfil del atleta tal como lo usa la interfaz. Se arma con los datos del backend. */
export type Athlete = {
  id?: number
  firstName: string; lastName: string; email: string; sport: string; country: string; city: string
  birth: string; phone: string; gender?: string; gradYear?: string; photo?: string
  // Datos de evento: se toman de la última inscripción para no volver a pedirlos.
  documento?: string; experiencia?: string; posicion?: string[]; nivel?: string; talla?: string
  club?: string; colegio?: string; eps?: string; alimentacion?: string; medica?: string
  acudiente?: string; acudienteTel?: string; acudienteMail?: string; comentarios?: string
  /** Inscripciones tal como las devuelve el backend (estado de pago, valor, cuotas). */
  apiRegistrations: ApiRegistration[]
  badges: { event: string; year: string; city: string }[]
  badgeRequests?: { event: string; file: string; status: 'review' | 'rejected'; sent: string }[]
  done: Record<string, boolean>
  files: Record<string, string>
  showcase?: boolean
}

export const GENDER_TO_API: Record<string, 'M' | 'F' | 'Other'> = { Femenino: 'F', Masculino: 'M', 'Prefiero no decir': 'Other' }
const GENDER_FROM_API: Record<string, string> = { F: 'Femenino', M: 'Masculino', Other: 'Prefiero no decir' }
/** Niveles del diseño → valores que acepta el backend (principiante | intermedio | avanzado). */
export const LEVEL_TO_API: Record<string, string> = {
  'Formativo / escolar': 'principiante', 'Club / liga': 'intermedio', Departamental: 'avanzado', 'Selección nacional': 'avanzado',
}

/* ---------- Sesión ---------- */
type State = { user: Athlete | null; loaded: boolean }
let state: State = { user: null, loaded: false }
const subs = new Set<() => void>()
const emit = (s: State) => { state = s; subs.forEach(f => f()) }
const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb) } }
const SERVER: State = { user: null, loaded: false }

function toAthlete(s: NonNullable<Awaited<ReturnType<typeof getSession>>>): Athlete {
  const u = s.user
  const regs = [...s.registrations].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  const last = regs[0]
  const str = (v: unknown) => (v === null || v === undefined || v === '' ? undefined : String(v))
  const levelLabel = last?.skill_level ? Object.entries(LEVEL_TO_API).find(([, v]) => v === last.skill_level)?.[0] : undefined
  return {
    id: u.id,
    firstName: u.name ?? '', lastName: u.last_name ?? '', email: u.email ?? '', sport: u.sport ?? '',
    country: s.country ?? '', city: s.city ?? '', birth: (u.birth_date ?? '').slice(0, 10), phone: u.phone ?? '',
    gender: u.gender ? GENDER_FROM_API[u.gender] : undefined, gradYear: str(u.graduation_year), photo: u.avatar ?? undefined,
    documento: str(last?.identification_number), experiencia: str(last?.years_experience),
    posicion: last?.position ? last.position.split(',').map(x => x.trim()).filter(Boolean) : undefined,
    nivel: levelLabel, talla: str(last?.shirt_size), club: str(last?.club_name), colegio: str(last?.school_name),
    // El certificado de EPS se pide en cada inscripción (el backend lo guarda por inscripción).
    eps: undefined,
    medica: str(last?.medical_conditions ?? last?.dietary_restrictions),
    acudiente: str(last?.guardian_name), acudienteTel: str(last?.guardian_phone), acudienteMail: str(last?.guardian_email),
    apiRegistrations: regs,
    badges: [], done: {}, files: {},
  }
}

export const auth = {
  get: () => state.user,
  /** Vuelve a leer la sesión del backend. */
  refresh: async () => {
    try {
      const s = await getSession()
      emit({ user: s ? toAthlete(s) : null, loaded: true })
    } catch {
      emit({ user: null, loaded: true })
    }
    return state.user
  },
  /** `auth.set(null)` cierra la sesión. */
  set: (a: Athlete | null) => {
    if (a === null) { emit({ user: null, loaded: true }); logoutAction().catch(() => {}) }
    else emit({ user: a, loaded: true })
  },
  /** Cambios solo locales (funciones del tablero que aún no tienen backend). */
  patch: (p: Partial<Athlete>) => { if (state.user) emit({ ...state, user: { ...state.user, ...p } }) },
}

export function useSession() {
  return useSyncExternalStore(subscribe, () => state.user, () => SERVER.user)
}
export function useSessionLoaded() {
  return useSyncExternalStore(subscribe, () => state.loaded, () => SERVER.loaded)
}

/* ---------- Estado de precios e inscripciones por fecha ---------- */
const d = (s: string) => new Date(s + 'T00:00:00-05:00')
const endOf = (s: string) => new Date(s + 'T23:59:59-05:00')
export const today = () => new Date()

export type TierState = 'upcoming' | 'active' | 'closed'
export const tierState = (t: PriceTier, now = today()): TierState => (now < d(t.from) ? 'upcoming' : now > endOf(t.to) ? 'closed' : 'active')

export type CampStatus = { kind: 'soon' | 'open' | 'closed' | 'done'; label: string; tier?: PriceTier }
export function campStatus(c: Camp, now = today()): CampStatus {
  if (now > endOf(c.dates.end)) return { kind: 'done', label: 'Finalizado' }
  if (now < d(c.registration.opens)) {
    const opens = d(c.registration.opens).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })
    return { kind: 'soon', label: `Inscripciones desde el ${opens}`, tier: c.prices[0] }
  }
  if (now > endOf(c.registration.closes)) return { kind: 'closed', label: 'Inscripciones cerradas' }
  if (c.seats !== undefined && c.seats <= 0) return { kind: 'closed', label: 'Cupos agotados' }
  const tier = c.prices.find(t => tierState(t, now) === 'active') ?? (c.prices[c.prices.length - 1] as PriceTier | undefined)
  return { kind: 'open', label: tier ? `Inscripciones abiertas · ${tier.name}` : 'Inscripciones abiertas', tier }
}

export function daysUntil(dateStr: string, now = today()) {
  return Math.max(0, Math.ceil((d(dateStr).getTime() - now.getTime()) / 86400000))
}
