@echo off
echo === Setting up CRM Backend ===
cd /d %~dp0backend

echo Creating virtual environment...
python -m venv venv

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing dependencies...
pip install -r requirements.txt

echo Running migrations...
python manage.py migrate

echo Creating superuser (optional – press Ctrl+C to skip)...
python manage.py createsuperuser

echo Starting Django server on http://localhost:8000
python manage.py runserver
