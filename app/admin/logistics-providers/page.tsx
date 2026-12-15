"use client"

import { useCallback, useEffect, useState } from "react"
import { Edit, ExternalLink, Plus, Route, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"

type LogisticsProvider = {
  id: string
  name: string
  url: string
  isActive: boolean
  sortOrder: number
}

const emptyForm = { name: "", url: "", isActive: true, sortOrder: 0 }

export default function LogisticsProvidersPage() {
  const { toast } = useToast()
  const [providers, setProviders] = useState<LogisticsProvider[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editing, setEditing] = useState<LogisticsProvider | null>(null)
  const [form, setForm] = useState(emptyForm)

  const loadProviders = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/logistics-providers?all=true", { cache: "no-store" })
      if (!response.ok) throw new Error("No se pudieron cargar los proveedores")
      setProviders(await response.json())
    } catch (error) {
      toast({ title: "Error", description: error instanceof Error ? error.message : "No se pudieron cargar los proveedores", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => { loadProviders() }, [loadProviders])

  function openCreate() {
    setEditing(null)
    setForm({ ...emptyForm, sortOrder: providers.length })
    setIsDialogOpen(true)
  }

  function openEdit(provider: LogisticsProvider) {
    setEditing(provider)
    setForm({ name: provider.name, url: provider.url, isActive: provider.isActive, sortOrder: provider.sortOrder })
    setIsDialogOpen(true)
  }

  async function saveProvider() {
    try {
      setIsSaving(true)
      const response = await fetch("/api/logistics-providers", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...form, id: editing.id } : form),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "No se pudo guardar el proveedor")
      setIsDialogOpen(false)
      toast({ title: "Proveedor guardado", description: "El enlace de rastreo está disponible para el landing." })
      await loadProviders()
    } catch (error) {
      toast({ title: "Error", description: error instanceof Error ? error.message : "No se pudo guardar", variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  async function removeProvider(provider: LogisticsProvider) {
    if (!confirm(`¿Eliminar a ${provider.name}?`)) return
    const response = await fetch(`/api/logistics-providers?id=${encodeURIComponent(provider.id)}`, { method: "DELETE" })
    if (!response.ok) {
      toast({ title: "Error", description: "No se pudo eliminar el proveedor", variant: "destructive" })
      return
    }
    toast({ title: "Proveedor eliminado" })
    await loadProviders()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Proveedores logísticos</h1>
          <p className="text-muted-foreground">Gestiona las opciones que se muestran al rastrear un envío.</p>
        </div>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Nuevo proveedor</Button>
      </div>

      {isLoading ? <div className="flex h-48 items-center justify-center"><div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div> : providers.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-3 py-12 text-center"><Route className="h-10 w-10 text-muted-foreground" /><p className="text-muted-foreground">Aún no has agregado proveedores.</p><Button onClick={openCreate}>Crear el primero</Button></CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {providers.map((provider) => (
            <Card key={provider.id} className={!provider.isActive ? "opacity-60" : undefined}>
              <CardHeader className="pb-3"><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-lg">{provider.name}</CardTitle><CardDescription className="mt-1 break-all">{provider.url}</CardDescription></div><span className={`rounded-full px-2 py-1 text-xs font-medium ${provider.isActive ? "bg-emerald-500/15 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{provider.isActive ? "Activo" : "Inactivo"}</span></div></CardHeader>
              <CardContent className="flex items-center justify-between gap-2"><span className="text-sm text-muted-foreground">Orden: {provider.sortOrder}</span><div className="flex gap-2"><a href={provider.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${provider.name}`}><Button size="icon" variant="outline"><ExternalLink className="h-4 w-4" /></Button></a><Button size="icon" variant="outline" onClick={() => openEdit(provider)} aria-label={`Editar ${provider.name}`}><Edit className="h-4 w-4" /></Button><Button size="icon" variant="destructive" onClick={() => removeProvider(provider)} aria-label={`Eliminar ${provider.name}`}><Trash2 className="h-4 w-4" /></Button></div></CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar proveedor" : "Nuevo proveedor"}</DialogTitle><DialogDescription>Solo se aceptan enlaces que comiencen con http:// o https://.</DialogDescription></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label htmlFor="provider-name">Nombre</Label><Input id="provider-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Solved" /></div>
            <div className="space-y-2"><Label htmlFor="provider-url">Enlace de rastreo</Label><Input id="provider-url" type="url" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} placeholder="https://proveedor.com/rastrear" /></div>
            <div className="space-y-2"><Label htmlFor="provider-order">Orden</Label><Input id="provider-order" type="number" min="0" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) || 0 })} /></div>
            <div className="flex items-center justify-between rounded-lg border p-3"><div><Label htmlFor="provider-active">Proveedor activo</Label><p className="text-sm text-muted-foreground">Se mostrará en el modal de rastreo.</p></div><Switch id="provider-active" checked={form.isActive} onCheckedChange={(isActive) => setForm({ ...form, isActive })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button><Button onClick={saveProvider} disabled={isSaving}>{isSaving ? "Guardando..." : "Guardar"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
