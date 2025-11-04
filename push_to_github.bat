@echo off

REM 创建远程仓库连接并推送到GitHub
REM 请先在GitHub上创建一个空仓库，然后将仓库URL替换下面的示例URL

set GITHUB_REPO_URL=https://github.com/your-username/netflix-clone.git

REM 检查是否已经有远程仓库配置
"C:\Program Files\Git\bin\git.exe" remote -v
if %errorlevel% neq 0 (
    echo 添加远程仓库...
    "C:\Program Files\Git\bin\git.exe" remote add origin %GITHUB_REPO_URL%
) else (
    echo 检查现有的远程仓库配置...
)

echo 正在推送到GitHub...
echo 注意：这会提示您输入GitHub的用户名和密码或Personal Access Token
"C:\Program Files\Git\bin\git.exe" push -u origin master

if %errorlevel% equ 0 (
    echo 推送成功！
    echo 您可以访问 %GITHUB_REPO_URL% 查看您的代码
) else (
    echo 推送失败，请检查您的GitHub仓库URL是否正确，以及您是否有正确的访问权限。
    echo 提示：如果您使用的是GitHub的双因素认证，请使用Personal Access Token作为密码。
)