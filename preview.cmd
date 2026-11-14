@echo off
rem Local preview for this Hugo site.
rem Hugo lives in .tools\hugo.exe and is NOT in the repo.
rem Keep this file ASCII + CRLF: cmd.exe garbles UTF-8 Chinese with LF-only endings.
cd /d "%~dp0"

set "HUGO=%~dp0.tools\hugo.exe"
if not exist "%HUGO%" goto missing

echo.
echo Hugo preview: http://localhost:8080/
echo Open that address in your browser. Press Ctrl+C here to stop.
echo.
"%HUGO%" server --port 8080 --buildDrafts --disableFastRender
goto :eof

:missing
echo.
echo [ERROR] .tools\hugo.exe not found.
echo Download hugo_extended_*_windows-amd64.zip from:
echo   https://github.com/gohugoio/hugo/releases
echo Extract hugo.exe into the .tools\ folder.
echo.
pause
