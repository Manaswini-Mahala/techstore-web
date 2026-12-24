import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>We could not find the page you are looking for.</p>
      <Link to="/">Back to products</Link>
    </section>
  )
}
