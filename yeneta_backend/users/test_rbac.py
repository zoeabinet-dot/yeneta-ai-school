from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import Course, Enrollment
from users.models import Family, FamilyMembership


User = get_user_model()


class UsersRBACRegressionTests(APITestCase):
    def create_user(
        self,
        email: str,
        username: str,
        role: str,
        password: str = "StrongPass123!",
        **extra_fields,
    ) -> User:
        return User.objects.create_user(
            email=email,
            username=username,
            password=password,
            role=role,
            **extra_fields,
        )

    def test_suspended_user_cannot_obtain_jwt(self):
        suspended = self.create_user(
            email="suspended@example.com",
            username="suspended_user",
            role="Student",
        )
        suspended.account_status = "Suspended"
        suspended.is_active = False
        suspended.save(update_fields=["account_status", "is_active"])

        response = self.client.post(
            "/api/users/token/",
            {"email": "suspended@example.com", "password": "StrongPass123!"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_teacher_students_endpoint_returns_only_enrolled_students(self):
        teacher = self.create_user("teacher@example.com", "teacher_1", "Teacher")
        enrolled_student = self.create_user("enrolled@example.com", "student_enrolled", "Student")
        not_enrolled_student = self.create_user("notenrolled@example.com", "student_not_enrolled", "Student")

        course = Course.objects.create(
            title="Grade 7 Mathematics",
            teacher=teacher,
            grade_level="7",
            subject="Mathematics",
        )
        Enrollment.objects.create(student=enrolled_student, course=course)

        self.client.force_authenticate(user=teacher)
        response = self.client.get("/api/users/students/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        returned_ids = {item["id"] for item in response.data}
        self.assertIn(enrolled_student.id, returned_ids)
        self.assertNotIn(not_enrolled_student.id, returned_ids)

    def test_family_add_member_requires_active_family_membership(self):
        owner_parent = self.create_user("owner@example.com", "owner_parent", "Parent")
        outsider_parent = self.create_user("outsider@example.com", "outsider_parent", "Parent")
        student = self.create_user("student@example.com", "student_1", "Student")

        family = Family.objects.create(name="Family One")
        FamilyMembership.objects.create(family=family, user=owner_parent, role="Parent", is_active=True)

        self.client.force_authenticate(user=outsider_parent)
        response = self.client.post(
            "/api/users/family-memberships/add_member/",
            {"family_id": family.id, "user_id": student.id, "role": "Student"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_family_add_member_allows_existing_member_with_valid_role(self):
        owner_parent = self.create_user("owner2@example.com", "owner_parent_2", "Parent")
        student = self.create_user("student2@example.com", "student_2", "Student")

        family = Family.objects.create(name="Family Two")
        FamilyMembership.objects.create(family=family, user=owner_parent, role="Parent", is_active=True)

        self.client.force_authenticate(user=owner_parent)
        response = self.client.post(
            "/api/users/family-memberships/add_member/",
            {"family_id": family.id, "user_id": student.id, "role": "Student"},
            format="json",
        )

        self.assertIn(response.status_code, [status.HTTP_200_OK, status.HTTP_201_CREATED])
        self.assertTrue(
            FamilyMembership.objects.filter(
                family=family, user=student, role="Student", is_active=True
            ).exists()
        )

    def test_parent_cannot_reassign_child_already_linked_to_another_parent(self):
        parent_a = self.create_user("parenta@example.com", "parent_a", "Parent")
        parent_b = self.create_user("parentb@example.com", "parent_b", "Parent")
        student = self.create_user(
            "linkedstudent@example.com",
            "linked_student",
            "Student",
            region="Addis Ababa",
            student_identification_number="YEN-LOCKED-0001",
        )
        student.parent = parent_a
        student.save(update_fields=["parent"])

        self.client.force_authenticate(user=parent_b)
        response = self.client.post(
            "/api/users/link-child/",
            {
                "student_identification_number": "YEN-LOCKED-0001",
                "region": "Addis Ababa",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        student.refresh_from_db()
        self.assertEqual(student.parent_id, parent_a.id)

    def test_unlinked_students_endpoint_returns_only_linkable_students(self):
        parent = self.create_user("parentc@example.com", "parent_c", "Parent")
        other_parent = self.create_user("otherparent@example.com", "other_parent", "Parent")

        linkable_student = self.create_user(
            "linkable@example.com",
            "linkable_student",
            "Student",
            region="Oromia",
            student_identification_number="YEN-LINK-001",
        )
        self.create_user(
            "missingregion@example.com",
            "missing_region_student",
            "Student",
            student_identification_number="YEN-LINK-002",
        )
        linked_student = self.create_user(
            "alreadylinked@example.com",
            "already_linked_student",
            "Student",
            region="Addis Ababa",
            student_identification_number="YEN-LINK-003",
            parent=other_parent,
        )
        linked_student.save(update_fields=["parent"])

        self.client.force_authenticate(user=parent)
        response = self.client.get("/api/users/unlinked-students/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        returned_ids = {item["id"] for item in response.data}
        self.assertIn(linkable_student.id, returned_ids)
        self.assertNotIn(linked_student.id, returned_ids)
        first_item = next(item for item in response.data if item["id"] == linkable_student.id)
        self.assertIn("student_identification_number", first_item)
        self.assertIn("region", first_item)
