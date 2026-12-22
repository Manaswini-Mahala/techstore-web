import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>This address is not part of the TechStore route map.</p>
      <Link to="/">Return to the foundation</Link>
    </section>
  )
}
