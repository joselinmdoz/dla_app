import { NextRequest, NextResponse } from "next/server"
import { requireAdminPermissions } from "@/lib/admin-auth"
import { ADMIN_PERMISSIONS } from "@/lib/admin-permissions"
import { dashConfig } from "@/lib/dash-integration"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const access = await requireAdminPermissions(request, ADMIN_PERMISSIONS.DASH_MANAGE)
  if (!access.authorized) {
    return new NextResponse(null, {
      status: 303,
      headers: { Location: access.response.status === 401 ? "/login" : "/admin", "Cache-Control": "no-store" },
    })
  }

  try {
    return NextResponse.redirect(new URL("/panel/", dashConfig().origin), {
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    // The existing Dash page explains the missing configuration to the administrator.
    return new NextResponse(null, { status: 303, headers: { Location: "/admin/dash", "Cache-Control": "no-store" } })
  }
}
