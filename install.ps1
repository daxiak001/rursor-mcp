# 小柳v6.0增强版 - 自动安装脚本
# 用途：在新电脑上快速安装和配置

param(
    [string]$InstallPath = "",
    [switch]$SkipDependencies = $false
)

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "      小柳MCP护栏系统 v6.0 增强版 - 自动安装脚本" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 检查Node.js
Write-Host "[1/5] 检查Node.js环境..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 错误: 未安装Node.js" -ForegroundColor Red
    Write-Host "请先安装Node.js (>= 16.0): https://nodejs.org/" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Node.js版本: $nodeVersion" -ForegroundColor Green

# 获取当前脚本所在目录
$currentDir = $PSScriptRoot
Write-Host ""
Write-Host "[2/5] 当前安装目录: $currentDir" -ForegroundColor Yellow

# 确认安装路径
if ($InstallPath -eq "") {
    Write-Host ""
    Write-Host "请选择安装方式：" -ForegroundColor Cyan
    Write-Host "1. 使用当前位置（推荐）: $currentDir"
    Write-Host "2. 复制到其他位置"
    Write-Host ""
    $choice = Read-Host "请输入选择 (1/2)"
    
    if ($choice -eq "2") {
        $InstallPath = Read-Host "请输入安装路径（例如：D:\tools\xiaoliu）"
        
        # 复制文件
        Write-Host ""
        Write-Host "[3/5] 复制文件到: $InstallPath" -ForegroundColor Yellow
        
        if (Test-Path $InstallPath) {
            $overwrite = Read-Host "目标目录已存在，是否覆盖？(y/n)"
            if ($overwrite -ne "y") {
                Write-Host "安装已取消" -ForegroundColor Red
                exit 1
            }
        }
        
        Copy-Item -Path $currentDir -Destination $InstallPath -Recurse -Force
        $currentDir = $InstallPath
        Write-Host "✅ 文件已复制" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "[3/5] 使用当前位置，跳过文件复制" -ForegroundColor Yellow
    }
} else {
    # 使用命令行参数指定的路径
    Write-Host ""
    Write-Host "[3/5] 复制文件到: $InstallPath" -ForegroundColor Yellow
    Copy-Item -Path $currentDir -Destination $InstallPath -Recurse -Force
    $currentDir = $InstallPath
    Write-Host "✅ 文件已复制" -ForegroundColor Green
}

# 安装依赖
if (-not $SkipDependencies) {
    Write-Host ""
    Write-Host "[4/5] 安装依赖包..." -ForegroundColor Yellow
    
    Push-Location $currentDir
    
    if (Test-Path "node_modules") {
        Write-Host "检测到已有node_modules，跳过安装" -ForegroundColor Yellow
    } else {
        Write-Host "运行: npm install" -ForegroundColor Gray
        npm install
        
        if ($LASTEXITCODE -ne 0) {
            Write-Host "❌ 依赖安装失败" -ForegroundColor Red
            Pop-Location
            exit 1
        }
        Write-Host "✅ 依赖安装完成" -ForegroundColor Green
    }
    
    Pop-Location
} else {
    Write-Host ""
    Write-Host "[4/5] 跳过依赖安装（使用 -SkipDependencies 参数）" -ForegroundColor Yellow
}

# 配置Cursor
Write-Host ""
Write-Host "[5/5] 配置Cursor..." -ForegroundColor Yellow

# 生成配置路径（Windows格式，使用正斜杠）
$configPath = $currentDir -replace '\\', '/'
$indexPath = "$configPath/build/index.js"

$config = @"
{
  "mcpServers": {
    "xiaoliu": {
      "command": "node",
      "args": [
        "$indexPath"
      ],
      "env": {}
    }
  }
}
"@

Write-Host ""
Write-Host "请将以下配置添加到Cursor的settings.json中：" -ForegroundColor Cyan
Write-Host "------------------------------------------------------------" -ForegroundColor Gray
Write-Host $config -ForegroundColor White
Write-Host "------------------------------------------------------------" -ForegroundColor Gray
Write-Host ""
Write-Host "操作步骤：" -ForegroundColor Yellow
Write-Host "1. 在Cursor中按 Ctrl+Shift+P" -ForegroundColor White
Write-Host "2. 输入 'Open User Settings (JSON)'" -ForegroundColor White
Write-Host "3. 将上述配置添加到文件中" -ForegroundColor White
Write-Host "4. 保存并重启Cursor" -ForegroundColor White
Write-Host ""

# 询问是否自动复制配置
$copyConfig = Read-Host "是否复制配置到剪贴板？(y/n)"
if ($copyConfig -eq "y") {
    $config | Set-Clipboard
    Write-Host "✅ 配置已复制到剪贴板" -ForegroundColor Green
}

# 完成
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "                    🎉 安装完成！" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "安装位置: $currentDir" -ForegroundColor White
Write-Host ""
Write-Host "下一步：" -ForegroundColor Yellow
Write-Host "1. 配置Cursor（见上方配置内容）" -ForegroundColor White
Write-Host "2. 重启Cursor" -ForegroundColor White
Write-Host "3. 按 Ctrl+Shift+U 验证MCP Server启动" -ForegroundColor White
Write-Host "4. 查看文档: $currentDir\🚀 快速开始 - 新功能.md" -ForegroundColor White
Write-Host ""
Write-Host "测试命令：" -ForegroundColor Yellow
Write-Host "  启动强制连续执行模式：测试任务" -ForegroundColor Cyan
Write-Host "  查看经验库统计" -ForegroundColor Cyan
Write-Host ""
Write-Host "祝您使用愉快！ 🚀" -ForegroundColor Green
Write-Host ""

# 询问是否打开文档
$openDoc = Read-Host "是否打开使用文档？(y/n)"
if ($openDoc -eq "y") {
    $docPath = Join-Path $currentDir "🚀 快速开始 - 新功能.md"
    if (Test-Path $docPath) {
        Start-Process $docPath
    }
}

