import { createHash } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { dashDigest, verifyDashBridge } from "@/lib/dash-integration"
import { ADMIN_PERMISSIONS, hasPermission } from "@/lib/admin-permissions"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" }
  try {
    if (!verifyDashBridge(request.headers.get("authorization"))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401, headers })
    }
    const raw = await request.text()
    if (raw.length > 2048) return NextResponse.json({ error: "Solicitud demasiado grande" }, { status: 413, headers })
    const { code, verifier } = JSON.parse(raw)
    if (typeof code !== "string" || !/^[\w-]{43}$/.test(code) || typeof verifier !== "string" || !/^[\w-]{43}$/.test(verifier)) {
      return NextResponse.json({ error: "Datos no válidos" }, { status: 400, headers })
    }
    const challenge = createHash("sha256").update(verifier).digest("base64url")
    const subject = await prisma.$transaction(async tx => {
      const rows = await tx.$queryRaw<{ userId: string }[]>`
        DELETE FROM "DashAuthorizationCode" WHERE "digest"=${dashDigest(code)}
          AND "challenge"=${challenge} AND "expiresAt">NOW() RETURNING "userId"`
      if (!rows[0]) return null
      const users = await tx.$queryRaw<{ id: string; role: string; permissions: unknown }[]>`
        SELECT "id", "role"::text, "permissions" FROM "User" WHERE "id"=${rows[0].userId} AND "isActive"=true`
      return users[0] || null
    })
    if (!subject) return NextResponse.json({ error: "Código vencido o cuenta inactiva" }, { status: 401, headers })
    return NextResponse.json({ subject: subject.id, canManageDash: hasPermission(subject.role, subject.permissions, ADMIN_PERMISSIONS.DASH_MANAGE) }, { headers })
  } catch {
    return NextResponse.json({ error: "No se pudo confirmar la cuenta" }, { status: 503, headers })
  }
}
