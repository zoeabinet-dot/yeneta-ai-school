"""
Data migration to seed AssignmentType and ExamType tables with default values.
These are required for the Teacher Dashboard dropdowns (Rubric Generator,
Quick Grader, Authenticity Checker) to display options.
"""
from django.db import migrations


ASSIGNMENT_TYPES = [
    {'name': 'Essay', 'description': 'Written essay assignments'},
    {'name': 'Examination', 'description': 'Formal examination papers'},
    {'name': 'Project', 'description': 'Research or science projects'},
    {'name': 'Group Work', 'description': 'Collaborative group assignments'},
    {'name': 'Lab Report', 'description': 'Laboratory experiment reports'},
    {'name': 'Presentation', 'description': 'Oral or visual presentations'},
    {'name': 'Homework', 'description': 'Regular homework assignments'},
    {'name': 'Creative Writing', 'description': 'Creative writing pieces'},
    {'name': 'Critical Analysis', 'description': 'Critical analysis papers'},
]

EXAM_TYPES = [
    {'name': 'Mid-Term', 'description': 'Mid-term examination'},
    {'name': 'Final', 'description': 'Final examination'},
    {'name': 'Quiz', 'description': 'Short quiz or test'},
    {'name': 'Unit Test', 'description': 'End of unit test'},
    {'name': 'Mock Exam', 'description': 'Practice examination'},
    {'name': 'Entrance Exam', 'description': 'Entrance or placement exam'},
]


def populate_types(apps, schema_editor):
    AssignmentType = apps.get_model('academics', 'AssignmentType')
    ExamType = apps.get_model('academics', 'ExamType')

    for item in ASSIGNMENT_TYPES:
        AssignmentType.objects.get_or_create(
            name=item['name'],
            defaults={'description': item['description'], 'is_active': True}
        )

    for item in EXAM_TYPES:
        ExamType.objects.get_or_create(
            name=item['name'],
            defaults={'description': item['description'], 'is_active': True}
        )


def remove_types(apps, schema_editor):
    AssignmentType = apps.get_model('academics', 'AssignmentType')
    ExamType = apps.get_model('academics', 'ExamType')
    names_to_remove_a = [t['name'] for t in ASSIGNMENT_TYPES]
    names_to_remove_e = [t['name'] for t in EXAM_TYPES]
    AssignmentType.objects.filter(name__in=names_to_remove_a).delete()
    ExamType.objects.filter(name__in=names_to_remove_e).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('academics', '0032_assignment_is_published_assignment_shared_with'),
    ]

    operations = [
        migrations.RunPython(populate_types, remove_types),
    ]
