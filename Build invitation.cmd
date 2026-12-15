@echo off
setlocal
cd /d "%~dp0" || exit /b 1

node tools\build.cjs
if errorlevel 1 goto failed

node tools\check.cjs
if errorlevel 1 goto failed

echo Ready. Deploy the full dist folder.
pause
exit /b 0

:failed
echo Build or validation failed. See the error above.
pause
exit /b 1
