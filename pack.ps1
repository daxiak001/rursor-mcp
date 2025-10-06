# Simple packaging script
$ErrorActionPreference = "Stop"

Write-Host "============================================================"
Write-Host "      Xiaoliu MCP Guardian v6.0 Enhanced - Packaging"
Write-Host "============================================================"
Write-Host ""

$currentDir = $PSScriptRoot
$packageName = "xiaoliu-mcp-guardian-v6.0-enhanced"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outputBase = Join-Path (Split-Path $currentDir -Parent) ".."
$outputDir = Join-Path $outputBase "xiaoliu-v6.0-enhanced-package"
$outputPath = Join-Path $outputDir "$packageName`_$timestamp"

# Create output directory
Write-Host "[1/5] Creating output directory..."
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null
Write-Host "Output: $outputPath"

# Build
Write-Host ""
Write-Host "[2/5] Building TypeScript..."
Push-Location $currentDir
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "Build completed"

# Copy files
Write-Host ""
Write-Host "[3/5] Copying files..."

$files = @(
    "build",
    "package.json",
    "package-lock.json",
    "README.md",
    "install.ps1"
)

foreach ($file in $files) {
    $src = Join-Path $currentDir $file
    $dest = Join-Path $outputPath $file
    
    if (Test-Path $src) {
        Copy-Item -Path $src -Destination $dest -Recurse -Force
        Write-Host "  Copied: $file"
    }
}

# Copy markdown docs
Write-Host ""
Write-Host "[4/5] Copying documentation..."
Get-ChildItem -Path $currentDir -Filter "*.md" | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $outputPath -Force
    Write-Host "  Copied: $($_.Name)"
}

# Copy node_modules
Write-Host ""
Write-Host "[5/5] Copying dependencies..."
$nodeModules = Join-Path $currentDir "node_modules"
if (Test-Path $nodeModules) {
    Write-Host "  Copying node_modules (this may take a while)..."
    Copy-Item -Path $nodeModules -Destination (Join-Path $outputPath "node_modules") -Recurse -Force
    Write-Host "  Dependencies copied"
}

# Calculate size
$packageSize = (Get-ChildItem -Path $outputPath -Recurse | Measure-Object -Property Length -Sum).Sum
$packageSizeMB = [math]::Round($packageSize / 1MB, 2)

Write-Host ""
Write-Host "============================================================"
Write-Host "                    Package Complete!"
Write-Host "============================================================"
Write-Host ""
Write-Host "Output: $outputPath"
Write-Host "Size: $packageSizeMB MB"
Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Copy folder to target computer"
Write-Host "2. Run install.ps1"
Write-Host "3. Configure Cursor"
Write-Host ""

# Create zip
$compress = Read-Host "Create ZIP file? (y/n)"
if ($compress -eq "y") {
    Write-Host ""
    Write-Host "Creating ZIP..."
    $zipPath = "$outputPath.zip"
    Compress-Archive -Path "$outputPath\*" -DestinationPath $zipPath -Force
    
    $zipSize = (Get-Item $zipPath).Length
    $zipSizeMB = [math]::Round($zipSize / 1MB, 2)
    
    Write-Host "ZIP created: $zipPath"
    Write-Host "ZIP size: $zipSizeMB MB"
}

Write-Host ""
Write-Host "Done! Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

