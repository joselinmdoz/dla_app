import { NextRequest, NextResponse } from "next/server"
import { requireAdminPermissions } from "@/lib/admin-auth"
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions"
import { dashAdminRequest, dashConfig } from "@/lib/dash-integration"

export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "no-store" }

export async function GET(request: NextRequest) {
  const access = await requireAdminPermissions(request, ADMIN_PERMISSIONS.DASH_MANAGE)
  if (!access.authorized) return access.response
  try {
    const { data, status } = await dashAdminRequest("status", {})
    return NextResponse.json({ ...data, gameUrl: new URL("/dash/", dashConfig().origin).href }, { status, headers })
  } catch {
    return NextResponse.json({ error: "No se pudo conectar con el juego. Revisa DASH_PUBLIC_URL, DASH_BRIDGE_SECRET y el servicio independiente." }, { status: 503, headers })
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminPermissions(request, ADMIN_PERMISSIONS.DASH_MANAGE)
  if (!access.authorized) return access.response
  // Next/proxies can normalize nextUrl to localhost; compare the browser origin
  // with the original Host, which the reverse proxy must preserve.
  let sameOrigin = false
  try {
    const origin = new URL(request.headers.get("origin") || "")
    sameOrigin = origin.host === request.headers.get("host") &&
      (origin.protocol === "https:" || (process.env.NODE_ENV !== "production" && origin.protocol === "http:"))
  } catch { /* Missing or malformed origin is rejected. */ }
  if (!sameOrigin) {
    return NextResponse.json({ error: "Origen no válido" }, { status: 403, headers })
  }
  try {
    const raw = await request.text()
    if (raw.length > 4096) return NextResponse.json({ error: "Solicitud demasiado grande" }, { status: 413, headers })
    const { action, ...body } = JSON.parse(raw)
    if (action !== "settings" && action !== "account") return NextResponse.json({ error: "Acción no válida" }, { status: 400, headers })
    const { data, status } = await dashAdminRequest(action, { ...body, actor: access.user.id })
    return NextResponse.json(data, { status, headers })
  } catch {
    return NextResponse.json({ error: "No se pudo guardar. Recarga para comprobar el estado antes de reintentar." }, { status: 503, headers })
  }
}
