from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = 'Create missing accounts tables'

    def handle(self, *args, **kwargs):
        sqls = [
            ("accounts_kycdocument", """
                CREATE TABLE IF NOT EXISTS accounts_kycdocument (
                    id bigserial PRIMARY KEY,
                    doc_type varchar(50) NOT NULL,
                    doc_url varchar(200) NOT NULL,
                    side varchar(10) NOT NULL DEFAULT 'front',
                    status varchar(20) NOT NULL DEFAULT 'pending',
                    submitted_at timestamptz NOT NULL DEFAULT NOW(),
                    reviewed_at timestamptz NULL,
                    user_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    reviewed_by_id bigint NULL REFERENCES accounts_user(id) ON DELETE SET NULL
                )
            """),
            ("accounts_fraudflag", """
                CREATE TABLE IF NOT EXISTS accounts_fraudflag (
                    id bigserial PRIMARY KEY,
                    flag_type varchar(30) NOT NULL,
                    detail text NOT NULL,
                    risk_level varchar(10) NOT NULL,
                    auto_actioned boolean NOT NULL DEFAULT FALSE,
                    created_at timestamptz NOT NULL DEFAULT NOW(),
                    user_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    actioned_by_id bigint NULL REFERENCES accounts_user(id) ON DELETE SET NULL
                )
            """),
            ("accounts_report", """
                CREATE TABLE IF NOT EXISTS accounts_report (
                    id bigserial PRIMARY KEY,
                    reason varchar(30) NOT NULL,
                    description text NOT NULL DEFAULT '',
                    status varchar(20) NOT NULL DEFAULT 'open',
                    created_at timestamptz NOT NULL DEFAULT NOW(),
                    reporter_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    reported_user_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    reviewed_by_id bigint NULL REFERENCES accounts_user(id) ON DELETE SET NULL
                )
            """),
            ("accounts_match", """
                CREATE TABLE IF NOT EXISTS accounts_match (
                    id bigserial PRIMARY KEY,
                    status varchar(20) NOT NULL DEFAULT 'pending',
                    created_at timestamptz NOT NULL DEFAULT NOW(),
                    user_one_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    user_two_id bigint NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE
                )
            """),
            ("accounts_auditlog", """
                CREATE TABLE IF NOT EXISTS accounts_auditlog (
                    id bigserial PRIMARY KEY,
                    action varchar(60) NOT NULL,
                    target_id integer NULL,
                    old_value text NOT NULL DEFAULT '',
                    new_value text NOT NULL DEFAULT '',
                    ip_address inet NULL,
                    timestamp timestamptz NOT NULL DEFAULT NOW(),
                    actor_id bigint NULL REFERENCES accounts_user(id) ON DELETE SET NULL
                )
            """),
            ("accounts_rolepermission", """
                CREATE TABLE IF NOT EXISTS accounts_rolepermission (
                    id bigserial PRIMARY KEY,
                    role varchar(20) NOT NULL,
                    permission varchar(100) NOT NULL,
                    UNIQUE (role, permission)
                )
            """),
        ]

        with connection.cursor() as cursor:
            for table_name, sql in sqls:
                try:
                    cursor.execute(sql)
                    self.stdout.write(self.style.SUCCESS(f'OK: {table_name}'))
                except Exception as e:
                    self.stdout.write(self.style.ERROR(f'Error {table_name}: {e}'))