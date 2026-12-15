-- Conserva el enlace de rastreo existente como primera opción del nuevo modal.
INSERT INTO "LogisticsProvider" ("id", "name", "url", "isActive", "sortOrder", "createdAt", "updatedAt")
SELECT
  'legacy-tracking-provider',
  'Rastreo principal',
  ("value"::jsonb #>> '{business,trackingUrl}'),
  true,
  0,
  NOW(),
  NOW()
FROM "SiteSettings"
WHERE "key" = 'landingContent'
  AND COALESCE(("value"::jsonb #>> '{business,trackingUrl}'), '') ~ '^https?://'
ON CONFLICT ("id") DO NOTHING;
