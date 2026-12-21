import { randomBytes } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { getRequestUser } from "@/lib/admin-auth"
import { prisma } from "@/lib/prisma"
import { dashConfig, dashDigest } from "@/lib/dash-integration"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }
  try {
    const { origin } = dashConfig()
    const state = request.nextUrl.searchParams.get("state") || ""
    const challenge = request.nextUrl.searchParams.get("challenge") || ""
    if (!/^[\w-]{43}$/.test(state) || !/^[\w-]{43}$/.test(challenge)) {
      return NextResponse.json({ error: "Solicitud de acceso no válida" }, { status: 400, headers })
    }
    const user = await getRequestUser(request)
    if (!user) {
      const login = new URL("/login", request.url)
      login.searchParams.set("next", `/api/dash/authorize?${new URLSearchParams({ state, challenge })}`)
      return NextResponse.redirect(login, { headers })
    }
    const code = randomBytes(32).toString("base64url")
    const expires = new Date(Date.now() + 60000)
    await prisma.$transaction(async tx => {
      await tx.$executeRaw`DELETE FROM "DashAuthorizationCode" WHERE "expiresAt" < NOW()`
      await tx.$executeRaw`INSERT INTO "DashAuthorizationCode" ("digest","userId","challenge","expiresAt")
        VALUES (${dashDigest(code)},${user.id},${challenge},${expires})`
    })
    const callback = new URL("/auth/callback", origin)
    callback.searchParams.set("code", code)
    callback.searchParams.set("state", state)
    return NextResponse.redirect(callback, { headers })
  } catch {
    return NextResponse.json({ error: "No se pudo iniciar el acceso al juego. Revisa la configuración y las migraciones." }, { status: 503, headers })
  }
}
