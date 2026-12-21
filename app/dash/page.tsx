import type { Metadata } from "next"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "DLA Dash",
  description: "Corre y pedalea por toda Cuba en DLA Dash.",
}

export default function DashPage() {
  if (process.env.DASH_PUBLIC_URL) {
    const url = new URL(process.env.DASH_PUBLIC_URL)
    if (url.protocol === "https:" || (process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
      redirect(new URL("/dash/", url.origin).href)
    }
    throw new Error("DASH_PUBLIC_URL no válido")
  }
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#081629]">
      <iframe
        src="/dash/index.html"
        title="DLA Dash"
        className="h-full w-full border-0"
        allow="autoplay; fullscreen"
      />
    </main>
  )
}
