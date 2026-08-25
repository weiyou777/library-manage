@echo off
chcp 65001 >nul
title 图书馆管理系统 - 部署到 GitHub Pages
cd /d "%~dp0"

echo ╔══════════════════════════════════════════════════╗
echo ║       部署到 GitHub Pages (gh-pages 分支)         ║
echo ╚══════════════════════════════════════════════════╝
echo.

REM 检查 git
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 git，请先安装 Git。
    echo 下载地址: https://git-scm.com/
    pause
    exit /b 1
)

REM 检查是否为 git 仓库
if not exist ".git" (
    echo [信息] 当前目录不是 git 仓库，正在初始化...
    git init
    git branch -M main
    echo.
    echo 请先在 GitHub 创建一个新仓库，然后运行以下命令关联远程：
    echo   git remote add origin https://github.com/你的用户名/你的仓库名.git
    echo   git add .
    echo   git commit -m "init"
    echo   git push -u origin main
    echo.
    echo 关联远程后，再次运行本脚本即可部署。
    pause
    exit /b 0
)

echo [信息] 正在构建生产版本...
call npm run build
if %errorlevel% neq 0 (
    echo [错误] 构建失败。
    pause
    exit /b 1
)

echo [信息] 正在发布到 gh-pages 分支...
call npx gh-pages -d dist
if %errorlevel% neq 0 (
    echo.
    echo [提示] 若提示找不到 gh-pages，正在安装...
    call npm install -D gh-pages
    call npx gh-pages -d dist
)

echo.
echo [完成] 已发布到 gh-pages 分支！
echo 访问地址：https://你的用户名.github.io/你的仓库名/
echo （首次部署需等待 1-2 分钟生效）
echo.
pause
