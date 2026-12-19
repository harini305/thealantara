import Link from 'next/link';

export const metadata = { title: 'Page not found: The Alantara Sanur' };

export default function NotFound() {
  return (
    <main className="nf">
      <img src="/img/logo-400.webp" alt="The Alantara Sanur" width="200" height="175" />
      <h1>This path leads nowhere</h1>
      <p>The page you were looking for isn’t here. The garden, the rooms and the pool are all on our home page.</p>
      <Link className="btn btn-gold" href="/" prefetch={false}>Back to the resort</Link>
    </main>
  );
}
