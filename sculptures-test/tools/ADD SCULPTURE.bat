@echo off
REM ADD SCULPTURE - v1. Double-click to turn the photos in each piece's "1 use"
REM folder into website photos and QR codes, then upload them.
python "%~dp0add_sculpture.py"
if errorlevel 9009 (
  echo Python is not installed. See the READ FIRST file.
  pause
)
