@echo off
echo Starting Brain Tumor Detection System...

start cmd /k "python backend.py"
cd webapp
npm run dev
