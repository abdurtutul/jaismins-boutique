@echo off
rem Double-click to open the shop and put it online. Close the window to close the shop.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0go-online.ps1"
