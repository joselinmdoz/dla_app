"use client"

import { useEffect, useState, type ReactNode } from "react"
import { ExternalLink, PackageSearch } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

type LogisticsProvider = {
  id: string
  name: string
  url: string
}

export function TrackingProvidersDialog({
  id,
  className,
  children,
}: {
  id: string
  className: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [providers, setProviders] = useState<LogisticsProvider[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setIsLoading(true)
    fetch("/api/logistics-providers", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : [])
      .then((data: unknown) => {
        if (!cancelled) setProviders(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) setProviders([])
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => { cancelled = true }
  }, [open])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={className} aria-controls={id}>{children}</button>
      </DialogTrigger>
      <DialogContent id={id} className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Rastrear envío</DialogTitle>
          <DialogDescription>Selecciona el proveedor que transporta tu envío para consultar su estado.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-10"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>
        ) : providers.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {providers.map((provider) => (
              <a
                key={provider.id}
                href={provider.url}
                className="group flex min-h-28 flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <PackageSearch className="h-6 w-6 text-primary" aria-hidden="true" />
                <span className="flex items-center justify-between gap-3 font-semibold text-foreground">
                  {provider.name}
                  <ExternalLink className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border px-5 py-9 text-center text-sm text-muted-foreground">
            Aún no hay proveedores de rastreo disponibles.
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
