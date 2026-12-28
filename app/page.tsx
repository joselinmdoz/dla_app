import { Header } from "@/components/header"
import { Hero } from "@/components/hero"
import { FeatureCards } from "@/components/feature-cards"
import { AboutSection } from "@/components/about-section"
import { MenuSection } from "@/components/menu-section"
import { OfficeGallery } from "@/components/office-gallery"
import { LocationSection } from "@/components/location-section"
import { ContactSection } from "@/components/contact-section"
import { Footer } from "@/components/footer"
import { StickyCTA } from "@/components/sticky-cta"
import { ServiceLinksFloating } from "@/components/service-links-floating"
import { LandingContentProvider } from "@/hooks/use-landing-content"
import { getLandingContentServer, getSiteSettings, getStructuredDataFromContent } from "@/lib/site-settings"
import { getCurrentUser } from "@/lib/auth"
import { canAccessAdminPanel, getFirstAccessibleAdminPath } from "@/lib/admin-permissions"

// El contenido del landing se administra desde la base de datos. No debe
// quedar prerenderizado con los valores que existían al construir la imagen.
export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  const [content, settings, user] = await Promise.all([
    getLandingContentServer(),
    getSiteSettings(),
    getCurrentUser(),
  ])
  const headerUser = user ? {
    name: user.name,
    email: user.email,
    adminEntryPath: canAccessAdminPanel(user.role, user.permissions)
      ? getFirstAccessibleAdminPath(user.role, user.permissions)
      : null,
  } : null
  const structuredData = getStructuredDataFromContent(content.seo.structuredDataJson)

  return (
    <>
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      ) : null}
      <LandingContentProvider initialContent={content} initialSettings={settings}>
        <main className="min-h-screen bg-background">
          <Header initialUser={headerUser} />
          <Hero />
          <FeatureCards />
          <MenuSection />
          <OfficeGallery />
          <LocationSection />
          <AboutSection />
          <ContactSection />
          <Footer />
          <StickyCTA />
          <ServiceLinksFloating />
        </main>
      </LandingContentProvider>
    </>
  )
}
