$RootDir = Split-Path -Parent $PSScriptRoot
$LogsDir = Join-Path $RootDir 'logs'
$PidFiles = @(
  (Join-Path $LogsDir 'rye-daemon.pid'),
  (Join-Path $LogsDir 'rye-bot.pid')
)

$stopped = 0
foreach ($f in $PidFiles) {
  if (Test-Path $f) {
    $pidVal = (Get-Content $f -Raw).Trim()
    if ($pidVal -match '^\d+$') {
      $proc = Get-Process -Id ([int]$pidVal) -ErrorAction SilentlyContinue
      if ($proc) {
        Stop-Process -Id ([int]$pidVal) -Force -ErrorAction SilentlyContinue
        $stopped++
      }
    }
    Remove-Item $f -Force -ErrorAction SilentlyContinue
  }
}

if ($stopped -gt 0) {
  Write-Host "RYE background daemon dihentikan ($stopped proses)."
} else {
  Write-Host "Tidak ada proses RYE background yang sedang berjalan."
}
