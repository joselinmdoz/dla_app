import { LoginForm } from '@/components/login-form'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">
           DLA Viajes y envíos
          </h1>
          <p className="mt-2 text-muted-foreground">
            Inicia sesión o crea una cuenta
          </p>
        </div>

        <div className="bg-card border rounded-lg p-6 shadow-sm">
          <LoginForm />
        </div>
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a la web de DLA
          </Link>
        </div>
      </div>
    </div>
  )
}
