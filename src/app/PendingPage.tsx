import { Link } from 'react-router-dom'

export function PendingPage({ title }: { title: string; scope: string }) {
  return (
    <section aria-labelledby="pending-title">
      <h1 id="pending-title">{title}</h1>
      <p>This page is currently unavailable. No account changes or purchases can be made here.</p>
      <Link to="/">Back to products</Link>
    </section>
  )
}
