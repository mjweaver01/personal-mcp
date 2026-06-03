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
REM 2. Run the cross-platform setup (creates folder + wires up Claude config).
REM ---------------------------------------------------------------------------
:runsetup
echo.
node "scripts\setup.mjs"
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
