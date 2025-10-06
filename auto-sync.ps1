# 小柳MCP - 自动同步脚本
# 功能：定时从Git拉取最新代码并自动编译

param(
    [string]$GitUrl = "",
    [int]$IntervalSeconds = 30,
    [switch]$RunOnce = $false
)

$currentDir = $PSScriptRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "      小柳MCP - 自动同步系统" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 检查Git
$gitExists = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitExists) {
    Write-Host "❌ 错误: 未安装Git" -ForegroundColor Red
    Write-Host "请先安装Git: https://git-scm.com/" -ForegroundColor Yellow
    exit 1
}

# 检查是否是Git仓库
if (-not (Test-Path "$currentDir\.git")) {
    Write-Host "⚠️ 当前目录不是Git仓库" -ForegroundColor Yellow
    
    if ($GitUrl -eq "") {
        $GitUrl = Read-Host "请输入Git仓库地址"
    }
    
    Write-Host "初始化Git仓库..." -ForegroundColor Yellow
    git init
    git remote add origin $GitUrl
    git fetch origin
    git checkout main
    
    Write-Host "✅ Git仓库初始化完成" -ForegroundColor Green
}

Write-Host "同步配置：" -ForegroundColor Cyan
Write-Host "  目录: $currentDir"
Write-Host "  间隔: $IntervalSeconds 秒"
Write-Host "  单次运行: $RunOnce"
Write-Host ""

$iteration = 0

while ($true) {
    $iteration++
    $timestamp = Get-Date -Format "HH:mm:ss"
    
    Write-Host "[$timestamp] 检查更新 (#$iteration)..." -ForegroundColor Gray
    
    try {
        # 获取远程状态
        git fetch origin 2>&1 | Out-Null
        
        # 比较版本
        $local = git rev-parse HEAD 2>&1
        $remote = git rev-parse origin/main 2>&1
        
        if ($local -ne $remote) {
            Write-Host "" 
            Write-Host "🔥 检测到新版本！" -ForegroundColor Yellow
            Write-Host "  本地: $($local.Substring(0,7))"
            Write-Host "  远程: $($remote.Substring(0,7))"
            Write-Host ""
            
            # 拉取代码
            Write-Host "📥 拉取最新代码..." -ForegroundColor Yellow
            git pull origin main
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ 代码拉取成功" -ForegroundColor Green
                
                # 自动编译
                Write-Host ""
                Write-Host "🔨 开始编译..." -ForegroundColor Yellow
                npm run build
                
                if ($LASTEXITCODE -eq 0) {
                    Write-Host "✅ 编译成功！" -ForegroundColor Green
                    Write-Host ""
                    Write-Host "💡 更新完成！请重启Cursor使更改生效" -ForegroundColor Cyan
                    Write-Host ""
                    
                    # 显示更新内容
                    Write-Host "📋 更新内容：" -ForegroundColor Cyan
                    git log --oneline -5
                    Write-Host ""
                } else {
                    Write-Host "❌ 编译失败" -ForegroundColor Red
                }
            } else {
                Write-Host "❌ 拉取失败" -ForegroundColor Red
            }
        } else {
            Write-Host "✓ 已是最新版本" -ForegroundColor Gray
        }
    } catch {
        Write-Host "❌ 检查更新失败: $_" -ForegroundColor Red
    }
    
    if ($RunOnce) {
        Write-Host ""
        Write-Host "单次运行完成" -ForegroundColor Green
        break
    }
    
    Start-Sleep -Seconds $IntervalSeconds
}

