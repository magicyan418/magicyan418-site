@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 magicyan418 R2 相册上传器...
start "" /b node tools\r2-uploader\server.mjs
timeout /t 1 /nobreak >nul
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:4188 --window-size=1060,760
) else if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://127.0.0.1:4188 --window-size=1060,760
) else (
  start http://127.0.0.1:4188
)
