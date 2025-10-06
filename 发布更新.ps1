# 小柳MCP - 发布更新脚本
# 功能：推送代码到Git服务器，所有客户端自动同步

param(
    [string]$CommitMessage = "",
    [switch]$AutoPush = $false
)

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "      小柳MCP - 发布更新" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 检查Git
$gitExists = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitExists) {
    Write-Host "❌ 错误: 未安装Git" -ForegroundColor Red
    exit 1
}

# 1. 编译代码
Write-Host "[1/5] 🔨 编译TypeScript..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 编译失败，取消发布" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 编译成功" -ForegroundColor Green
Write-Host ""

# 2. 检查变更
Write-Host "[2/5] 📝 检查文件变更..." -ForegroundColor Yellow
$status = git status --porcelain

if ($status.Length -eq 0) {
    Write-Host "⚠️ 没有文件变更，无需发布" -ForegroundColor Yellow
    exit 0
}

Write-Host "变更的文件：" -ForegroundColor Cyan
git status --short
Write-Host ""

# 3. 获取提交信息
if ($CommitMessage -eq "") {
    Write-Host "[3/5] ✍️ 输入更新说明..." -ForegroundColor Yellow
    $CommitMessage = Read-Host "请输入更新说明"
    
    if ($CommitMessage -eq "") {
        $CommitMessage = "更新: $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
    }
}

Write-Host "更新说明: $CommitMessage" -ForegroundColor White
Write-Host ""

# 4. 提交代码
Write-Host "[4/5] 📦 提交代码..." -ForegroundColor Yellow
git add .
git commit -m $CommitMessage

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 提交失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 提交成功" -ForegroundColor Green
Write-Host ""

# 5. 推送到服务器
Write-Host "[5/5] 🚀 推送到服务器..." -ForegroundColor Yellow

if (-not $AutoPush) {
    $confirm = Read-Host "确认推送到服务器？(y/n)"
    if ($confirm -ne "y") {
        Write-Host "❌ 已取消推送" -ForegroundColor Yellow
        exit 0
    }
}

git push origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ 推送成功！" -ForegroundColor Green
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "                    🎉 发布完成！" -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "📡 更新已推送到服务器" -ForegroundColor White
    Write-Host "⏰ 所有客户端将在30秒内自动同步" -ForegroundColor White
    Write-Host ""
    Write-Host "客户端同步流程：" -ForegroundColor Cyan
    Write-Host "  1. auto-sync.ps1 检测到更新" -ForegroundColor Gray
    Write-Host "  2. 自动拉取最新代码" -ForegroundColor Gray
    Write-Host "  3. 自动编译build/" -ForegroundColor Gray
    Write-Host "  4. 提示用户重启Cursor" -ForegroundColor Gray
    Write-Host ""
    
    # 显示最近提交
    Write-Host "📋 最近的更新：" -ForegroundColor Cyan
    git log --oneline -3
    Write-Host ""
} else {
    Write-Host "❌ 推送失败" -ForegroundColor Red
    Write-Host "请检查网络连接和Git配置" -ForegroundColor Yellow
    exit 1
}

