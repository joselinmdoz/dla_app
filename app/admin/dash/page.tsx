"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"

type Status = {
  gameUrl: string
  settings: { revision: number; ranking_enabled: boolean; maintenance: boolean; message: string }
  counts: { players: number; runs: number; active: number }
  players: { id: string; subject: string; alias: string; coins: string; blocked: boolean; dlaDisabled: boolean }[]
  audit: { at: number; actor: string; event: string }[]
}

export default function DashAdminPage() {
  const [data, setData] = useState<Status | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setError("")
    try {
      const response = await fetch("/api/admin/dash", { cache: "no-store" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setData(result)
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el juego") }
  }, [])
  useEffect(() => { void load() }, [load])

  async function save(body: object) {
    setBusy(true); setError(""); setNotice("")
    try {
      const response = await fetch("/api/admin/dash", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      await load(); setNotice("Cambios guardados en el servicio del juego.")
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar") }
    finally { setBusy(false) }
  }

  return <div className="space-y-6 p-6 max-w-6xl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">DLA Dash</h1><p className="text-muted-foreground">Juego independiente con progreso sincronizado.</p></div>
      <Button variant="outline" disabled={busy} onClick={() => void load()}>Actualizar</Button>
    </div>
    {error && <p role="alert" className="rounded-lg border border-destructive p-4 text-destructive">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!data && !error && <p role="status">Conectando con el juego…</p>}
    {data && <>
      <div className="flex flex-wrap gap-5">
        <a href={data.gameUrl} target="_blank" rel="noopener noreferrer" className="inline-block underline">Abrir el juego ↗</a>
        <a href={new URL("/panel/", data.gameUrl).href} target="_blank" rel="noopener noreferrer" className="inline-block underline">Abrir panel independiente de Dash ↗</a>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Jugadores', data.counts.players], ['Partidas verificadas', data.counts.runs], ['Partidas abiertas', data.counts.active]].map(([label, value]) =>
          <div key={label} className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-semibold">{value}</p></div>)}
      </div>
      <form className="space-y-4 rounded-xl border p-5" onSubmit={e => {
        e.preventDefault(); void save({action:'settings', revision:data.settings.revision,
          rankingEnabled:data.settings.ranking_enabled, maintenance:data.settings.maintenance, message:data.settings.message})
      }}>
        <h2 className="font-semibold">Configuración</h2>
        <label className="flex items-center justify-between gap-4">Mostrar clasificación de jugadores
          <Switch checked={data.settings.ranking_enabled} disabled={busy} onCheckedChange={v => setData({...data,settings:{...data.settings,ranking_enabled:v}})} />
        </label>
        <label className="flex items-center justify-between gap-4">Pausar nuevas partidas sincronizadas
          <Switch checked={data.settings.maintenance} disabled={busy} onCheckedChange={v => setData({...data,settings:{...data.settings,maintenance:v}})} />
        </label>
        <p className="text-sm text-muted-foreground">Las partidas abiertas pueden finalizar. El modo invitado local continúa disponible.</p>
        <label className="block space-y-2"><span>Mensaje de mantenimiento</span>
          <Input maxLength={300} value={data.settings.message} disabled={busy} onChange={e => setData({...data,settings:{...data.settings,message:e.target.value}})} />
        </label>
        <Button disabled={busy}>{busy ? "Guardando…" : "Guardar configuración"}</Button>
      </form>
      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold">Jugadores recientes</h2>
        <p className="text-sm text-muted-foreground">Suspender revoca las sesiones del juego. No modifica la cuenta de la web principal.</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Apodo / cuenta</th><th className="p-2">Monedas</th><th className="p-2">Acceso</th></tr></thead>
          <tbody>{data.players.map(p => <tr key={p.id} className="border-t">
            <td className="p-2">{p.alias || "Sin apodo"}<span className="block text-xs text-muted-foreground">{p.subject}</span></td>
            <td className="p-2">{p.coins}</td><td className="p-2">{p.dlaDisabled && <span className="block">Cuenta inactiva en DLA</span>}<Button variant="outline" disabled={busy || p.dlaDisabled} onClick={() => {
              if (window.confirm(p.blocked ? "¿Restablecer el acceso al juego?" : "¿Suspender el acceso y cerrar las sesiones del juego?")) void save({action:'account',subject:p.subject,blocked:!p.blocked})
            }}>{p.blocked ? "Restablecer" : "Suspender"}</Button></td>
          </tr>)}</tbody></table></div>
        {!data.players.length && <p>Aún no hay jugadores vinculados.</p>}
      </section>
      <section className="rounded-xl border p-5 space-y-2"><h2 className="font-semibold">Actividad reciente</h2>
        {data.audit.map((a,i) => <p key={i} className="text-sm">{new Date(a.at).toLocaleString()} · {a.event}</p>)}
      </section>
      <p className="text-sm text-muted-foreground">Las monedas, cajas y trajes son recompensas virtuales. Esta integración no emite descuentos comerciales.</p>
    </>}
  </div>
}
