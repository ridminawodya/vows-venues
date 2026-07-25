import logging

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import models

logger = logging.getLogger(__name__)

UNDECRYPTABLE_PLACEHOLDER = "[unable to decrypt message]"


def _fernet() -> Fernet:
    return Fernet(settings.MESSAGE_ENCRYPTION_KEY)


class EncryptedTextField(models.TextField):
    """A TextField that's transparently encrypted at the DB boundary with
    Fernet (authenticated AES-128-CBC + HMAC) — chat messages are stored
    as ciphertext at rest, but every other layer (serializers, views,
    notifications) keeps reading/writing plain Python strings exactly as
    a normal TextField, with no other code changes needed.

    from_db_value can't tell a genuinely undecryptable row (wrong/rotated
    MESSAGE_ENCRYPTION_KEY) apart from legacy pre-encryption plaintext by
    looking at the value alone, but silently returning the raw stored
    value either way lets ciphertext leak straight into the UI with no
    trace in the logs. It now only does that for values that don't look
    like our ciphertext (Fernet tokens are urlsafe-base64); anything that
    looks like a token but fails to decrypt is logged and replaced with a
    placeholder instead of being shown to users.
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
            if value.startswith("gAAAAA"):
                logger.warning(
                    "EncryptedTextField: failed to decrypt a value that looks "
                    "like ciphertext (starts with 'gAAAAA') — likely a "
                    "MESSAGE_ENCRYPTION_KEY mismatch/rotation."
                )
                return UNDECRYPTABLE_PLACEHOLDER
            return value
