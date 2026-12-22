import { Link } from 'react-router-dom'

export function PendingPage({ title, scope }: { title: string; scope: string }) {
  return (
    <section aria-labelledby="pending-title">
      <p>Migration pending / {scope}</p>
      <h1 id="pending-title">{title}</h1>
      <p>This route is not implemented. Shared runtime may verify an explicitly enabled local session; this screen exposes no feature reads or mutations.</p>
      <Link to="/">Return to the foundation</Link>
    </section>
  )
}
