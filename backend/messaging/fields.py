from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import models


def _fernet() -> Fernet:
    return Fernet(settings.MESSAGE_ENCRYPTION_KEY)


class EncryptedTextField(models.TextField):
    """A TextField that's transparently encrypted at the DB boundary with
    Fernet (authenticated AES-128-CBC + HMAC) — chat messages are stored
    as ciphertext at rest, but every other layer (serializers, views,
    notifications) keeps reading/writing plain Python strings exactly as
    a normal TextField, with no other code changes needed.

    from_db_value falls back to returning the raw stored value if it
    can't be decrypted, so rows written before this field existed (plain
    text) still display instead of raising.
    """

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if not value:
            return value
        return _fernet().encrypt(value.encode("utf-8")).decode("utf-8")

    def from_db_value(self, value, expression, connection):
        if not value:
            return value
        try:
            return _fernet().decrypt(value.encode("utf-8")).decode("utf-8")
        except (InvalidToken, ValueError):
            return value
