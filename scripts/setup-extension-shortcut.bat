@echo off
:: XIFTY - Create Desktop Shortcut to Extension Files
:: Run this once to place a folder shortcut on your Desktop
:: so you can easily find the files to load into Chrome.

setlocal

:: Get the folder this script lives in (scripts\)
set "SCRIPT_DIR=%~dp0"
:: Go one level up to the project root
set "PROJECT_ROOT=%SCRIPT_DIR%.."
:: Extension dist folder
for %%i in ("%PROJECT_ROOT%\extension\dist") do set "DIST_PATH=%%~fi"

:: Check folder exists
if not exist "%DIST_PATH%" (
  echo ERROR: Extension folder not found at:
  echo   %DIST_PATH%
  echo.
  echo Build the extension first:
  echo   cd extension
  echo   npm install
  echo   npm run build
  pause
  exit /b 1
)

:: Create the .lnk shortcut via VBScript
set "VBS=%TEMP%\xifty_shortcut.vbs"
(
  echo Set oWS = WScript.CreateObject^("WScript.Shell"^)
  echo sLinkFile = oWS.SpecialFolders^("Desktop"^) ^& "\XIFTY Extension Files.lnk"
  echo Set oLink = oWS.CreateShortcut^(sLinkFile^)
  echo oLink.TargetPath = "%DIST_PATH%"
  echo oLink.Description = "XIFTY Extension Files - Load unpacked into Chrome"
  echo oLink.WorkingDirectory = "%DIST_PATH%"
  echo oLink.Save
) > "%VBS%"

cscript //nologo "%VBS%"
del "%VBS%" >nul 2>&1

echo.
echo  Shortcut created on your Desktop: "XIFTY Extension Files"
echo.
echo  Next steps:
echo    1. Open Chrome and go to: chrome://extensions/
echo    2. Enable Developer Mode (top right)
echo    3. Click "Load unpacked"
echo    4. Select the folder from the Desktop shortcut
echo    5. Pin the XIFTY icon to your Chrome toolbar
echo.
echo  You only need to do this ONCE. Chrome remembers the extension.
echo.
pause
