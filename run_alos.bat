@echo off
echo Starting ALOS Web Development Server...
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
call npm run dev
pause
