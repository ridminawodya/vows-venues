from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

from accounts.models import User


class SubAdminRoleAccessTests(TestCase):
    """Verifies the subadmin/admin permission boundary described in accounts/views.py:
    subadmin and admin share every moderation endpoint except the audit log,
    which is admin-only. Non-staff roles must be blocked from all of them."""

    @classmethod
    def setUpTestData(cls):
        cls.subadmin = User.objects.create_user(
            email='subadmin@example.com', password='pass1234', role='subadmin',
        )
        cls.admin = User.objects.create_user(
            email='admin@example.com', password='pass1234', role='admin',
        )
        cls.seeker = User.objects.create_user(
            email='seeker@example.com', password='pass1234', role='seeker',
        )

    def setUp(self):
        self.client = APIClient()

    def auth_as(self, user):
        self.client.force_authenticate(user=user)

    # ── Shared subadmin/admin endpoints ──

    def test_subadmin_can_view_kyc_queue(self):
        self.auth_as(self.subadmin)
        response = self.client.get('/api/auth/kyc/queue/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_admin_can_view_kyc_queue(self):
        self.auth_as(self.admin)
        response = self.client.get('/api/auth/kyc/queue/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_subadmin_can_view_all_users(self):
        self.auth_as(self.subadmin)
        response = self.client.get('/api/auth/all-users/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_subadmin_can_view_subadmin_stats(self):
        self.auth_as(self.subadmin)
        response = self.client.get('/api/auth/subadmin/stats/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_subadmin_can_ban_user(self):
        target = User.objects.create_user(
            email='target@example.com', password='pass1234', role='seeker',
        )
        self.auth_as(self.subadmin)
        response = self.client.post(f'/api/auth/users/{target.id}/ban/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        target.refresh_from_db()
        self.assertFalse(target.is_active)

    # ── Admin-only exception: audit log ──

    def test_subadmin_cannot_view_audit_log(self):
        self.auth_as(self.subadmin)
        response = self.client.get('/api/auth/audit/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data['error'], 'Admin only')

    def test_admin_can_view_audit_log(self):
        self.auth_as(self.admin)
        response = self.client.get('/api/auth/audit/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── Non-staff roles blocked everywhere ──

    def test_non_staff_role_cannot_view_kyc_queue(self):
        self.auth_as(self.seeker)
        response = self.client.get('/api/auth/kyc/queue/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_non_staff_role_cannot_view_audit_log(self):
        self.auth_as(self.seeker)
        response = self.client.get('/api/auth/audit/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_request_is_rejected(self):
        response = self.client.get('/api/auth/kyc/queue/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
