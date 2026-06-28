import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')  # Replace 'backend' with your actual project config folder name if different
django.setup()

from django.db import connection

def patch():
    with connection.cursor() as cursor:
        print("Checking and patching Supabase...")
        
        # 1. Add date_of_birth column to user if it doesn't exist
        try:
            cursor.execute("ALTER TABLE accounts_user ADD COLUMN date_of_birth date NULL;")
            print("Successfully added 'date_of_birth' column to accounts_user.")
        except Exception as e:
            print(f"'date_of_birth' column skipped (might already exist): {e}")
            
        # 2. Create accounts_match table if it doesn't exist
        try:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS accounts_match (
                    id BIGSERIAL PRIMARY KEY,
                    status VARCHAR(20) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL,
                    user_one_id BIGINT NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
                    user_two_id BIGINT NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE
                );
            """)
            print("Successfully checked/created 'accounts_match' table.")
        except Exception as e:
            print(f"Error creating match table: {e}")

if __name__ == '__main__':
    patch()