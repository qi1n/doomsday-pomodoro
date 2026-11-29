@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 末日生存：系统觉醒 —— 本地服务器启动中...
echo 浏览器打开后，可以在地址栏右侧点「安装」，变成桌面应用。
echo AI 知识卡需要通过这个服务器转发请求，请保持窗口开着。
echo 关闭这个窗口即可退出。
python server.py || py server.py
pause
