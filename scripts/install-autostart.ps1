$ErrorActionPreference = 'Stop'
$RootDir = Split-Path -Parent $PSScriptRoot
$BgScript = Join-Path $PSScriptRoot 'start-rye-bg.ps1'
$StartupDir = [Environment]::GetFolderPath('Startup')
if (-not $StartupDir) {
  $StartupDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'
}
$ShortcutPath = Join-Path $StartupDir 'RYE-WhatsApp-Bot.lnk'

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = 'powershell.exe'
$Shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$BgScript`""
$Shortcut.WorkingDirectory = $RootDir
$Shortcut.WindowStyle = 7
$Shortcut.Description = 'RYE WhatsApp Bot (Silent Background Auto-Start)'
$Shortcut.Save()

Write-Host "Auto-start berhasil dipasang: $ShortcutPath"
