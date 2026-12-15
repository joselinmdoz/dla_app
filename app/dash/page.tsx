import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "DLA Dash",
  description: "Corre y pedalea por toda Cuba en DLA Dash.",
}

export default function DashPage() {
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
