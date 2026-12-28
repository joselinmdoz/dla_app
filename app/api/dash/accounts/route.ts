import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyDashBridge } from "@/lib/dash-integration"
import { ADMIN_PERMISSIONS, hasPermission } from "@/lib/admin-permissions"

export const dynamic = "force-dynamic"

// Periodic reconciliation, never on the critical path of a game request.
export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" }
  try {
    if (!verifyDashBridge(request.headers.get("authorization"))) return NextResponse.json({ error: "No autorizado" }, { status: 401, headers })
    const raw = await request.text()
    if (raw.length > 16384) return NextResponse.json({ error: "Solicitud demasiado grande" }, { status: 413, headers })
    const { subjects } = JSON.parse(raw)
    if (!Array.isArray(subjects) || subjects.length > 100 || !subjects.every(x => typeof x === "string" && x.length > 0 && x.length <= 128)) {
      return NextResponse.json({ error: "Cuentas no válidas" }, { status: 400, headers })
    }
    const users = await prisma.$queryRaw<{ id: string; isActive: boolean; role: string; permissions: unknown }[]>`
      SELECT "id","isActive","role"::text,"permissions" FROM "User" WHERE "id"=ANY(${subjects}::text[])`
    const byId = new Map(users.map(u => [u.id, u]))
    return NextResponse.json({ accounts: subjects.map(subject => {
      const user = byId.get(subject)
      return { subject, active: !!user?.isActive, canManageDash: !!user?.isActive && hasPermission(user.role, user.permissions, ADMIN_PERMISSIONS.DASH_MANAGE) }
    }) }, { headers })
  } catch {
    return NextResponse.json({ error: "No se pudo consultar el estado de las cuentas" }, { status: 503, headers })
  }
}
