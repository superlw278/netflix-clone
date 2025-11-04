@echo off

REM Make sure we're in the right directory
echo Current directory: %CD%

REM Initialize Git repository if not already initialized
if not exist ".git" (
    echo Initializing Git repository...
    "C:\Program Files\Git\bin\git.exe" init
    
    REM Configure Git user info
    echo Configuring Git user info...
    "C:\Program Files\Git\bin\git.exe" config user.name "temp_user"
    "C:\Program Files\Git\bin\git.exe" config user.email "temp_email@example.com"
)

REM Check .gitignore file exists
if exist ".gitignore" (
    echo .gitignore file exists
) else (
    echo Creating basic .gitignore file...
    echo node_modules\> .gitignore
    echo dist\>> .gitignore
    echo .env>> .gitignore
    echo *.log>> .gitignore
)

REM Add files to staging area
echo Adding files to staging area...
"C:\Program Files\Git\bin\git.exe" add .

REM Show status
echo Repository status:
"C:\Program Files\Git\bin\git.exe" status

REM Create initial commit
echo Creating initial commit...
"C:\Program Files\Git\bin\git.exe" commit -m "Initial commit: Netflix clone project"

REM Show commit info
echo Commit successful!
"C:\Program Files\Git\bin\git.exe" log -1