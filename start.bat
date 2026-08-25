@echo off
chcp 65001 >nul
title 图书馆管理系统 - 本地启动
cd /d "%~dp0"

echo ╔══════════════════════════════════════════════════╗
echo ║                                                  ║
echo ║        图书馆管理系统  Library System            ║
echo ║                                                  ║
echo ╚══════════════════════════════════════════════════╝
echo.

REM 检查 Node.js 是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 16 以上版本。
    echo 下载地址: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

REM 检查依赖是否已安装
if not exist "node_modules" (
    echo [信息] 首次运行，正在安装依赖包，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败，请检查网络后重试。
        pause
        exit /b 1
    )
    echo [信息] 依赖安装完成。
    echo.
)

echo [信息] 正在启动开发服务器...
echo [信息] 启动后浏览器将自动打开，如未打开请手动访问下方地址。
echo.

REM 延迟 3 秒后打开浏览器
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173/"

REM 启动开发服务器
call npm run dev

pause
