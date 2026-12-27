param(
  [string]$OutDir = (Join-Path $PSScriptRoot "..\assets")
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $OutDir)) {
  New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}

function New-TutorBitmap([int]$Size) {
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)

  # Rounded vermilion tile (#C83E37) with subtle warm gradient
  $pad = [int][Math]::Round($Size * 0.05)
  $w = $Size - ($pad * 2)
  $h = $Size - ($pad * 2)
  $radius = [int][Math]::Round($Size * 0.22)
  $diam = $radius * 2

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc($pad, $pad, $diam, $diam, 180, 90)
  $path.AddArc($pad + $w - $diam, $pad, $diam, $diam, 270, 90)
  $path.AddArc($pad + $w - $diam, $pad + $h - $diam, $diam, $diam, 0, 90)
  $path.AddArc($pad, $pad + $h - $diam, $diam, $diam, 90, 90)
  $path.CloseFigure()

  $rect = New-Object System.Drawing.Rectangle($pad, $pad, $w, $h)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 214, 71, 63),
    [System.Drawing.Color]::FromArgb(255, 178, 43, 37),
    45
  )
  $g.FillPath($brush, $path)

  # Subtle inner gold/cream accent border
  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(75, 255, 244, 224), [Math]::Max(1, [int]($Size * 0.02)))
  $g.DrawPath($borderPen, $path)

  # Crisp Chinese character "语" centered
  $fontFamilyName = "Microsoft YaHei"
  try {
    $null = New-Object System.Drawing.FontFamily($fontFamilyName)
  } catch {
    $fontFamilyName = "SimHei"
  }
  $fontSize = [float]($Size * 0.52)
  $font = New-Object System.Drawing.Font($fontFamilyName, $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 252, 247))
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

  $textRect = New-Object System.Drawing.RectangleF(0, [float]($Size * 0.02), [float]$Size, [float]$Size)
  $g.DrawString([char]0x8BED, $font, $textBrush, $textRect, $sf)

  $sf.Dispose()
  $textBrush.Dispose()
  $font.Dispose()
  $borderPen.Dispose()
  $brush.Dispose()
  $path.Dispose()
  $g.Dispose()
  return $bmp
}

$pngPath = Join-Path $OutDir "icon.png"
$icoPath = Join-Path $OutDir "icon.ico"

# Save 256x256 PNG
$mainBmp = New-TutorBitmap 256
$mainBmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
$mainBmp.Dispose()

# Build multi-resolution PNG-encoded ICO (256, 64, 48, 32, 16)
$sizes = @(256, 64, 48, 32, 16)
$pngStreams = @()
foreach ($s in $sizes) {
  $bmp = New-TutorBitmap $s
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  $pngStreams += ,$ms.ToArray()
  $ms.Dispose()
}

$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR header
$bw.Write([UInt16]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]
  $bytes = $pngStreams[$i]
  $dimByte = if ($s -ge 256) { [byte]0 } else { [byte]$s }
  $bw.Write($dimByte)
  $bw.Write($dimByte)
  $bw.Write([byte]0)
  $bw.Write([byte]0)
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]32)
  $bw.Write([UInt32]$bytes.Length)
  $bw.Write([UInt32]$offset)
  $offset += $bytes.Length
}
foreach ($bytes in $pngStreams) {
  $bw.Write($bytes)
}
$bw.Flush()
$bw.Close()
$fs.Close()

Write-Output "Generated icon files:"
Write-Output " - $pngPath"
Write-Output " - $icoPath"
