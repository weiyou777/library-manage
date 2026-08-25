@echo off
chcp 65001 >nul
title 图书馆管理系统 - 生产构建
cd /d "%~dp0"

echo ╔══════════════════════════════════════════════════╗
echo ║          图书馆管理系统 - 生产构建                ║
echo ╚══════════════════════════════════════════════════╝
echo.

if not exist "node_modules" (
    echo [信息] 未检测到依赖，正在安装...
    call npm install
)

echo [信息] 正在构建生产版本...
call npm run build
if %errorlevel% neq 0 (
    echo [错误] 构建失败。
    pause
    exit /b 1
)

echo.
echo [成功] 构建完成！产物已输出到 dist 目录。
echo.
echo 部署方式：
echo   1. GitHub Pages：将 dist 目录内容上传到仓库，或运行 deploy-gh.bat
echo   2. 任意静态服务器：将 dist 目录上传到网站根目录
echo   3. 本地预览：双击 dist\index.html 即可在浏览器打开
echo.
pause
