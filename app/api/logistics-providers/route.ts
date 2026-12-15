import { NextRequest, NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import prisma from "@/lib/prisma"
import { requireAdminPermissions } from "@/lib/admin-auth"
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions"

export const dynamic = "force-dynamic"
export const revalidate = 0

type ProviderRow = {
  id: string
  name: string
  url: string
  isActive: boolean
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS "LogisticsProvider" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`

const CREATE_INDEX_SQL = `
  CREATE INDEX IF NOT EXISTS "LogisticsProvider_isActive_sortOrder_idx"
  ON "LogisticsProvider"("isActive", "sortOrder")
`

async function ensureProvidersTable() {
  await prisma.$executeRawUnsafe(CREATE_TABLE_SQL)
  await prisma.$executeRawUnsafe(CREATE_INDEX_SQL)
}

function validHttpUrl(value: unknown) {
  if (typeof value !== "string") return null
  try {
    const url = new URL(value.trim())
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null
  } catch {
    return null
  }
}

function providerInput(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const body = value as Record<string, unknown>
  const name = typeof body.name === "string" ? body.name.trim() : ""
  const url = validHttpUrl(body.url)
  if (!name || !url) return null
  return {
    name,
    url,
    isActive: body.isActive !== false,
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.max(0, Math.floor(Number(body.sortOrder))) : 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureProvidersTable()
    const isAdminRequest = request.nextUrl.searchParams.get("all") === "true"
    if (isAdminRequest) {
      const auth = await requireAdminPermissions(request, ADMIN_PERMISSIONS.LOGISTICS_PROVIDERS_MANAGE)
      if (!auth.authorized) return auth.response
    }
    const providers: ProviderRow[] = isAdminRequest
      ? await prisma.$queryRaw<ProviderRow[]>`
          SELECT "id", "name", "url", "isActive", "sortOrder", "createdAt", "updatedAt"
          FROM "LogisticsProvider" ORDER BY "sortOrder" ASC, "name" ASC
        `
      : await prisma.$queryRaw<ProviderRow[]>`
          SELECT "id", "name", "url", "isActive", "sortOrder", "createdAt", "updatedAt"
          FROM "LogisticsProvider" WHERE "isActive" = true ORDER BY "sortOrder" ASC, "name" ASC
        `
    return NextResponse.json(providers, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (error) {
    console.error("Error fetching logistics providers:", error)
    return NextResponse.json({ error: "No se pudieron obtener los proveedores" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminPermissions(request, ADMIN_PERMISSIONS.LOGISTICS_PROVIDERS_MANAGE)
    if (!auth.authorized) return auth.response
    const input = providerInput(await request.json())
    if (!input) return NextResponse.json({ error: "El nombre y un enlace http(s) válido son requeridos" }, { status: 400 })
    await ensureProvidersTable()
    const id = randomUUID()
    await prisma.$executeRaw`
      INSERT INTO "LogisticsProvider" ("id", "name", "url", "isActive", "sortOrder", "createdAt", "updatedAt")
      VALUES (${id}, ${input.name}, ${input.url}, ${input.isActive}, ${input.sortOrder}, NOW(), NOW())
    `
    const [provider] = await prisma.$queryRaw<ProviderRow[]>`
      SELECT "id", "name", "url", "isActive", "sortOrder", "createdAt", "updatedAt"
      FROM "LogisticsProvider" WHERE "id" = ${id}
    `
    return NextResponse.json(provider, { status: 201 })
  } catch (error) {
    console.error("Error creating logistics provider:", error)
    return NextResponse.json({ error: "No se pudo crear el proveedor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAdminPermissions(request, ADMIN_PERMISSIONS.LOGISTICS_PROVIDERS_MANAGE)
    if (!auth.authorized) return auth.response
    const body = await request.json() as Record<string, unknown>
    const id = typeof body.id === "string" ? body.id : ""
    const input = providerInput(body)
    if (!id || !input) return NextResponse.json({ error: "Datos del proveedor inválidos" }, { status: 400 })
    await ensureProvidersTable()
    await prisma.$executeRaw`
      UPDATE "LogisticsProvider"
      SET "name" = ${input.name}, "url" = ${input.url}, "isActive" = ${input.isActive}, "sortOrder" = ${input.sortOrder}, "updatedAt" = NOW()
      WHERE "id" = ${id}
    `
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating logistics provider:", error)
    return NextResponse.json({ error: "No se pudo actualizar el proveedor" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminPermissions(request, ADMIN_PERMISSIONS.LOGISTICS_PROVIDERS_MANAGE)
    if (!auth.authorized) return auth.response
    const id = request.nextUrl.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "Se requiere el proveedor" }, { status: 400 })
    await ensureProvidersTable()
    await prisma.$executeRaw`DELETE FROM "LogisticsProvider" WHERE "id" = ${id}`
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting logistics provider:", error)
    return NextResponse.json({ error: "No se pudo eliminar el proveedor" }, { status: 500 })
  }
}
