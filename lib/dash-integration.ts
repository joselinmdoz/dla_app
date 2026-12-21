import { createHash, timingSafeEqual } from "node:crypto"

export function dashConfig() {
  const origin = new URL(process.env.DASH_PUBLIC_URL || "")
  const production = process.env.NODE_ENV === "production"
  if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash ||
      (origin.protocol !== "https:" && !(origin.protocol === "http:" && !production &&
        ["localhost", "127.0.0.1"].includes(origin.hostname)))) {
    throw new Error("DASH_PUBLIC_URL debe ser el origen HTTPS del juego")
  }
  const secret = process.env.DASH_BRIDGE_SECRET || ""
  if (secret.length < 43) throw new Error("Falta DASH_BRIDGE_SECRET")
  return { origin: origin.origin, secret }
}

export const dashDigest = (value: string) => createHash("sha256").update(value).digest("hex")

export function verifyDashBridge(authorization: string | null) {
  const { secret } = dashConfig()
  return timingSafeEqual(Buffer.from(dashDigest(authorization || "")), Buffer.from(dashDigest(`Bearer ${secret}`)))
}

export async function dashAdminRequest(path: "status" | "settings" | "account", body: object) {
  const { origin, secret } = dashConfig()
  const response = await fetch(new URL(`/internal/${path}`, origin), {
    method: "POST", redirect: "error", cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  })
  const data = await response.json()
  return { data, status: response.status }
}
