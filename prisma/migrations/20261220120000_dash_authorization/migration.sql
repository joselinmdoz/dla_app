CREATE TABLE "DashAuthorizationCode" (
  "digest" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "challenge" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "DashAuthorizationCode_expiresAt_idx" ON "DashAuthorizationCode"("expiresAt");
