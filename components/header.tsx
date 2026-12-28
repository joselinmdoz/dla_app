"use client"

import type { CSSProperties } from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Menu, Xmark, MapPin, FastArrowRight, User, Facebook, Instagram, Tiktok, Gamepad } from "iconoir-react"
import { useLandingContent } from "@/hooks/use-landing-content"
import { getSafePixelValue } from "@/lib/landing-media"
import { TrackingProvidersDialog } from "@/components/tracking-providers-dialog"

function isExternalUrl(url: string) {
  return /^https?:\/\//i.test(url)
}

function normalizeHref(url: string) {
  const trimmed = url.trim()
  return trimmed.length > 0 ? trimmed : "#"
}

type HeaderUser = { name: string | null; email: string; adminEntryPath: string | null }

export function Header({ initialUser }: { initialUser: HeaderUser | null }) {
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState(initialUser)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState("")
  const { content, isSectionEnabled } = useLandingContent()
  const { business, header } = content
  const headerEnabled = isSectionEnabled("headerSectionEnabled")
  const logoStyles = {
    "--logo-height-mobile": getSafePixelValue(business.headerLogoHeightMobile, 40, 24, 120),
    "--logo-height-desktop": getSafePixelValue(business.headerLogoHeightDesktop, 48, 24, 160),
  } as CSSProperties
  const visibleNavButtons = [...header.navButtons]
    .filter((button) => button.isVisible && button.text.trim().length > 0)
    .sort((a, b) => a.position - b.position)

  // Recheck sessions changed in another tab or while this page was restored.
  useEffect(() => {
    let cancelled = false
    async function refreshUser() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" })
        if (response.status === 401) {
          if (!cancelled) setUser(null)
          return
        }
        if (!response.ok) return
        const { user: current } = await response.json()
        if (!cancelled) setUser({
          name: current.name,
          email: current.email,
          adminEntryPath: current.canAccessAdmin ? current.adminEntryPath : null,
        })
      } catch {
        // Keep the last known state if the connection is temporarily unavailable.
      }
    }
    function onVisibilityChange() {
      if (document.visibilityState === "visible") void refreshUser()
    }
    window.addEventListener("pageshow", refreshUser)
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      cancelled = true
      window.removeEventListener("pageshow", refreshUser)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [])

  async function logout() {
    setIsLoggingOut(true)
    setLogoutError("")
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" })
      if (!response.ok) throw new Error("No se pudo cerrar la sesión. Inténtalo de nuevo.")
      window.location.assign("/")
    } catch {
      setLogoutError("No se pudo cerrar la sesión. Inténtalo de nuevo.")
      setIsLoggingOut(false)
    }
  }

  const accountLinks = user ? (
    <>
      <Link href="/account" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={() => setIsOpen(false)}>Mi cuenta</Link>
      {user.adminEntryPath && <Link href={user.adminEntryPath} className="block rounded-md px-3 py-2 hover:bg-accent" onClick={() => setIsOpen(false)}>Administración</Link>}
      <button type="button" className="w-full rounded-md px-3 py-2 text-left hover:bg-accent disabled:opacity-50" onClick={logout} disabled={isLoggingOut}>
        {isLoggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
      {logoutError && <p role="alert" className="px-3 py-2 text-sm text-destructive">{logoutError}</p>}
    </>
  ) : null

  if (!headerEnabled) {
    return null
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-[80px]">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/api/site-settings/assets/logo"
              alt={business.logoAlt}
              className="h-[var(--logo-height-mobile)] md:h-[var(--logo-height-desktop)] w-auto max-w-[220px] md:max-w-[320px] object-contain"
              style={logoStyles}
            />
            <div className="hidden sm:block">
              <h1 className="text-primary font-bold text-2xl md:text-[2.15rem] tracking-wide uppercase leading-none">
                {business.brandName}
              </h1>
              <p className="text-muted-foreground text-xs tracking-[0.18em] mt-1">{business.brandTagline}</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex flex-1 min-w-0 items-center justify-end gap-3 lg:gap-4 pl-6">
            <Link
              href="/dash"
              className="group shrink-0 whitespace-nowrap flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-bold text-[1rem] tracking-wide rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Gamepad className="h-5 w-5" />
              Jugar DLA Dash
            </Link>
            <TrackingProvidersDialog
              id="tracking-providers-header-desktop"
              className="group shrink-0 whitespace-nowrap flex items-center gap-2 px-4 lg:px-6 py-2.5 border-2 border-primary text-primary font-bold text-[1rem] tracking-wide rounded-lg hover:bg-primary hover:text-primary-foreground transition-all"
            >
              {header.trackingButtonText}
              <FastArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </TrackingProvidersDialog>
            <div className="flex min-w-0 max-w-full items-center gap-4 lg:gap-5 overflow-x-auto px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {visibleNavButtons.map((button) => {
                const href = normalizeHref(button.url)
                const className =
                  "shrink-0 whitespace-nowrap text-foreground hover:text-primary transition-colors font-medium tracking-wide text-[1.06rem]"

                if (isExternalUrl(href)) {
                  return (
                    <a key={button.id} href={href} target="_blank" rel="noopener noreferrer" className={className}>
                      {button.text}
                    </a>
                  )
                }

                return (
                  <Link key={button.id} href={href} className={className}>
                    {button.text}
                  </Link>
                )
              })}
            </div>
            <div className="shrink-0 whitespace-nowrap flex items-center gap-1.5 text-accent">
              <MapPin className="w-[18px] h-[18px]" />
              <span className="text-[1rem] font-medium">{business.cityLabel}</span>
            </div>
            {user ? (
              <details className="relative shrink-0">
                <summary className="flex max-w-48 cursor-pointer list-none items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:bg-primary/90 [&::-webkit-details-marker]:hidden">
                  <User className="h-4 w-4 shrink-0" />
                  <span className="truncate">{user.name?.trim() || user.email}</span>
                </summary>
                <div className="absolute right-0 top-full z-50 mt-2 min-w-52 rounded-lg border border-border bg-card p-1 text-sm text-foreground shadow-lg">{accountLinks}</div>
              </details>
            ) : (
              <Link href={header.loginUrl} className="shrink-0 whitespace-nowrap flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium text-[1rem]">
                <User className="w-4 h-4" />{header.loginButtonText}
              </Link>
            )}
          </nav>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/dash"
              className="md:hidden flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground font-bold rounded-lg text-sm"
              aria-label="Jugar DLA Dash"
            >
              <Gamepad className="h-4 w-4" />
              <span className="hidden sm:inline">Jugar</span>
            </Link>
            <TrackingProvidersDialog
              id="tracking-providers-header-mobile"
              className="md:hidden group flex items-center gap-2 px-4 py-2 border-2 border-primary text-primary font-bold tracking-wider rounded-lg hover:bg-primary hover:text-primary-foreground transition-all text-sm"
            >
              {header.trackingButtonText}
              <FastArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </TrackingProvidersDialog>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden p-2 text-foreground hover:text-primary transition-colors"
              aria-label="Toggle menu"
            >
              {isOpen ? <Xmark className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {isOpen && (
          <nav className="md:hidden py-4 border-t border-border">
            <div className="flex flex-col gap-4">
              {visibleNavButtons.map((button) => {
                const href = normalizeHref(button.url)
                const className = "text-foreground hover:text-primary transition-colors font-medium tracking-wide py-2"

                if (isExternalUrl(href)) {
                  return (
                    <a
                      key={button.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                      onClick={() => setIsOpen(false)}
                    >
                      {button.text}
                    </a>
                  )
                }

                return (
                  <Link key={button.id} href={href} className={className} onClick={() => setIsOpen(false)}>
                    {button.text}
                  </Link>
                )
              })}
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="flex items-center gap-2 text-accent">
                  <MapPin className="w-5 h-5" />
                  <span className="text-sm font-medium">{business.cityLabel}</span>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={business.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-foreground hover:text-primary transition-colors"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-5 h-5" />
                  </a>
                  <a
                    href={business.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-foreground hover:text-primary transition-colors"
                    aria-label="Instagram"
                  >
                    <Instagram className="w-5 h-5" />
                  </a>
                  <a
                    href={business.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-foreground hover:text-primary transition-colors"
                    aria-label="TikTok"
                  >
                    <Tiktok className="w-5 h-5" />
                  </a>
                </div>
              </div>
              <div className="border-t border-border pt-3">
                {user ? (
                  <div className="space-y-1 text-sm">
                    <p className="flex items-center gap-2 px-3 py-2 font-semibold"><User className="h-4 w-4 shrink-0" /><span className="truncate">{user.name?.trim() || user.email}</span></p>
                    {accountLinks}
                  </div>
                ) : (
                  <Link href={header.loginUrl} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90" onClick={() => setIsOpen(false)}>
                    <User className="w-4 h-4" />{header.loginButtonText}
                  </Link>
                )}
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
