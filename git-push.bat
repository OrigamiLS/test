@echo off
chcp 65001 >nul
echo ==========================================
echo   个人博客项目 - Git 提交脚本
echo ==========================================
echo.

REM 检查 Git 是否安装
git --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Git 未安装！请先下载安装 Git：
    echo https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)

echo [1/6] Git 已安装，继续执行...
echo.

REM 配置 Git 用户信息（如果未配置）
for /f "tokens=*" %%a in ('git config user.name') do set GIT_USER=%%a
if "%GIT_USER%"=="" (
    echo [2/6] 配置 Git 用户信息...
    git config user.name "OrigamiLS"
    git config user.email "your-email@example.com"
) else (
    echo [2/6] Git 用户已配置: %GIT_USER%
)
echo.

REM 初始化 Git 仓库（如果未初始化）
if not exist .git (
    echo [3/6] 初始化 Git 仓库...
    git init
) else (
    echo [3/6] Git 仓库已初始化
)
echo.

REM 添加所有文件到暂存区
echo [4/6] 添加文件到暂存区...
git add .
echo 文件已添加！
echo.

REM 提交代码
echo [5/6] 提交代码...
git commit -m "feat: 初始化个人博客项目

- FastAPI + MySQL + SQLAlchemy 后端
- Redis 缓存支持
- 前端页面（文章展示、管理、编辑器）
- Docker Compose 容器化部署
- Jenkins CI/CD 流水线配置
- Nginx 反向代理
- XSS 安全防护
- 请求超时和错误处理"
echo.

REM 添加远程仓库
echo [6/6] 配置远程仓库...
git remote remove origin >nul 2>&1
git remote add origin https://github.com/OrigamiLS/test.git

REM 推送到远程仓库
echo.
echo 正在推送到远程仓库...
git branch -M main
git push -u origin main

if errorlevel 1 (
    echo.
    echo ==========================================
    echo [推送失败] 可能的原因：
    echo 1. 网络连接问题
    echo 2. 需要身份验证（用户名/Token）
    echo 3. 远程仓库不存在或没有权限
    echo.
    echo 解决方法：
    echo - 检查网络连接
    echo - 确认 GitHub 仓库已创建
    echo - 使用 Personal Access Token 作为密码
    echo ==========================================
) else (
    echo.
    echo ==========================================
    echo [成功] 代码已推送到远程仓库！
    echo 仓库地址: https://github.com/OrigamiLS/test.git
    echo ==========================================
)

echo.
pause
