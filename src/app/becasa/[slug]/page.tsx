import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import CampDetail from '@/views/CampDetail'
import { getApiCamps } from '@/app/actions'
import { campBySlug } from '@/lib/camps'

type Props = { params: Promise<{ slug: string }> }
const SITE = 'https://www.athleticsa.com'

// Cada campamento del backoffice tiene su página (/becasa/ciudad-id); se crea al visitarla y se renueva cada 5 minutos.
export const revalidate = 300
export function generateStaticParams() { return [] }

const load = cache(async (slug: string) => campBySlug(await getApiCamps(), slug))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const camp = await load((await params).slug)
  if (!camp) return {}
  return { title: `${camp.title} · ${camp.dates.label}`, description: `${camp.sport} en ${camp.city}: rutas, coaches de Estados Unidos y Scorecard ASA. Inscríbete.` }
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const camp = await load(slug)
  if (!camp) notFound()
  if (camp.slug !== slug) redirect(`/becasa/${camp.slug}`)
  const event = {
    '@context': 'https://schema.org', '@type': 'SportsEvent', name: camp.title, sport: camp.sport,
    startDate: camp.dates.start, endDate: camp.dates.end, eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: camp.venue.name, address: { '@type': 'PostalAddress', addressLocality: camp.city, addressCountry: 'CO' } },
    organizer: { '@type': 'Organization', name: 'Athletic Scholarship Agency', url: SITE },
    ...(camp.prices[0] && { offers: { '@type': 'Offer', price: String(camp.prices[0].amount), priceCurrency: 'COP', url: `${SITE}/becasa/${camp.slug}`, validFrom: camp.registration.opens } }),
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(event).replace(/</g, '\\u003c') }} />
      <CampDetail camp={camp} />
    </>
  )
}
