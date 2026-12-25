@echo off
REM ADD SCULPTURE - v2 (8 Dec 2026). Double-click to turn the photos in each piece's "1 use"
REM folder, and the photos in _ Portfolio Gallery, into website photos, keep copies and
REM QR codes in Website files, then upload them to the website.
python "%~dp0add_sculpture.py"
if errorlevel 9009 (
  echo Python is not installed. See the READ FIRST file.
  pause
)
