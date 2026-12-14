import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="text-6xl font-semibold text-brand">404</p>
      <h1 className="mt-3 text-2xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-1 text-sm text-muted">The link may be old or the product may no longer be available.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="btn-primary">Go home</Link>
        <Link href="/shop" className="btn-outline">Browse shop</Link>
      </div>
    </div>
  );
}
