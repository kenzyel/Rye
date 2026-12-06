$StartupDir = [Environment]::GetFolderPath('Startup')
$ShortcutPath = Join-Path $StartupDir 'RYE-WhatsApp-Bot.lnk'
if (Test-Path $ShortcutPath) {
  Remove-Item $ShortcutPath -Force
  Write-Host "Auto-start dihapus: $ShortcutPath"
} else {
  Write-Host "Auto-start memang belum terpasang."
}
