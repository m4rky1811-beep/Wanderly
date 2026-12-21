
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { logoutUser } from "@/services/api";

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    setIsLoggedIn(Boolean(token));
    setIsAdmin(Boolean(token) && role?.toLowerCase() === "admin");
  }, [pathname]);

  async function handleLogout() {
    const refreshToken = sessionStorage.getItem("refreshToken");

    try {
      if (refreshToken) await logoutUser(refreshToken);
    } catch (error) {
      console.error("Could not revoke the refresh token during logout.", error);
    } finally {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("refreshToken");
      sessionStorage.removeItem("name");
      sessionStorage.removeItem("role");

      setIsLoggedIn(false);
      setIsAdmin(false);
      setMenuOpen(false);

      router.push("/");
    }
  }

  const links = [
    { href: "/", label: "Home" },
    { href: "/#packages", label: "Explore" },
    { href: "/#about", label: "About" },
    ...(isLoggedIn
      ? [{ href: "/my-bookings", label: "My Bookings" }]
      : []),
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin Dashboard" }]
      : []),
  ];

  function linkClass(href: string) {
    const active = pathname === href;

    return `text-sm font-medium transition-colors ${
      active ? "text-brand" : "text-muted hover:text-ink"
    }`;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur-md">
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="font-display text-2xl font-bold tracking-tight text-brand"
        >
          wanderly<span className="text-ink">.</span>
        </Link>

        <div className="hidden items-center gap-9 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(link.href)}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isLoggedIn ? (
            <button
              onClick={handleLogout}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"
            >
              Log out
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              Log in
            </Link>
          )}
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg p-2 text-ink hover:bg-mist md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-line bg-white px-5 py-4 md:hidden">
          <div className="mx-auto max-w-7xl space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-3 text-sm font-medium text-ink transition hover:bg-mist"
              >
                {link.label}
              </Link>
            ))}

            {isLoggedIn ? (
              <button
                onClick={handleLogout}
                className="block w-full rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                Log out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-3 text-sm font-semibold text-brand hover:bg-mist"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-20 bg-white" />}>
      <NavbarContent />
    </Suspense>
  );
}
