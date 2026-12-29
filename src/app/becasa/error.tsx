'use client'

import { Button } from '@/components/ui/ui'

/** Si el backend no responde: aviso con opción de reintentar. */
export default function CampError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', background: 'var(--blue)', color: 'var(--white)', padding: 'calc(var(--header-h) + 40px) var(--gutter) 60px', textAlign: 'center' }}>
      <div style={{ display: 'grid', gap: 18, justifyItems: 'center' }}>
        <h1 className="display" style={{ fontSize: 'var(--fs-h1)', color: 'var(--lime)' }}>No pudimos cargar los campamentos</h1>
        <p style={{ maxWidth: 480 }}>Intenta de nuevo en unos segundos.</p>
        <Button onClick={() => reset()}>Reintentar</Button>
      </div>
    </section>
  )
}
