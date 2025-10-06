# 小柳MCP - Git热更新初始化向导
# 功能：一键配置Git热更新系统

param(
    [string]$Mode = ""  # "server" 或 "client"
)

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "      小柳MCP - Git热更新初始化向导" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$currentDir = $PSScriptRoot

# 检查Git
$gitExists = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitExists) {
    Write-Host "❌ 错误: 未安装Git" -ForegroundColor Red
    Write-Host ""
    Write-Host "请先安装Git：" -ForegroundColor Yellow
    Write-Host "  Windows: https://git-scm.com/download/win" -ForegroundColor White
    Write-Host "  或运行: winget install Git.Git" -ForegroundColor White
    Write-Host ""
    pause
    exit 1
}

Write-Host "✅ Git已安装: $(git --version)" -ForegroundColor Green
Write-Host ""

# 选择模式
if ($Mode -eq "") {
    Write-Host "请选择配置模式：" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. 服务端（开发电脑）- 发布更新到Git服务器" -ForegroundColor White
    Write-Host "2. 客户端（其他电脑）- 自动同步更新" -ForegroundColor White
    Write-Host ""
    
    $choice = Read-Host "请输入选择 (1/2)"
    
    if ($choice -eq "1") {
        $Mode = "server"
    } elseif ($choice -eq "2") {
        $Mode = "client"
    } else {
        Write-Host "❌ 无效选择" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan

# 服务端配置
if ($Mode -eq "server") {
    Write-Host "      配置服务端（开发电脑）" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host ""
    
    # 检查是否已是Git仓库
    if (Test-Path "$currentDir\.git") {
        Write-Host "✅ 当前目录已是Git仓库" -ForegroundColor Green
        Write-Host ""
        
        $remote = git remote get-url origin 2>$null
        if ($remote) {
            Write-Host "📡 远程仓库: $remote" -ForegroundColor White
            Write-Host ""
        }
    } else {
        Write-Host "⚙️ 初始化Git仓库..." -ForegroundColor Yellow
        git init
        Write-Host "✅ Git仓库已初始化" -ForegroundColor Green
        Write-Host ""
    }
    
    # 获取Git仓库地址
    Write-Host "请输入Git仓库地址：" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "示例：" -ForegroundColor Gray
    Write-Host "  GitHub: https://github.com/username/xiaoliu-mcp.git" -ForegroundColor White
    Write-Host "  GitLab: https://gitlab.com/username/xiaoliu-mcp.git" -ForegroundColor White
    Write-Host "  Gitee:  https://gitee.com/username/xiaoliu-mcp.git" -ForegroundColor White
    Write-Host "  自建:   git@server:/path/to/repo.git" -ForegroundColor White
    Write-Host ""
    
    $gitUrl = Read-Host "Git仓库地址"
    
    if ($gitUrl -eq "") {
        Write-Host "❌ 仓库地址不能为空" -ForegroundColor Red
        exit 1
    }
    
    # 配置远程仓库
    Write-Host ""
    Write-Host "⚙️ 配置远程仓库..." -ForegroundColor Yellow
    
    $existingRemote = git remote get-url origin 2>$null
    if ($existingRemote) {
        git remote set-url origin $gitUrl
        Write-Host "✅ 已更新远程仓库地址" -ForegroundColor Green
    } else {
        git remote add origin $gitUrl
        Write-Host "✅ 已添加远程仓库" -ForegroundColor Green
    }
    
    Write-Host ""
    
    # 提交代码
    Write-Host "⚙️ 准备首次提交..." -ForegroundColor Yellow
    
    git add .
    git commit -m "初始提交: 小柳MCP v6.0增强版+" 2>$null
    
    Write-Host ""
    Write-Host "⚙️ 推送到远程仓库..." -ForegroundColor Yellow
    Write-Host ""
    
    git push -u origin main 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "============================================================" -ForegroundColor Cyan
        Write-Host "                    🎉 服务端配置完成！" -ForegroundColor Green
        Write-Host "============================================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "📡 Git仓库: $gitUrl" -ForegroundColor White
        Write-Host ""
        Write-Host "下次发布更新，只需运行：" -ForegroundColor Cyan
        Write-Host "  .\发布更新.ps1" -ForegroundColor White
        Write-Host ""
        Write-Host "客户端配置命令：" -ForegroundColor Cyan
        Write-Host "  git clone $gitUrl" -ForegroundColor White
        Write-Host "  cd xiaoliu-mcp-guardian" -ForegroundColor White
        Write-Host "  .\初始化Git热更新.ps1 -Mode client" -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "⚠️ 推送失败，可能是权限问题" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "解决方法：" -ForegroundColor Cyan
        Write-Host "1. GitHub需要使用Token或SSH密钥" -ForegroundColor White
        Write-Host "2. 运行: git config --global credential.helper store" -ForegroundColor White
        Write-Host "3. 手动推送: git push -u origin main" -ForegroundColor White
        Write-Host ""
    }
}

# 客户端配置
elseif ($Mode -eq "client") {
    Write-Host "      配置客户端（自动同步）" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host ""
    
    # 检查是否已克隆
    if (-not (Test-Path "$currentDir\.git")) {
        Write-Host "❌ 错误: 当前目录不是Git仓库" -ForegroundColor Red
        Write-Host ""
        Write-Host "请先克隆仓库：" -ForegroundColor Yellow
        Write-Host "  git clone <仓库地址>" -ForegroundColor White
        Write-Host "  cd xiaoliu-mcp-guardian" -ForegroundColor White
        Write-Host "  .\初始化Git热更新.ps1 -Mode client" -ForegroundColor White
        Write-Host ""
        exit 1
    }
    
    $remote = git remote get-url origin
    Write-Host "📡 远程仓库: $remote" -ForegroundColor White
    Write-Host ""
    
    # 安装依赖
    if (-not (Test-Path "$currentDir\node_modules")) {
        Write-Host "[1/3] 📦 安装依赖..." -ForegroundColor Yellow
        npm install
        
        if ($LASTEXITCODE -ne 0) {
            Write-Host "❌ 依赖安装失败" -ForegroundColor Red
            exit 1
        }
        Write-Host "✅ 依赖安装完成" -ForegroundColor Green
    } else {
        Write-Host "[1/3] ✅ 依赖已存在" -ForegroundColor Green
    }
    
    Write-Host ""
    
    # 编译
    Write-Host "[2/3] 🔨 编译TypeScript..." -ForegroundColor Yellow
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ 编译失败" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ 编译完成" -ForegroundColor Green
    
    Write-Host ""
    
    # 询问是否启动自动同步
    Write-Host "[3/3] 🔥 自动同步配置" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "是否启动自动同步？" -ForegroundColor Cyan
    Write-Host "1. 是（推荐）- 后台自动检查更新" -ForegroundColor White
    Write-Host "2. 否 - 稍后手动启动" -ForegroundColor White
    Write-Host ""
    
    $syncChoice = Read-Host "请选择 (1/2)"
    
    Write-Host ""
    
    if ($syncChoice -eq "1") {
        Write-Host "⚙️ 启动自动同步..." -ForegroundColor Yellow
        
        # 启动后台同步
        $syncScript = Join-Path $currentDir "auto-sync.ps1"
        Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -NoExit -File `"$syncScript`"" -WindowStyle Normal
        
        Write-Host "✅ 自动同步已启动（新窗口）" -ForegroundColor Green
        Write-Host ""
        Write-Host "💡 提示：" -ForegroundColor Cyan
        Write-Host "  - 同步窗口会每30秒检查更新" -ForegroundColor Gray
        Write-Host "  - 发现更新会自动下载并编译" -ForegroundColor Gray
        Write-Host "  - 可以最小化该窗口" -ForegroundColor Gray
        Write-Host ""
    } else {
        Write-Host "⚠️ 跳过自动同步" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "稍后可以运行：" -ForegroundColor Cyan
        Write-Host "  .\auto-sync.ps1" -ForegroundColor White
        Write-Host ""
    }
    
    # 显示Cursor配置
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "                    🎉 客户端配置完成！" -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "📁 安装位置: $currentDir" -ForegroundColor White
    Write-Host ""
    Write-Host "下一步：配置Cursor" -ForegroundColor Cyan
    Write-Host ""
    
    $configPath = $currentDir -replace '\\', '/'
    $indexPath = "$configPath/build/index.js"
    
    $cursorConfig = @"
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
    
    Write-Host "将以下配置添加到Cursor的settings.json：" -ForegroundColor Yellow
    Write-Host "------------------------------------------------------------" -ForegroundColor Gray
    Write-Host $cursorConfig -ForegroundColor White
    Write-Host "------------------------------------------------------------" -ForegroundColor Gray
    Write-Host ""
    
    $copy = Read-Host "是否复制配置到剪贴板？(y/n)"
    if ($copy -eq "y") {
        $cursorConfig | Set-Clipboard
        Write-Host "✅ 已复制到剪贴板" -ForegroundColor Green
        Write-Host ""
    }
    
    Write-Host "配置步骤：" -ForegroundColor Cyan
    Write-Host "  1. 打开Cursor" -ForegroundColor White
    Write-Host "  2. 按 Ctrl+Shift+P" -ForegroundColor White
    Write-Host "  3. 输入 'Open User Settings (JSON)'" -ForegroundColor White
    Write-Host "  4. 粘贴上述配置" -ForegroundColor White
    Write-Host "  5. 保存并重启Cursor" -ForegroundColor White
    Write-Host ""
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📚 更多信息，查看文档：" -ForegroundColor Cyan
Write-Host "  📖 热更新使用指南.md" -ForegroundColor White
Write-Host ""
Write-Host "祝您使用愉快！🚀" -ForegroundColor Green
Write-Host ""
pause

