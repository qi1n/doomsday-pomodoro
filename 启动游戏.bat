@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 末日生存：系统觉醒 —— 本地服务器启动中...
echo 浏览器打开后，可以在地址栏右侧点「安装」，变成桌面应用。
echo 关闭这个窗口即可退出。
start "" http://localhost:8765/index.html
python -m http.server 8765
