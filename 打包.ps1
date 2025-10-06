# 小柳v6.0增强版 - 打包脚本
# 用途：打包成可分发的安装包

param(
    [string]$OutputDir = "",
    [switch]$IncludeSource = $false,
    [switch]$MinimalPackage = $false
)

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "      小柳MCP护栏系统 v6.0 增强版 - 打包脚本" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$currentDir = $PSScriptRoot
$packageName = "xiaoliu-mcp-guardian-v6.0-enhanced"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

# 确定输出目录
if ($OutputDir -eq "") {
    $OutputDir = Join-Path (Split-Path $currentDir -Parent) "打包输出"
}

$outputPath = Join-Path $OutputDir "$packageName`_$timestamp"

Write-Host "[1/6] 创建打包目录..." -ForegroundColor Yellow
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null
Write-Host "✅ 输出目录: $outputPath" -ForegroundColor Green

# 编译TypeScript
Write-Host ""
Write-Host "[2/6] 编译TypeScript..." -ForegroundColor Yellow
Push-Location $currentDir
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 编译失败" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "✅ 编译完成" -ForegroundColor Green

# 复制必需文件
Write-Host ""
Write-Host "[3/6] 复制核心文件..." -ForegroundColor Yellow

# 必需文件列表
$requiredFiles = @(
    "build",
    "package.json",
    "package-lock.json",
    "README.md",
    "📦 安装包说明.md",
    "📖 新功能使用指南.md",
    "🚀 快速开始 - 新功能.md",
    "✨ v6.0增强版更新说明.md",
    "install.ps1"
)

foreach ($file in $requiredFiles) {
    $sourcePath = Join-Path $currentDir $file
    $destPath = Join-Path $outputPath $file
    
    if (Test-Path $sourcePath) {
        Copy-Item -Path $sourcePath -Destination $destPath -Recurse -Force
        Write-Host "  ✓ $file" -ForegroundColor Gray
    } else {
        Write-Host "  ⚠ 未找到: $file" -ForegroundColor Yellow
    }
}

# 可选：复制源代码
if ($IncludeSource) {
    Write-Host ""
    Write-Host "[4/6] 复制源代码..." -ForegroundColor Yellow
    $srcPath = Join-Path $currentDir "src"
    if (Test-Path $srcPath) {
        Copy-Item -Path $srcPath -Destination (Join-Path $outputPath "src") -Recurse -Force
        Write-Host "✅ 源代码已包含" -ForegroundColor Green
    }
} else {
    Write-Host ""
    Write-Host "[4/6] 跳过源代码（使用 -IncludeSource 包含）" -ForegroundColor Yellow
}

# 复制依赖
if (-not $MinimalPackage) {
    Write-Host ""
    Write-Host "[5/6] 复制依赖包..." -ForegroundColor Yellow
    $nodeModulesPath = Join-Path $currentDir "node_modules"
    
    if (Test-Path $nodeModulesPath) {
        Write-Host "  复制 node_modules（可能需要几分钟）..." -ForegroundColor Gray
        Copy-Item -Path $nodeModulesPath -Destination (Join-Path $outputPath "node_modules") -Recurse -Force
        Write-Host "✅ 依赖包已包含（完整包）" -ForegroundColor Green
    } else {
        Write-Host "⚠ 未找到node_modules，请先运行 npm install" -ForegroundColor Yellow
    }
} else {
    Write-Host ""
    Write-Host "[5/6] 跳过依赖包（最小包模式）" -ForegroundColor Yellow
    
    # 创建说明文件
    $installNote = @"
# 最小安装包

此包不包含node_modules，需要在目标电脑上安装依赖。

安装步骤：
1. 复制此文件夹到目标电脑
2. 打开PowerShell，进入此目录
3. 运行: npm install
4. 运行: .\install.ps1

或者直接运行: .\install.ps1（脚本会自动安装依赖）
"@
    $installNote | Out-File -FilePath (Join-Path $outputPath "📌 最小包安装说明.md") -Encoding UTF8
    Write-Host "✅ 最小包模式（需要手动安装依赖）" -ForegroundColor Green
}

# 创建安装说明
Write-Host ""
Write-Host "[6/6] 创建安装指引..." -ForegroundColor Yellow

$quickStart = @"
# 🚀 快速安装指南

## 自动安装（推荐）

### Windows:
1. 右键 install.ps1 → "使用PowerShell运行"
2. 按照提示操作
3. 配置Cursor
4. 重启Cursor

## 手动安装

### 步骤1：安装依赖（仅最小包需要）
``````powershell
npm install
``````

### 步骤2：配置Cursor

在Cursor的settings.json中添加：

``````json
{
  "mcpServers": {
    "xiaoliu": {
      "command": "node",
      "args": [
        "此文件夹路径/build/index.js"
      ],
      "env": {}
    }
  }
}
``````

### 步骤3：重启Cursor

### 步骤4：验证

按 Ctrl+Shift+U，查看MCP Servers输出。

---

## 详细文档

- 📦 安装包说明.md - 完整安装指南
- 🚀 快速开始 - 新功能.md - 5分钟上手
- 📖 新功能使用指南.md - 详细功能说明

---

**版本**: v6.0 增强版
**日期**: $(Get-Date -Format 'yyyy-MM-dd')
"@

$quickStart | Out-File -FilePath (Join-Path $outputPath "🎯 安装指引.md") -Encoding UTF8
Write-Host "✅ 安装指引已创建" -ForegroundColor Green

# 计算大小
Write-Host ""
Write-Host "计算包大小..." -ForegroundColor Yellow
$packageSize = (Get-ChildItem -Path $outputPath -Recurse | Measure-Object -Property Length -Sum).Sum
$packageSizeMB = [math]::Round($packageSize / 1MB, 2)

# 完成
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "                    🎉 打包完成！" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "输出目录: $outputPath" -ForegroundColor White
Write-Host "包大小: $packageSizeMB MB" -ForegroundColor White
Write-Host ""

# 显示包内容
Write-Host "包含内容：" -ForegroundColor Yellow
Get-ChildItem -Path $outputPath -Name | ForEach-Object {
    Write-Host "  ✓ $_" -ForegroundColor Gray
}

Write-Host ""
Write-Host "下一步：" -ForegroundColor Yellow
Write-Host "1. 压缩文件夹为ZIP（可选）" -ForegroundColor White
Write-Host "2. 发送给其他电脑使用" -ForegroundColor White
Write-Host "3. 在目标电脑上运行 install.ps1" -ForegroundColor White
Write-Host ""

# 询问是否压缩
$compress = Read-Host "是否压缩为ZIP文件？(y/n)"
if ($compress -eq "y") {
    Write-Host ""
    Write-Host "压缩中..." -ForegroundColor Yellow
    
    $zipPath = "$outputPath.zip"
    Compress-Archive -Path "$outputPath\*" -DestinationPath $zipPath -Force
    
    $zipSize = (Get-Item $zipPath).Length
    $zipSizeMB = [math]::Round($zipSize / 1MB, 2)
    
    Write-Host "✅ 已压缩: $zipPath" -ForegroundColor Green
    Write-Host "   ZIP大小: $zipSizeMB MB" -ForegroundColor White
}

Write-Host ""
Write-Host "打包统计：" -ForegroundColor Cyan
Write-Host "  打包时间: $timestamp" -ForegroundColor Gray
Write-Host "  输出目录: $OutputDir" -ForegroundColor Gray
Write-Host "  包类型: $(if($MinimalPackage){'最小包'}else{'完整包'})" -ForegroundColor Gray
Write-Host "  包含源码: $(if($IncludeSource){'是'}else{'否'})" -ForegroundColor Gray
Write-Host ""

# 询问是否打开目录
$openDir = Read-Host "是否打开输出目录？(y/n)"
if ($openDir -eq "y") {
    Start-Process explorer.exe -ArgumentList $OutputDir
}

Write-Host ""
Write-Host "祝您使用愉快！ 🚀" -ForegroundColor Green
Write-Host ""

