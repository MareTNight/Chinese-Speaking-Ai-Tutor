$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$exePath = Join-Path $projectRoot "release\win-unpacked\AI Chinese Speaking Tutor.exe"
$iconPath = Join-Path $projectRoot "assets\icon.ico"

if (-not (Test-Path $exePath)) {
  throw "Chưa tìm thấy file thực thi tại $exePath. Hãy chạy 'npm run dist:dir' trước."
}

$desktopDir = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktopDir "AI Chinese Speaking Tutor.lnk"

$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $exePath
$shortcut.WorkingDirectory = Split-Path -Parent $exePath
$shortcut.Description = "AI Chinese Speaking Tutor - Gia sư luyện nói tiếng Trung AI"
if (Test-Path $iconPath) {
  $shortcut.IconLocation = "$iconPath,0"
} else {
  $shortcut.IconLocation = "$exePath,0"
}
$shortcut.Save()

Write-Output "Created Desktop shortcut: $shortcutPath"
Write-Output "Target: $exePath"
