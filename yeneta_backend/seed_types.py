"""Seed script for AssignmentType and ExamType tables."""
from academics.models import AssignmentType, ExamType

assignment_types = [
    ('Essay', 'Written essay assignments'),
    ('Examination', 'Formal examination papers'),
    ('Project', 'Research or science projects'),
    ('Group Work', 'Collaborative group assignments'),
    ('Lab Report', 'Laboratory experiment reports'),
    ('Presentation', 'Oral or visual presentations'),
    ('Homework', 'Regular homework assignments'),
    ('Creative Writing', 'Creative writing pieces'),
    ('Critical Analysis', 'Critical analysis papers'),
]

exam_types = [
    ('Mid-Term', 'Mid-term examination'),
    ('Final', 'Final examination'),
    ('Quiz', 'Short quiz or test'),
    ('Unit Test', 'End of unit test'),
    ('Mock Exam', 'Practice examination'),
    ('Entrance Exam', 'Entrance or placement exam'),
]

for name, desc in assignment_types:
    obj, created = AssignmentType.objects.get_or_create(
        name=name, defaults={'description': desc, 'is_active': True}
    )
    status = 'CREATED' if created else 'EXISTS'
    print(f'AssignmentType: {name} - {status}')

for name, desc in exam_types:
    obj, created = ExamType.objects.get_or_create(
        name=name, defaults={'description': desc, 'is_active': True}
    )
    status = 'CREATED' if created else 'EXISTS'
    print(f'ExamType: {name} - {status}')

print(f'Total AssignmentTypes: {AssignmentType.objects.count()}')
print(f'Total ExamTypes: {ExamType.objects.count()}')
