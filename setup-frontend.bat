@echo off
echo === Setting up CRM Frontend ===
cd /d %~dp0frontend

echo Installing npm packages...
npm install

echo Starting Vite dev server on http://localhost:5173
npm run dev
