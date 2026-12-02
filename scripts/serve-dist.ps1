param(
  [int]$Port = 4173,
  [string]$Root = (Join-Path $PSScriptRoot "..\dist")
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path $Root)) {
  Write-Error "Build output folder '$Root' does not exist. Run npm run build first."
  exit 1
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"
  ".mjs" = "application/javascript; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".geojson" = "application/geo+json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg" = "image/svg+xml"
  ".png" = "image/png"
  ".webp" = "image/webp"
  ".jpg" = "image/jpeg"
  ".woff" = "font/woff"
  ".woff2" = "font/woff2"
  ".ico" = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "AMMAR PWA serving at $prefix (Ctrl+C to stop)" -ForegroundColor Green
Start-Process $prefix

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $reqPath = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = "index.html" }
    $filePath = Join-Path $Root ($reqPath -replace '/', '\')
    if (-not (Test-Path $filePath -PathType Leaf)) {
      $filePath = Join-Path $Root "index.html"
    }
    $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
    $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $ctx.Response.Close()
  }
} finally {
  $listener.Stop()
}
