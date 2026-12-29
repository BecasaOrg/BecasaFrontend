import type { Metadata } from 'next'
import Landing from '@/views/Landing'
import { getApiCamps } from '@/app/actions'
import { visibleCamps } from '@/lib/camps'
import type { Camp } from '@/data/becasa'

export const metadata: Metadata = { title: 'BECASA Camp · Campamento deportivo-académico · ASA', description: 'Entrena con coaches de universidades de Estados Unidos, entiende el sistema de becas y construye tu perfil de estudiante-atleta.' }
// Los campamentos vienen del backoffice: la página se renueva cada 5 minutos.
export const revalidate = 300

export default async function Page() {
  let camps: Camp[] | null = null
  try {
    camps = visibleCamps(await getApiCamps())
  } catch (e) {
    // En producción se conserva la última versión buena; durante la compilación se publica con un aviso.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw e
  }
  return <Landing camps={camps} />
}
