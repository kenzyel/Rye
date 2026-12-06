$RootDir = Split-Path -Parent $PSScriptRoot
$LogsDir = Join-Path $RootDir 'logs'
$DaemonPidFile = Join-Path $LogsDir 'rye-daemon.pid'
$BotPidFile = Join-Path $LogsDir 'rye-bot.pid'
$LogFile = Join-Path $LogsDir 'daemon.log'

$running = $false
if (Test-Path $BotPidFile) {
  $bp = (Get-Content $BotPidFile -Raw).Trim()
  if ($bp -match '^\d+$' -and (Get-Process -Id ([int]$bp) -ErrorAction SilentlyContinue)) {
    Write-Host "STATUS : AKTIF (Bot PID: $bp)"
    $running = $true
  }
}
if (-not $running) {
  Write-Host "STATUS : TIDAK AKTIF"
}
if (Test-Path $LogFile) {
  Write-Host "--- 10 baris terakhir logs/daemon.log ---"
  Get-Content $LogFile -Tail 10
}
