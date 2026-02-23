from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase


User = get_user_model()


class ProfileImageUploadRegressionTests(APITestCase):
    def test_patch_me_accepts_multipart_profile_image_and_persists_avatar_fields(self):
        user = User.objects.create_user(
            email="profile-image-test@example.com",
            username="profile_image_test_user",
            password="StrongPass123!",
            role="Student",
        )

        self.client.force_authenticate(user=user)

        tiny_gif = (
            b"GIF87a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!"
            b"\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00"
            b"\x00\x02\x02L\x01\x00;"
        )
        avatar = SimpleUploadedFile("avatar.gif", tiny_gif, content_type="image/gif")

        patch_response = self.client.patch(
            "/api/users/me/",
            {"username": "updated_profile_user", "profile_image": avatar},
            format="multipart",
        )

        self.assertEqual(patch_response.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_response.data["username"], "updated_profile_user")
        self.assertIsNotNone(patch_response.data.get("avatar_url"))
        self.assertIn("/media/profile_images/", patch_response.data["avatar_url"])
        self.assertIsNotNone(patch_response.data.get("profile_image"))

        user.refresh_from_db()
        self.assertEqual(user.username, "updated_profile_user")
        self.assertTrue(bool(user.profile_image))
        self.assertTrue(user.profile_image.name.startswith("profile_images/"))

        get_response = self.client.get("/api/users/me/")
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(get_response.data.get("avatar_url"))
        self.assertIn("/media/profile_images/", get_response.data["avatar_url"])

        if user.profile_image:
            user.profile_image.delete(save=False)
