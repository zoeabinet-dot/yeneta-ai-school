#!/bin/bash
set -e

echo "Running database migrations..."
python manage.py migrate --noinput

echo "Seeding assignment and exam types..."
python -c "
import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'yeneta_backend.settings')
django.setup()
from academics.models import AssignmentType, ExamType
for name in ['Essay','Examination','Project','Group Work','Lab Report','Presentation','Homework','Creative Writing','Critical Analysis']:
    AssignmentType.objects.get_or_create(name=name, defaults={'is_active': True})
for name in ['Mid-Term','Final','Quiz','Unit Test','Mock Exam','Entrance Exam']:
    ExamType.objects.get_or_create(name=name, defaults={'is_active': True})
print(f'AssignmentTypes: {AssignmentType.objects.filter(is_active=True).count()}, ExamTypes: {ExamType.objects.filter(is_active=True).count()}')
"

echo "Collecting static files..."
python manage.py collectstatic --noinput 2>/dev/null || true

echo "Starting Daphne ASGI server..."
exec daphne -b 0.0.0.0 -p 8000 yeneta_backend.asgi:application
