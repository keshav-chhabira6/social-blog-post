"""
Migration script to add OAuth fields to existing User table
Run this script to update your database schema for OAuth support
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL') or \
    'postgresql://username:password@localhost/blog_db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

def migrate_oauth_fields():
    """Add OAuth fields to existing users table"""
    try:
        with app.app_context():
            # Check if columns already exist
            inspector = db.inspect(db.engine)
            columns = [column['name'] for column in inspector.get_columns('users')]
            
            migrations_needed = []
            
            if 'avatar_url' not in columns:
                migrations_needed.append("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500);")
            
            if 'oauth_provider' not in columns:
                migrations_needed.append("ALTER TABLE users ADD COLUMN oauth_provider VARCHAR(20);")
            
            if 'oauth_id' not in columns:
                migrations_needed.append("ALTER TABLE users ADD COLUMN oauth_id VARCHAR(100);")
            
            # Make password nullable for OAuth users
            if 'password' in columns:
                migrations_needed.append("ALTER TABLE users ALTER COLUMN password DROP NOT NULL;")
            
            if migrations_needed:
                print("Running database migrations...")
                for migration in migrations_needed:
                    print(f"Executing: {migration}")
                    db.session.execute(text(migration))
                
                db.session.commit()
                print("✅ Database migration completed successfully!")
                print("\nNew fields added:")
                print("   - avatar_url: Store OAuth profile pictures")
                print("   - oauth_provider: Track OAuth provider (google/github)")
                print("   - oauth_id: Store provider-specific user ID")
                print("   - password: Now nullable for OAuth users")
            else:
                print("✅ Database is already up to date!")
                
    except Exception as e:
        print(f"❌ Migration error: {str(e)}")
        db.session.rollback()
        import traceback
        traceback.print_exc()

if __name__ == '__main__':
    print("🔄 Starting OAuth database migration...")
    migrate_oauth_fields()
    print("🏁 Migration process completed!")