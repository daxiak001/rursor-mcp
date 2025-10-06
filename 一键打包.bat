@echo off
chcp 65001 >nul
echo ============================================================
echo       小柳v6.0增强版 - 一键打包
echo ============================================================
echo.

echo 选择打包类型：
echo.
echo 1. 完整包（含node_modules，约10MB）- 推荐
echo 2. 最小包（不含node_modules，约1MB）
echo 3. 完整包+源代码（用于开发）
echo.

set /p choice=请输入选择 (1/2/3): 

if "%choice%"=="1" (
    echo.
    echo 开始打包完整包...
    powershell -ExecutionPolicy Bypass -File ".\打包.ps1"
) else if "%choice%"=="2" (
    echo.
    echo 开始打包最小包...
    powershell -ExecutionPolicy Bypass -File ".\打包.ps1" -MinimalPackage
) else if "%choice%"=="3" (
    echo.
    echo 开始打包完整包+源代码...
    powershell -ExecutionPolicy Bypass -File ".\打包.ps1" -IncludeSource
) else (
    echo.
    echo 无效选择，退出
    pause
    exit /b 1
)

echo.
echo 打包完成！
echo.
pause

