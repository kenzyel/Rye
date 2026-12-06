$RootDir = Split-Path -Parent $PSScriptRoot
$DaemonJs = Join-Path $PSScriptRoot 'rye-daemon.js'
$NodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $NodeExe) { $NodeExe = 'C:\Program Files\nodejs\node.exe' }

Start-Process -FilePath $NodeExe -ArgumentList "`"$DaemonJs`"" -WorkingDirectory $RootDir -WindowStyle Hidden
