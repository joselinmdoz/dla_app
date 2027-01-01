import { randomBytes } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getUserAccessRow, hashPassword, verifyPassword } from "@/lib/auth"
import { dashConfig, dashDigest, verifyDashBridge } from "@/lib/dash-integration"

export const dynamic = "force-dynamic"

const attempts = new Map<string, { count: number; expiresAt: number }>()
const tokenShape = /^[\w-]{43}$/

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    Vary: "Origin",
  }
}

function allowedOrigin(request: NextRequest) {
  const { origin } = dashConfig()
  return request.headers.get("origin") === origin ? origin : null
}

function limited(email: string) {
  const now = Date.now()
  if (attempts.size > 5000) {
    for (const [key, entry] of attempts) if (entry.expiresAt <= now) attempts.delete(key)
  }
  const key = dashDigest(email.toLowerCase())
  const old = attempts.get(key)
  if (!old || old.expiresAt <= now) {
    attempts.set(key, { count: 1, expiresAt: now + 60_000 })
    return false
  }
  old.count += 1
  return old.count > 10
}

export async function OPTIONS(request: NextRequest) {
  try {
    const origin = allowedOrigin(request)
    if (!origin || request.headers.get("access-control-request-method") !== "POST") {
      return new NextResponse(null, { status: 403, headers: { "Cache-Control": "no-store" } })
    }
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) })
  } catch {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
  }
}

export async function POST(request: NextRequest) {
  let responseHeaders: Record<string, string> = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }
  try {
    const bridged = verifyDashBridge(request.headers.get("authorization"))
    const origin = bridged ? null : allowedOrigin(request)
    if (!bridged && !origin) return NextResponse.json({ error: "Origen no autorizado" }, { status: 403, headers: responseHeaders })
    if (origin) responseHeaders = corsHeaders(origin)
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Se requiere JSON" }, { status: 415, headers: responseHeaders })
    }
    const raw = await request.text()
    if (raw.length > 4096) return NextResponse.json({ error: "Solicitud demasiado grande" }, { status: 413, headers: responseHeaders })

    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return NextResponse.json({ error: "Solicitud no válida" }, { status: 400, headers: responseHeaders })
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Solicitud no válida" }, { status: 400, headers: responseHeaders })
    }

    const input = body as Record<string, unknown>
    const mode = input.mode
    const keys = mode === "register"
      ? ["mode", "email", "password", "name", "state", "challenge"]
      : ["mode", "email", "password", "state", "challenge"]
    if ((mode !== "login" && mode !== "register") ||
        Object.keys(input).length !== keys.length || !keys.every(key => Object.hasOwn(input, key))) {
      return NextResponse.json({ error: "Solicitud no válida" }, { status: 400, headers: responseHeaders })
    }

    const email = typeof input.email === "string" ? input.email.trim() : ""
    const password = input.password
    const state = input.state
    const challenge = input.challenge
    const name = input.name
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || !password || password.length > 1024 ||
        typeof state !== "string" || !tokenShape.test(state) ||
        typeof challenge !== "string" || !tokenShape.test(challenge)) {
      return NextResponse.json({ error: "Revisa los datos del formulario" }, { status: 400, headers: responseHeaders })
    }
    if (mode === "register" && name !== undefined &&
        (typeof name !== "string" || name.trim().length > 120)) {
      return NextResponse.json({ error: "El nombre no es válido" }, { status: 400, headers: responseHeaders })
    }
    if (limited(email)) return NextResponse.json({ error: "Demasiados intentos. Espera un minuto." }, { status: 429, headers: responseHeaders })

    let userId: string
    if (mode === "login") {
      const user = await prisma.user.findUnique({ where: { email } })
      if (!user || !(await verifyPassword(password, user.password))) {
        return NextResponse.json({ error: "Email o contraseña incorrectos" }, { status: 401, headers: responseHeaders })
      }
      const access = await getUserAccessRow(user.id)
      if (!(access?.isActive ?? true)) {
        return NextResponse.json({ error: "La cuenta DLA está inactiva" }, { status: 403, headers: responseHeaders })
      }
      userId = user.id
    } else {
      try {
        const user = await prisma.user.create({
          data: {
            email,
            password: await hashPassword(password),
            name: typeof name === "string" && name.trim() ? name.trim() : null,
            role: "USER",
          },
          select: { id: true },
        })
        userId = user.id
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
          return NextResponse.json({ error: "El email ya está registrado en DLA" }, { status: 409, headers: responseHeaders })
        }
        throw error
      }
    }

    const code = randomBytes(32).toString("base64url")
    const expiresAt = new Date(Date.now() + 60_000)
    await prisma.$executeRaw`DELETE FROM "DashAuthorizationCode" WHERE "expiresAt" < NOW()`
    await prisma.$executeRaw`INSERT INTO "DashAuthorizationCode" ("digest","userId","challenge","expiresAt")
      VALUES (${dashDigest(code)},${userId},${challenge},${expiresAt})`
    return NextResponse.json({ code, state }, { headers: responseHeaders })
  } catch {
    return NextResponse.json({ error: "DLA no pudo validar la cuenta. Inténtalo de nuevo." }, { status: 503, headers: responseHeaders })
  }
}
