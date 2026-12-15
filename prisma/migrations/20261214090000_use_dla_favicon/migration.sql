-- Reemplaza los iconos iniciales de v0 por el favicon oficial de DLA.
UPDATE "SiteSettings"
SET
  "value" = jsonb_set(
    jsonb_set(
      jsonb_set("value"::jsonb, '{seo,faviconUrl}', '"/dla-favicon.svg"'::jsonb, true),
      '{seo,shortcutIconUrl}', '"/dla-favicon.svg"'::jsonb, true),
    '{seo,appleIconUrl}', '"/dla-favicon.svg"'::jsonb, true)::text,
  "updatedAt" = NOW()
WHERE "key" = 'landingContent';
