
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-mist">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-3">
        <div>
          <Link
            href="/"
            className="font-display text-2xl font-bold text-brand"
          >
            wanderly.
          </Link>

          <p className="mt-4 max-w-xs text-sm leading-7 text-muted">
            Discover beautiful destinations, explore exciting journeys
            and make memories worth travelling for.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">Explore</h3>

          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>
              <Link href="/#packages" className="transition hover:text-brand">
                Tour packages
              </Link>
            </li>
            <li>
              <Link href="/#about" className="transition hover:text-brand">
                About us
              </Link>
            </li>
            <li>
              <Link href="/my-bookings" className="transition hover:text-brand">
                My bookings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">Your account</h3>

          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>
              <Link href="/login" className="transition hover:text-brand">
                Log in
              </Link>
            </li>
            <li>
              <Link href="/" className="transition hover:text-brand">
                Discover destinations
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line px-5 py-5 text-center text-xs text-muted">
© 2026 Wanderly. Built for exploring.
      </div>
    </footer>
  );
}

