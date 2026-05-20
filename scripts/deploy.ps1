# Deploy Telemetry Core OS to Vercel (production)
# Prerequisites: npx vercel login (once), .env.local with all keys from env.example

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

if (-not (Test-Path ".env.local")) {
  Write-Error "Create .env.local from env.example before deploying."
}

Write-Host "Deploying to Vercel production..."
npx vercel deploy --prod --yes

Write-Host ""
Write-Host "Set these in Vercel Project Settings -> Environment Variables (Production):"
Write-Host "  NEXT_PUBLIC_SUPABASE_URL"
Write-Host "  NEXT_PUBLIC_SUPABASE_ANON_KEY"
Write-Host "  SUPABASE_URL"
Write-Host "  SUPABASE_SERVICE_ROLE_KEY"
Write-Host "  TELEMETRY_SECRET_TOKEN"
Write-Host ""
Write-Host "Then add GitHub repo secrets for nightly sync:"
Write-Host "  DASHBOARD_API_URL = your https://....vercel.app URL"
Write-Host "  TELEMETRY_SECRET_TOKEN = same as above"
