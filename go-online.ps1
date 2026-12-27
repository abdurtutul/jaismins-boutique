# Starts the shop on this PC and puts it online at your fixed Cloudflare website address.
# Run it with start-shop.bat. Close the window to close the shop.
# If the free tunnel drops, it opens a new one and tells the website by itself.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
Set-Location $root
$Host.UI.RawUI.WindowTitle = "Jaismin's Boutique - keep this window open"

function Write-Step($msg) { Write-Host "`n>> $msg" -ForegroundColor Cyan }
function Write-Time($msg, $color = 'Gray') { Write-Host ("[{0:HH:mm}] {1}" -f (Get-Date), $msg) -ForegroundColor $color }

# Is the shop already running?
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host 'The shop is already running on this PC (port 3000). Close the other shop window first.' -ForegroundColor Yellow
  Read-Host 'Press Enter to close'
  exit 1
}

# Secret key so the server can trust the website's "real visitor IP" header (made once, kept private)
$dataDir = Join-Path $env:USERPROFILE 'mother-shop-data'
New-Item -ItemType Directory -Force $dataDir | Out-Null
$keyFile = Join-Path $dataDir 'proxy.key'
if (-not (Test-Path $keyFile)) {
  ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')) | Set-Content $keyFile -Encoding ascii
}
$env:SHOP_PROXY_KEY = (Get-Content $keyFile -Raw).Trim()

$cf = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cf) { $cf = 'C:\Program Files (x86)\cloudflared\cloudflared.exe' }
$logOut = Join-Path $env:TEMP 'amar-dokan-tunnel.out.log'
$logErr = Join-Path $env:TEMP 'amar-dokan-tunnel.err.log'

# Opens a free Cloudflare quick tunnel to this PC. Returns @{ Proc; Url } (Url is $null on failure).
function Start-Tunnel {
  Remove-Item $logOut, $logErr -ErrorAction SilentlyContinue
  $p = Start-Process $cf -ArgumentList 'tunnel', '--no-autoupdate', '--url', 'http://localhost:3000' -NoNewWindow -PassThru -RedirectStandardOutput $logOut -RedirectStandardError $logErr
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path $logErr) {
      $m = Select-String -Path $logErr -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1
      if ($m) { return @{ Proc = $p; Url = $m.Matches[0].Value } }
    }
    if ($p.HasExited) { break }
  }
  return @{ Proc = $p; Url = $null }
}
function Stop-Tunnel($t) {
  if ($t -and $t.Proc -and -not $t.Proc.HasExited) { Stop-Process -Id $t.Proc.Id -Force -ErrorAction SilentlyContinue }
}

# ---- Cloudflare Worker (the website address that never changes) ----
$cfDir = Join-Path $root 'cloudflare'
$urlFile = Join-Path $dataDir 'website-url.txt'
$script:websiteSynced = $false

# Runs wrangler in the cloudflare folder. Returns @{ Ok; Text }.
function Invoke-Wrangler([string[]]$wArgs) {
  $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  Push-Location $cfDir
  try { $text = (& wrangler.cmd @wArgs 2>&1 | Out-String); return @{ Ok = ($LASTEXITCODE -eq 0); Text = $text } }
  finally { Pop-Location; $ErrorActionPreference = $old }
}

# Tells the website where this PC is now; on the first call also uploads the latest website files.
# Returns the website address, or $null if Cloudflare could not be reached.
function Publish-Site($tunnelUrl) {
  if (-not $script:websiteSynced) {
    $d = Invoke-Wrangler @('deploy')
    if ($d.Ok) {
      $script:websiteSynced = $true
      $m = [regex]::Match($d.Text, 'https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev')
      if ($m.Success) { $m.Value | Set-Content $urlFile -Encoding ascii }
    } else {
      Write-Host 'Could not upload the website files to Cloudflare (the shop still works with the last ones).' -ForegroundColor Yellow
      if ($d.Text -match 'login|auth') { Write-Host 'If it says you are not logged in, run:  wrangler login' }
    }
  }
  $k = Invoke-Wrangler @('kv', 'key', 'put', 'tunnel', $tunnelUrl, '--binding', 'SHOP', '--remote')
  if (-not $k.Ok) { Write-Host 'Could not tell Cloudflare the new tunnel address.' -ForegroundColor Yellow; return $null }
  if (Test-Path $urlFile) { return (Get-Content $urlFile -Raw).Trim() }
  return 'your Cloudflare website'
}
# Copies products, settings and photos to Cloudflare, so the shop still shows when this PC is off.
# Only uploads what changed. Runs at start and then every 2 minutes.
function Sync-Cloud {
  $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try {
    $text = (& node (Join-Path $cfDir 'sync-snapshot.mjs') 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) { Write-Time $text Yellow }
    elseif ($text -notmatch 'up to date') { Write-Time $text Green }
  } finally { $ErrorActionPreference = $old }
}
function Test-Tunnel($url) {
  try { return (Invoke-WebRequest "$url/api/settings" -UseBasicParsing -TimeoutSec 15).StatusCode -eq 200 } catch { return $false }
}

# 1) The shop itself (its messages appear in this window)
Write-Step 'Starting the shop...'
$server = Start-Process node -ArgumentList 'server.js' -WorkingDirectory $root -NoNewWindow -PassThru
Start-Sleep -Seconds 2

$tunnel = $null
try {
  # 2) Tunnel + website
  Write-Step 'Opening the internet tunnel...'
  $tunnel = Start-Tunnel
  $online = $null
  if ($tunnel.Url) {
    Write-Host "Tunnel: $($tunnel.Url)"
    Write-Step 'Connecting the website (Cloudflare)...'
    $online = Publish-Site $tunnel.Url
  } else {
    Write-Host 'Could not open the tunnel (is the internet on?). Will keep trying.' -ForegroundColor Yellow
  }

  Write-Step 'Copying products and photos to Cloudflare (shown when this PC is off)...'
  Sync-Cloud
  $nextSync = (Get-Date).AddMinutes(2)

  Write-Host ''
  Write-Host '==================================================' -ForegroundColor Green
  if ($online) {
    Write-Host "  Your shop :  $online" -ForegroundColor Green
    Write-Host "  Admin     :  $online/admin" -ForegroundColor Green
    Write-Host '  This address never changes. Share it with anyone.' -ForegroundColor Green
  }
  Write-Host '  On this PC:  http://localhost:3000' -ForegroundColor Green
  Write-Host '  Keep this window open. If it is closed or the PC is off,' -ForegroundColor Green
  Write-Host '  the website still shows the shop, but orders wait.' -ForegroundColor Green
  Write-Host '==================================================' -ForegroundColor Green
  Write-Host ''

  # 3) Watch the tunnel; if it drops, open a new one and tell the website
  $fails = 0
  $graceUntil = (Get-Date).AddSeconds(60)
  while (-not $server.HasExited) {
    Start-Sleep -Seconds 30
    if ($server.HasExited) { break }
    if ((Get-Date) -ge $nextSync) { Sync-Cloud; $nextSync = (Get-Date).AddMinutes(2) }
    if ((Get-Date) -lt $graceUntil) { continue }
    $ok = $tunnel.Url -and -not $tunnel.Proc.HasExited -and (Test-Tunnel $tunnel.Url)
    if ($ok) { $fails = 0; continue }
    $fails++
    if ($fails -lt 2 -and $tunnel.Url -and -not $tunnel.Proc.HasExited) { continue }
    Write-Time 'Internet tunnel dropped - reconnecting...' Yellow
    Stop-Tunnel $tunnel
    $tunnel = Start-Tunnel
    $fails = 0
    $graceUntil = (Get-Date).AddSeconds(45)
    if ($tunnel.Url) {
      $result = Publish-Site $tunnel.Url
      if ($result) { Write-Time "Back online at $result" Green }
    } else {
      Write-Time 'No internet right now - will try again in a moment.' Yellow
    }
  }
  Write-Host 'The shop stopped.' -ForegroundColor Yellow
}
finally {
  Stop-Tunnel $tunnel
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}

