@echo off
REM ===========================================================================
REM  Personal MCP - Windows installer
REM
REM  Double-click this file to set everything up.
REM  If Windows shows a blue "Windows protected your PC" box, click
REM  "More info" then "Run anyway". (This only happens once.)
REM ===========================================================================

setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ============================================
echo   Personal MCP - Windows Setup
echo ============================================
echo.

REM ---------------------------------------------------------------------------
REM 1. Make sure Node.js is installed (npx ships with it).
REM ---------------------------------------------------------------------------
where node >nul 2>nul
if %errorlevel%==0 (
    for /f "delims=" %%v in ('node --version') do set NODEVER=%%v
    echo [OK] Node.js is already installed ^(!NODEVER!^).
    goto runsetup
)

echo [..] Node.js is not installed. It's required ^(it's free and safe^).
echo.

REM Try winget first (built into Windows 10/11). It's fully automatic.
where winget >nul 2>nul
if %errorlevel%==0 (
    echo     Installing Node.js automatically with winget...
    winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
    echo.
    echo     Node.js was installed. Please CLOSE this window and
    echo     double-click the installer again to finish setup.
    echo.
    pause
    exit /b 0
)

REM Fallback: open the official download page.
echo     I'll open the official Node.js download page for you.
echo       1. Download the "LTS" installer (the big green button).
echo       2. Open it and click Next -> Next -> Install.
echo       3. When it's done, run THIS installer again.
echo.
start "" "https://nodejs.org/en/download"
pause
exit /b 0

REM ---------------------------------------------------------------------------
REM 2. Ask which folder Claude should be able to read (native folder dialog).
REM    Cancel = create a dedicated folder instead.
REM ---------------------------------------------------------------------------
:runsetup
echo.
echo [..] A window will pop up asking which folder Claude should read.
echo      Pick the folder you want (e.g. your Documents), or press Cancel to
echo      have a new dedicated folder created for you.

set "CHOSEN_FOLDER="
for /f "delims=" %%i in ('powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms ^| Out-Null; $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = 'Choose the folder you want Claude to access (or Cancel to create a new dedicated folder)'; if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $d.SelectedPath }"') do set "CHOSEN_FOLDER=%%i"

if defined CHOSEN_FOLDER (
    echo [OK] You chose: !CHOSEN_FOLDER!
) else (
    echo [..] No folder chosen - I'll create a dedicated one for you.
)

REM ---------------------------------------------------------------------------
REM 3. Run the cross-platform setup (wires up the Claude config).
REM ---------------------------------------------------------------------------
echo.
node "scripts\setup.mjs" "!CHOSEN_FOLDER!"
if %errorlevel%==0 (
    echo.
    echo Setup finished successfully.
) else (
    echo.
    echo Something went wrong during setup.
    echo Take a screenshot of this window and send it to whoever shared this with you.
)

echo.
echo You can close this window now.
pause
endlocal
