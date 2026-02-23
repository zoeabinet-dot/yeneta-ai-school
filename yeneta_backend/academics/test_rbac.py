from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import Assignment, Course, Enrollment, OnlineQuiz, Question, StudentGrade


User = get_user_model()


class AcademicsRBACRegressionTests(APITestCase):
    def create_user(self, email: str, username: str, role: str, password: str = "StrongPass123!") -> User:
        return User.objects.create_user(
            email=email,
            username=username,
            password=password,
            role=role,
        )

    def test_student_quiz_list_only_includes_published_shared_quizzes_and_hides_answers(self):
        teacher = self.create_user("teacherq@example.com", "teacher_quiz", "Teacher")
        student = self.create_user("studentq@example.com", "student_quiz", "Student")

        shared_published_quiz = OnlineQuiz.objects.create(
            title="Shared Published Quiz",
            teacher=teacher,
            subject="Mathematics",
            grade_level="7",
            is_published=True,
        )
        shared_published_quiz.shared_with.add(student)

        unshared_published_quiz = OnlineQuiz.objects.create(
            title="Unshared Published Quiz",
            teacher=teacher,
            subject="Mathematics",
            grade_level="7",
            is_published=True,
        )

        shared_unpublished_quiz = OnlineQuiz.objects.create(
            title="Shared Unpublished Quiz",
            teacher=teacher,
            subject="Mathematics",
            grade_level="7",
            is_published=False,
        )
        shared_unpublished_quiz.shared_with.add(student)

        Question.objects.create(
            quiz=shared_published_quiz,
            text="What is 2 + 2?",
            question_type="multiple_choice",
            options=["3", "4", "5", "6"],
            correct_answer="4",
            explanation="Basic arithmetic",
            hint="Add two and two",
            order=1,
        )

        Question.objects.create(
            quiz=unshared_published_quiz,
            text="What is 3 + 3?",
            question_type="multiple_choice",
            options=["5", "6", "7", "8"],
            correct_answer="6",
            order=1,
        )

        self.client.force_authenticate(user=student)
        response = self.client.get("/api/academics/quizzes/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        returned_ids = {item["id"] for item in response.data}
        self.assertIn(shared_published_quiz.id, returned_ids)
        self.assertNotIn(unshared_published_quiz.id, returned_ids)
        self.assertNotIn(shared_unpublished_quiz.id, returned_ids)

        shared_payload = next(item for item in response.data if item["id"] == shared_published_quiz.id)
        self.assertTrue(shared_payload["questions"])
        self.assertNotIn("correct_answer", shared_payload["questions"][0])
        self.assertNotIn("explanation", shared_payload["questions"][0])

    def test_teacher_cannot_update_other_teachers_quiz(self):
        teacher_owner = self.create_user("teacherowner@example.com", "teacher_owner", "Teacher")
        teacher_other = self.create_user("teacherother@example.com", "teacher_other", "Teacher")

        quiz = OnlineQuiz.objects.create(
            title="Owner Quiz",
            teacher=teacher_owner,
            subject="Biology",
            grade_level="10",
            is_published=False,
        )

        self.client.force_authenticate(user=teacher_other)
        response = self.client.patch(
            f"/api/academics/quizzes/{quiz.id}/",
            {"title": "Unauthorized Edit"},
            format="json",
        )

        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND])
        quiz.refresh_from_db()
        self.assertEqual(quiz.title, "Owner Quiz")

    def test_student_cannot_create_assignment(self):
        student = self.create_user("studenta@example.com", "student_assignment", "Student")

        self.client.force_authenticate(user=student)
        response = self.client.post(
            "/api/academics/assignments/",
            {
                "title": "Unauthorized Assignment",
                "description": "Should not be created by student",
                "rubric": "",
                "document_type": "assignment",
                "due_date": (timezone.now() + timedelta(days=7)).isoformat(),
                "course": "General",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Assignment.objects.filter(title="Unauthorized Assignment").exists())

    def test_parent_by_subject_allows_only_linked_children(self):
        teacher = self.create_user("teacherg@example.com", "teacher_grade", "Teacher")
        parent = self.create_user("parentg@example.com", "parent_grade", "Parent")
        child = self.create_user("childg@example.com", "child_grade", "Student")
        other_student = self.create_user("otherg@example.com", "other_grade", "Student")

        child.parent = parent
        child.save(update_fields=["parent"])

        StudentGrade.objects.create(
            student=child,
            subject="Mathematics",
            grade_level="7",
            assignment_type="quiz",
            score=90,
            max_score=100,
            graded_by=teacher,
        )
        StudentGrade.objects.create(
            student=other_student,
            subject="Mathematics",
            grade_level="7",
            assignment_type="quiz",
            score=50,
            max_score=100,
            graded_by=teacher,
        )

        self.client.force_authenticate(user=parent)
        allowed = self.client.get(f"/api/academics/student-grades/by_subject/?student_id={child.id}&subject=Mathematics")
        blocked = self.client.get(
            f"/api/academics/student-grades/by_subject/?student_id={other_student.id}&subject=Mathematics"
        )

        self.assertEqual(allowed.status_code, status.HTTP_200_OK)
        self.assertEqual(blocked.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(all(item["student_id"] == child.id for item in allowed.data))

    def test_teacher_can_create_grade_only_for_enrolled_student_in_subject(self):
        teacher = self.create_user("teacherenr@example.com", "teacher_enrolled", "Teacher")
        student_allowed = self.create_user("allowed@example.com", "allowed_student", "Student")
        student_denied = self.create_user("denied@example.com", "denied_student", "Student")

        course = Course.objects.create(
            title="Grade 7 Math",
            teacher=teacher,
            grade_level="7",
            subject="Mathematics",
        )
        Enrollment.objects.create(student=student_allowed, course=course)

        payload = {
            "student_id": student_allowed.id,
            "subject": "Mathematics",
            "grade_level": "7",
            "assignment_type": "quiz",
            "score": 84,
            "max_score": 100,
        }
        denied_payload = {
            **payload,
            "student_id": student_denied.id,
        }

        self.client.force_authenticate(user=teacher)
        allowed = self.client.post("/api/academics/student-grades/", payload, format="json")
        denied = self.client.post("/api/academics/student-grades/", denied_payload, format="json")

        self.assertEqual(allowed.status_code, status.HTTP_201_CREATED)
        self.assertEqual(denied.status_code, status.HTTP_400_BAD_REQUEST)
