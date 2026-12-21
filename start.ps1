$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (!(Test-Path .env.local)) {
    Write-Host "Copy only the publishable key from Food-Ease > Settings > API Keys."
    $publishable = (Read-Host "Paste your sb_publishable_ key here").Trim()
    if ($publishable -cnotmatch '^sb_publishable_[A-Za-z0-9_-]+$') {
        throw "Expected a publishable key. No file created."
    }
    $lines = @(
        'VITE_SUPABASE_URL=https://yrsifezuwrsymjtaqwqz.supabase.co'
        "VITE_SUPABASE_PUBLISHABLE_KEY=$publishable"
    )
    $lines | Set-Content -Path .env.local -Encoding Ascii
}
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed." }
npm.cmd run dev -- --open
