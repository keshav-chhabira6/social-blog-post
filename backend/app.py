from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
import hashlib
import jwt
import datetime
import os
import uuid
from functools import wraps
from werkzeug.utils import secure_filename
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text
from dotenv import load_dotenv
import pytz
import requests
from authlib.integrations.flask_client import OAuth
from urllib.parse import urlencode

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

CORS(app, 
     origins=['http://localhost:5173', 'http://127.0.0.1:5173'], 
     supports_credentials=True,
     methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
     allow_headers=['Content-Type', 'Authorization'])

# Configuration
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL') or \
    'postgresql://username:password@localhost/blog_db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Image upload configuration
UPLOAD_FOLDER = 'Uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Initialize extensions
db = SQLAlchemy(app)
migrate = Migrate(app, db)
oauth = OAuth(app)

# Create uploads directory if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# OAuth configuration
google = oauth.register(
    name='google',
    client_id=os.environ.get('GOOGLE_CLIENT_ID'),
    client_secret=os.environ.get('GOOGLE_CLIENT_SECRET'),
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)

github = oauth.register(
    name='github',
    client_id=os.environ.get('GITHUB_CLIENT_ID'),
    client_secret=os.environ.get('GITHUB_CLIENT_SECRET'),
    access_token_url='https://github.com/login/oauth/access_token',
    access_token_params=None,
    authorize_url='https://github.com/login/oauth/authorize',
    authorize_params=None,
    api_base_url='https://api.github.com/',
    client_kwargs={'scope': 'user:email'}
)

# Models
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=True)  # Nullable for OAuth users
    avatar_url = db.Column(db.String(500))  # For storing OAuth profile pictures
    
    # OAuth fields
    oauth_provider = db.Column(db.String(20))  # 'google', 'github', or null for regular users
    oauth_id = db.Column(db.String(100))  # Provider-specific user ID
    
    created_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC))
    
    blogs = db.relationship('Blog', backref='author', lazy=True, cascade='all, delete-orphan')
    comments = db.relationship('Comment', backref='author', lazy=True, cascade='all, delete-orphan')
    likes = db.relationship('Like', backref='user', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<User {self.username}>'

class Blog(db.Model):
    __tablename__ = 'blogs'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.String(500))
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC), onupdate=lambda: datetime.datetime.now(pytz.UTC))
    
    comments = db.relationship('Comment', backref='blog', lazy=True, cascade='all, delete-orphan')
    likes = db.relationship('Like', backref='blog', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Blog {self.title}>'
    
    def to_dict(self, current_user_id=None):
        # Get likes count
        likes_count = len(self.likes)
        
        # Check if current user liked this blog
        user_liked = False
        if current_user_id:
            user_liked = any(like.user_id == current_user_id for like in self.likes)
        
        # Get comments count
        comments_count = len(self.comments)
        
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'image_url': self.image_url,
            'user_id': self.user_id,
            'username': self.author.username,
            'author_avatar': self.author.avatar_url,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'likes_count': likes_count,
            'user_liked': user_liked,
            'comments_count': comments_count
        }

class Comment(db.Model):
    __tablename__ = 'comments'
    
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    blog_id = db.Column(db.Integer, db.ForeignKey('blogs.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # Allow anonymous comments
    username = db.Column(db.String(80), nullable=True)  # For anonymous users
    parent_id = db.Column(db.Integer, db.ForeignKey('comments.id'))
    is_anonymous = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC), onupdate=lambda: datetime.datetime.now(pytz.UTC))
    
    replies = db.relationship('Comment', backref=db.backref('parent', remote_side=[id]), lazy=True)
    
    def __repr__(self):
        return f'<Comment {self.id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'content': self.content,
            'blog_id': self.blog_id,
            'user_id': self.user_id,
            'username': self.author.username if self.author else self.username,
            'author_avatar': self.author.avatar_url if self.author else None,
            'is_anonymous': self.is_anonymous,
            'parent_id': self.parent_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'replies': [reply.to_dict() for reply in self.replies]
        }

class Like(db.Model):
    __tablename__ = 'likes'
    
    id = db.Column(db.Integer, primary_key=True)
    blog_id = db.Column(db.Integer, db.ForeignKey('blogs.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.datetime.now(pytz.UTC))
    
    # Ensure one user can only like a blog once
    __table_args__ = (db.UniqueConstraint('blog_id', 'user_id', name='unique_blog_user_like'),)
    
    def __repr__(self):
        return f'<Like user:{self.user_id} blog:{self.blog_id}>'

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def init_db():
    try:
        with app.app_context():
            db.create_all()
            print("✅ Database tables created successfully")
    except Exception as e:
        print(f"❌ Database initialization error: {str(e)}")
        import traceback
        traceback.print_exc()

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        
        try:
            if token.startswith('Bearer '):
                token = token[7:]
            
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user_id = data['user_id']
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Token is invalid'}), 401
        
        return f(current_user_id, *args, **kwargs)
    
    return decorated

def optional_token_required(f):
    """Decorator that allows both authenticated and anonymous users"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        current_user_id = None
        
        if token:
            try:
                if token.startswith('Bearer '):
                    token = token[7:]
                
                data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
                current_user_id = data['user_id']
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
                # Token is invalid, but we allow the request to continue as anonymous
                pass
        
        return f(current_user_id, *args, **kwargs)
    
    return decorated

# Helper function to create user from OAuth data
def create_or_get_oauth_user(email, username, provider, oauth_id, avatar_url=None):
    """Create or get user from OAuth provider data"""
    try:
        # First check if user exists with this OAuth provider and ID
        user = User.query.filter_by(oauth_provider=provider, oauth_id=oauth_id).first()
        
        if user:
            # Update user info in case it changed
            if avatar_url:
                user.avatar_url = avatar_url
            db.session.commit()
            return user
        
        # Check if user exists with same email
        existing_user = User.query.filter_by(email=email).first()
        
        if existing_user:
            if existing_user.oauth_provider and existing_user.oauth_provider != provider:
                # User exists with different OAuth provider
                return None
            elif existing_user.oauth_provider is None:
                # Regular user exists, link OAuth account
                existing_user.oauth_provider = provider
                existing_user.oauth_id = oauth_id
                if avatar_url:
                    existing_user.avatar_url = avatar_url
                db.session.commit()
                return existing_user
        
        # Create new user
        # Make username unique if it already exists
        original_username = username
        counter = 1
        while User.query.filter_by(username=username).first():
            username = f"{original_username}_{counter}"
            counter += 1
        
        new_user = User(
            username=username,
            email=email,
            oauth_provider=provider,
            oauth_id=oauth_id,
            avatar_url=avatar_url,
            password=None  # No password for OAuth users
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        return new_user
        
    except Exception as e:
        db.session.rollback()
        print(f"OAuth user creation error: {str(e)}")
        return None

# Serve uploaded images
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/')
def home():
    return jsonify({'message': 'Flask Blog API with OAuth is running!'}), 200

@app.route('/api/test', methods=['GET'])
def test():
    return jsonify({
        'message': 'API is working!',
        'timestamp': datetime.datetime.now(pytz.UTC).isoformat()
    }), 200

# OAuth Routes
@app.route('/api/auth/google')
def google_login():
    """Initiate Google OAuth login"""
    try:
        redirect_uri = f"{request.host_url}api/auth/google/callback"
        return google.authorize_redirect(redirect_uri)
    except Exception as e:
        print(f"Google OAuth initiation error: {str(e)}")
        return jsonify({'message': 'Failed to initiate Google login'}), 500

@app.route('/api/auth/google/callback')
def google_callback():
    """Handle Google OAuth callback"""
    try:
        token = google.authorize_access_token()
        user_info = token.get('userinfo')
        
        if not user_info:
            return jsonify({'message': 'Failed to get user info from Google'}), 400
        
        email = user_info.get('email')
        name = user_info.get('name')
        google_id = user_info.get('sub')
        avatar_url = user_info.get('picture')
        
        if not email or not google_id:
            return jsonify({'message': 'Invalid user data from Google'}), 400
        
        # Create username from name or email
        username = name.replace(' ', '_').lower() if name else email.split('@')[0]
        
        user = create_or_get_oauth_user(email, username, 'google', google_id, avatar_url)
        
        if not user:
            return jsonify({'message': 'Failed to create or retrieve user'}), 500
        
        # Create JWT token
        jwt_token = jwt.encode({
            'user_id': user.id,
            'username': user.username,
            'exp': datetime.datetime.now(pytz.UTC) + datetime.timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        # Return HTML that communicates with parent window
        frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173')
        
        return f"""
        <html>
        <body>
        <script>
            try {{
                if (window.opener) {{
                    window.opener.postMessage({{
                        'success': true,
                        'token': '{jwt_token}',
                        'user': {{
                            'id': {user.id},
                            'username': '{user.username}',
                            'email': '{user.email}',
                            'avatar_url': '{user.avatar_url or ''}'
                        }}
                    }}, '{frontend_url}');
                }}
                window.close();
            }} catch (e) {{
                console.error('Error communicating with parent:', e);
                document.body.innerHTML = '<h3>Login successful! You can close this window.</h3>';
            }}
        </script>
        <h3>Login successful! This window should close automatically...</h3>
        </body>
        </html>
        """
        
    except Exception as e:
        print(f"Google OAuth callback error: {str(e)}")
        import traceback
        traceback.print_exc()
        frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173')
        return f"""
        <html>
        <body>
        <script>
            if (window.opener) {{
                window.opener.postMessage({{
                    'success': false,
                    'error': 'Authentication failed'
                }}, '{frontend_url}');
            }}
            window.close();
        </script>
        <h3>Authentication failed. Please try again.</h3>
        </body>
        </html>
        """

@app.route('/api/auth/github')
def github_login():
    """Initiate GitHub OAuth login"""
    try:
        redirect_uri = f"{request.host_url}api/auth/github/callback"
        return github.authorize_redirect(redirect_uri)
    except Exception as e:
        print(f"GitHub OAuth initiation error: {str(e)}")
        return jsonify({'message': 'Failed to initiate GitHub login'}), 500

@app.route('/api/auth/github/callback')
def github_callback():
    """Handle GitHub OAuth callback"""
    try:
        token = github.authorize_access_token()
        
        # Get user info from GitHub API
        headers = {'Authorization': f"token {token['access_token']}"}
        
        # Get basic user info
        user_response = requests.get('https://api.github.com/user', headers=headers)
        user_info = user_response.json()
        
        # Get user email (GitHub email might be private)
        email_response = requests.get('https://api.github.com/user/emails', headers=headers)
        emails = email_response.json()
        
        # Find primary email
        primary_email = None
        for email_obj in emails:
            if email_obj.get('primary'):
                primary_email = email_obj.get('email')
                break
        
        if not primary_email and emails:
            primary_email = emails[0].get('email')
        
        github_id = str(user_info.get('id'))
        username = user_info.get('login')
        name = user_info.get('name') or username
        avatar_url = user_info.get('avatar_url')
        
        if not primary_email or not github_id:
            return jsonify({'message': 'Failed to get required user data from GitHub'}), 400
        
        user = create_or_get_oauth_user(primary_email, username, 'github', github_id, avatar_url)
        
        if not user:
            return jsonify({'message': 'Failed to create or retrieve user'}), 500
        
        # Create JWT token
        jwt_token = jwt.encode({
            'user_id': user.id,
            'username': user.username,
            'exp': datetime.datetime.now(pytz.UTC) + datetime.timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        # Return HTML that communicates with parent window
        frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173')
        
        return f"""
        <html>
        <body>
        <script>
            try {{
                if (window.opener) {{
                    window.opener.postMessage({{
                        'success': true,
                        'token': '{jwt_token}',
                        'user': {{
                            'id': {user.id},
                            'username': '{user.username}',
                            'email': '{user.email}',
                            'avatar_url': '{user.avatar_url or ''}'
                        }}
                    }}, '{frontend_url}');
                }}
                window.close();
            }} catch (e) {{
                console.error('Error communicating with parent:', e);
                document.body.innerHTML = '<h3>Login successful! You can close this window.</h3>';
            }}
        </script>
        <h3>Login successful! This window should close automatically...</h3>
        </body>
        </html>
        """
        
    except Exception as e:
        print(f"GitHub OAuth callback error: {str(e)}")
        import traceback
        traceback.print_exc()
        frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173')
        return f"""
        <html>
        <body>
        <script>
            if (window.opener) {{
                window.opener.postMessage({{
                    'success': false,
                    'error': 'Authentication failed'
                }}, '{frontend_url}');
            }}
            window.close();
        </script>
        <h3>Authentication failed. Please try again.</h3>
        </body>
        </html>
        """

@app.route('/api/signup', methods=['POST'])
def signup():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
            
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        if not all([username, email, password]):
            return jsonify({'message': 'All fields are required'}), 400
        
        if len(password) < 6:
            return jsonify({'message': 'Password must be at least 6 characters'}), 400
        
        existing_user = User.query.filter((User.username == username) | (User.email == email)).first()
        
        if existing_user:
            return jsonify({'message': 'Username or email already exists'}), 400
        
        new_user = User(
            username=username,
            email=email,
            password=hash_password(password),
            oauth_provider=None,
            oauth_id=None
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({'message': 'User created successfully'}), 201
        
    except IntegrityError:
        db.session.rollback()
        return jsonify({'message': 'Username or email already exists'}), 400
    except Exception as e:
        db.session.rollback()
        print(f"Signup error: {str(e)}") 
        return jsonify({'message': 'An error occurred'}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
            
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        if not username or not password:
            return jsonify({'message': 'Username and password are required'}), 400
        
        user = User.query.filter_by(username=username, password=hash_password(password)).first()
        
        if user:
            token = jwt.encode({
                'user_id': user.id,
                'username': user.username,
                'exp': datetime.datetime.now(pytz.UTC) + datetime.timedelta(hours=24)
            }, app.config['SECRET_KEY'], algorithm='HS256')
            
            return jsonify({
                'message': 'Login successful',
                'token': token,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'avatar_url': user.avatar_url
                }
            }), 200
        else:
            return jsonify({'message': 'Invalid username or password'}), 401
            
    except Exception as e:
        print(f"Login error: {str(e)}") 
        return jsonify({'message': 'An error occurred'}), 500

@app.route('/api/profile', methods=['GET'])
@token_required
def get_profile(current_user_id):
    try:
        user = User.query.get(current_user_id)
        
        if user:
            return jsonify({
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'avatar_url': user.avatar_url,
                    'oauth_provider': user.oauth_provider,
                    'created_at': user.created_at.isoformat() if user.created_at else None
                }
            }), 200
        else:
            return jsonify({'message': 'User not found'}), 404
            
    except Exception as e:
        print(f"Profile error: {str(e)}")  
        return jsonify({'message': 'An error occurred'}), 500

@app.route('/api/verify-token', methods=['POST'])
@token_required
def verify_token(current_user_id):
    return jsonify({'message': 'Token is valid', 'user_id': current_user_id}), 200

@app.route('/api/upload-image', methods=['POST'])
@token_required
def upload_image(current_user_id):
    try:
        if 'image' not in request.files:
            return jsonify({'message': 'No image file provided'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'message': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'message': 'Invalid file type. Only PNG, JPG, JPEG, GIF, and WEBP are allowed'}), 400
        
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            return jsonify({'message': 'File too large. Maximum size is 5MB'}), 400
        
        filename = secure_filename(file.filename)
        name, ext = os.path.splitext(filename)
        unique_filename = f"{uuid.uuid4().hex[:8]}_{name}{ext}"
        
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        file.save(file_path)
        
        image_url = f"http://127.0.0.1:5000/uploads/{unique_filename}"
        
        return jsonify({
            'message': 'Image uploaded successfully',
            'image_url': image_url,
            'filename': unique_filename
        }), 201
        
    except Exception as e:
        print(f"Image upload error: {str(e)}")
        return jsonify({'message': 'Failed to upload image'}), 500

@app.route('/api/blogs', methods=['GET', 'POST'])
@optional_token_required
def blogs(current_user_id):
    if request.method == 'POST':
        if not current_user_id:
            return jsonify({'message': 'Authentication required to create blogs'}), 401
        return create_blog_handler(current_user_id)
    
    return get_blogs_handler(current_user_id)

def get_blogs_handler(current_user_id=None):
    try:
        print("Fetching all blogs")
        blogs = Blog.query.join(User).order_by(Blog.created_at.desc()).all()
        blog_list = [blog.to_dict(current_user_id) for blog in blogs]
        print(f"Found {len(blog_list)} blogs")
        return jsonify(blog_list), 200
        
    except Exception as e:
        print(f"Blog fetch error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'message': 'Could not fetch blogs'}), 500

def create_blog_handler(current_user_id):
    try:
        data = request.get_json()
        print(f"Creating blog for user_id: {current_user_id}")
        print(f"Request data: {data}")
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
        
        title = data.get('title', '').strip()
        content = data.get('content', '').strip()
        image_url = data.get('image_url', '').strip()
        
        print(f"Title: {title}")
        print(f"Content length: {len(content)}")
        print(f"Image URL: {image_url}")
        
        if not title or not content:
            return jsonify({'message': 'Title and content are required'}), 400
        
        if len(title) > 200:
            return jsonify({'message': 'Title must be less than 200 characters'}), 400
        
        new_blog = Blog(
            title=title,
            content=content,
            image_url=image_url if image_url else None,
            user_id=current_user_id
        )
        
        db.session.add(new_blog)
        db.session.commit()
        
        print(f"Blog created with ID: {new_blog.id}")
        
        return jsonify({
            'message': 'Blog created successfully',
            'blog': new_blog.to_dict(current_user_id)
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"Blog creation error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'message': 'Could not create blog'}), 500

@app.route('/api/blogs/user/<int:user_id>', methods=['GET'])
@optional_token_required
def get_user_blogs(current_user_id, user_id):
    try:
        print(f"Fetching blogs for user_id: {user_id}")
        blogs = Blog.query.filter_by(user_id=user_id).join(User).order_by(Blog.created_at.desc()).all()
        blog_list = [blog.to_dict(current_user_id) for blog in blogs]
        print(f"Found {len(blog_list)} blogs")
        return jsonify(blog_list), 200
    except Exception as e:
        print(f"User blog fetch error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'message': 'Could not fetch user blogs'}), 500

@app.route('/api/blogs/<int:blog_id>', methods=['GET', 'PUT', 'DELETE'])
@optional_token_required
def blog_detail(current_user_id, blog_id):
    if request.method == 'GET':
        return get_blog_handler(current_user_id, blog_id)
    elif request.method == 'PUT':
        if not current_user_id:
            return jsonify({'message': 'Authentication required'}), 401
        return update_blog_handler(current_user_id, blog_id)
    elif request.method == 'DELETE':
        if not current_user_id:
            return jsonify({'message': 'Authentication required'}), 401
        return delete_blog_handler(current_user_id, blog_id)

def get_blog_handler(current_user_id, blog_id):
    try:
        blog = Blog.query.get(blog_id)
        
        if not blog:
            return jsonify({'message': 'Blog not found'}), 404
        
        return jsonify({'blog': blog.to_dict(current_user_id)}), 200
        
    except Exception as e:
        print(f"Blog fetch error: {str(e)}")
        return jsonify({'message': 'Could not fetch blog'}), 500

def update_blog_handler(current_user_id, blog_id):
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
        
        title = data.get('title', '').strip()
        content = data.get('content', '').strip()
        image_url = data.get('image_url', '').strip()
        
        if not title or not content:
            return jsonify({'message': 'Title and content are required'}), 400
        
        if len(title) > 200:
            return jsonify({'message': 'Title must be less than 200 characters'}), 400
        
        blog = Blog.query.filter_by(id=blog_id, user_id=current_user_id).first()
        
        if not blog:
            return jsonify({'message': 'Blog not found or unauthorized'}), 404
        
        blog.title = title
        blog.content = content
        blog.image_url = image_url if image_url else None
        blog.updated_at = datetime.datetime.now(pytz.UTC)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Blog updated successfully',
            'blog': blog.to_dict(current_user_id)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Blog update error: {str(e)}")
        return jsonify({'message': 'Could not update blog'}), 500

def delete_blog_handler(current_user_id, blog_id):
    try:
        blog = Blog.query.filter_by(id=blog_id, user_id=current_user_id).first()
        
        if not blog:
            return jsonify({'message': 'Blog not found or unauthorized'}), 404
        
        db.session.delete(blog)
        db.session.commit()
        
        return jsonify({'message': 'Blog deleted successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Blog deletion error: {str(e)}")
        return jsonify({'message': 'Could not delete blog'}), 500

# LIKE SYSTEM ENDPOINTS
@app.route('/api/blogs/<int:blog_id>/like', methods=['POST', 'DELETE'])
@token_required
def handle_like(current_user_id, blog_id):
    try:
        blog = Blog.query.get(blog_id)
        if not blog:
            return jsonify({'message': 'Blog not found'}), 404
        
        existing_like = Like.query.filter_by(blog_id=blog_id, user_id=current_user_id).first()
        
        if request.method == 'POST':
            # Like the blog
            if existing_like:
                return jsonify({'message': 'Blog already liked'}), 400
            
            new_like = Like(blog_id=blog_id, user_id=current_user_id)
            db.session.add(new_like)
            db.session.commit()
            
            likes_count = Like.query.filter_by(blog_id=blog_id).count()
            
            return jsonify({
                'message': 'Blog liked successfully',
                'likes_count': likes_count,
                'user_liked': True
            }), 201
            
        elif request.method == 'DELETE':
            # Unlike the blog
            if not existing_like:
                return jsonify({'message': 'Blog not liked yet'}), 400
            
            db.session.delete(existing_like)
            db.session.commit()
            
            likes_count = Like.query.filter_by(blog_id=blog_id).count()
            
            return jsonify({
                'message': 'Blog unliked successfully',
                'likes_count': likes_count,
                'user_liked': False
            }), 200
            
    except Exception as e:
        db.session.rollback()
        print(f"Like handling error: {str(e)}")
        return jsonify({'message': 'Could not process like'}), 500

# COMMENT SYSTEM ENDPOINTS
@app.route('/api/blogs/<int:blog_id>/comments', methods=['GET', 'POST'])
@optional_token_required
def blog_comments(current_user_id, blog_id):
    if request.method == 'GET':
        return get_comments_handler(blog_id)
    elif request.method == 'POST':
        return create_comment_handler(current_user_id, blog_id)

def get_comments_handler(blog_id):
    try:
        comments = Comment.query.filter_by(blog_id=blog_id, parent_id=None).order_by(Comment.created_at.asc()).all()
        comment_list = [comment.to_dict() for comment in comments]
        return jsonify({'comments': comment_list}), 200
    except Exception as e:
        print(f"Comments fetch error: {str(e)}")
        return jsonify({'message': 'Could not fetch comments'}), 500

def create_comment_handler(current_user_id, blog_id):
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
        
        content = data.get('content', '').strip()
        parent_id = data.get('parent_id')
        username = data.get('username', '').strip()  # For anonymous users
        
        if not content:
            return jsonify({'message': 'Comment content is required'}), 400
        
        if len(content) > 1000:
            return jsonify({'message': 'Comment must be less than 1000 characters'}), 400
        
        blog_exists = Blog.query.get(blog_id)
        if not blog_exists:
            return jsonify({'message': 'Blog not found'}), 404
        
        if parent_id:
            parent_exists = Comment.query.filter_by(id=parent_id, blog_id=blog_id).first()
            if not parent_exists:
                return jsonify({'message': 'Parent comment not found'}), 404
        
        # Determine if this is an anonymous comment
        is_anonymous = current_user_id is None
        
        if is_anonymous and not username:
            return jsonify({'message': 'Username is required for anonymous comments'}), 400
        
        new_comment = Comment(
            content=content,
            blog_id=blog_id,
            user_id=current_user_id,
            username=username if is_anonymous else None,
            parent_id=parent_id,
            is_anonymous=is_anonymous
        )
        
        db.session.add(new_comment)
        db.session.commit()
        
        return jsonify({
            'message': 'Comment created successfully',
            'comment': new_comment.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        print(f"Comment creation error: {str(e)}")
        return jsonify({'message': 'Could not create comment'}), 500

@app.route('/api/comments/<int:comment_id>', methods=['PUT', 'DELETE'])
@optional_token_required
def comment_detail(current_user_id, comment_id):
    if request.method == 'PUT':
        if not current_user_id:
            return jsonify({'message': 'Authentication required to edit comments'}), 401
        return update_comment_handler(current_user_id, comment_id)
    elif request.method == 'DELETE':
        return delete_comment_handler(current_user_id, comment_id)

def update_comment_handler(current_user_id, comment_id):
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'message': 'No data provided'}), 400
        
        content = data.get('content', '').strip()
        
        if not content:
            return jsonify({'message': 'Comment content is required'}), 400
        
        if len(content) > 1000:
            return jsonify({'message': 'Comment must be less than 1000 characters'}), 400
        
        comment = Comment.query.filter_by(id=comment_id, user_id=current_user_id).first()
        
        if not comment:
            return jsonify({'message': 'Comment not found or unauthorized'}), 404
        
        comment.content = content
        comment.updated_at = datetime.datetime.now(pytz.UTC)
        db.session.commit()
        
        return jsonify({
            'message': 'Comment updated successfully',
            'comment': comment.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        print(f"Comment update error: {str(e)}")
        return jsonify({'message': 'Could not update comment'}), 500

def delete_comment_handler(current_user_id, comment_id):
    try:
        comment = Comment.query.get(comment_id)
        
        if not comment:
            return jsonify({'message': 'Comment not found'}), 404
        
        # Allow users to delete their own comments, or allow anonymous deletion with confirmation
        if not current_user_id:
            # Anonymous user trying to delete - we could implement a different logic here
            # For now, we'll deny anonymous deletion for security
            return jsonify({'message': 'Authentication required to delete comments'}), 401
        
        if comment.user_id != current_user_id:
            return jsonify({'message': 'Unauthorized to delete this comment'}), 403
        
        db.session.delete(comment)
        db.session.commit()
        
        return jsonify({'message': 'Comment deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        print(f"Comment deletion error: {str(e)}")
        return jsonify({'message': 'Could not delete comment'}), 500

@app.route('/api/blogs/stats', methods=['GET'])
@token_required
def get_blog_stats(current_user_id):
    try:
        total_blogs = Blog.query.filter_by(user_id=current_user_id).count()
        seven_days_ago = datetime.datetime.now(pytz.UTC) - datetime.timedelta(days=7)
        recent_blogs = Blog.query.filter(
            Blog.user_id == current_user_id,
            Blog.created_at >= seven_days_ago
        ).count()
        total_comments = Comment.query.filter_by(user_id=current_user_id).count()
        total_likes_received = db.session.query(Like).join(Blog).filter(Blog.user_id == current_user_id).count()
        
        return jsonify({
            'stats': {
                'total_blogs': total_blogs,
                'recent_blogs': recent_blogs,
                'total_comments': total_comments,
                'total_likes_received': total_likes_received
            }
        }), 200
    except Exception as e:
        print(f"Blog stats error: {str(e)}")
        return jsonify({'message': 'Could not fetch blog statistics'}), 500

if __name__ == '__main__':
    init_db()
    print("🚀 Starting Flask server...")
    print("🗄️ Database initialized with SQLAlchemy models")
    print("🌐 Server running on http://127.0.0.1:5000")
    print("🔗 CORS enabled for http://localhost:5173 and http://127.0.0.1:5173")
    print("🖼️ Image uploads enabled in /Uploads directory")
    print("🔐 OAuth enabled for Google and GitHub")
    print("\n📋 Available API Endpoints:")
    print("   Authentication:")
    print("   - POST /api/signup")
    print("   - POST /api/login")
    print("   - GET /api/profile")
    print("   - POST /api/verify-token")
    print("   - GET /api/auth/google (OAuth)")
    print("   - GET /api/auth/google/callback")
    print("   - GET /api/auth/github (OAuth)")
    print("   - GET /api/auth/github/callback")
    print("\n   Blog Management:")
    print("   - GET /api/blogs (get all blogs, public)")
    print("   - POST /api/blogs (create blog)")
    print("   - GET /api/blogs/<id> (get specific blog)")
    print("   - PUT /api/blogs/<id> (update blog)")
    print("   - DELETE /api/blogs/<id> (delete blog)")
    print("   - GET /api/blogs/user/<user_id> (get user blogs, public)")
    print("   - GET /api/blogs/stats (blog statistics)")
    print("\n   Like System:")
    print("   - POST /api/blogs/<id>/like (like a blog)")
    print("   - DELETE /api/blogs/<id>/like (unlike a blog)")
    print("\n   Image Upload:")
    print("   - POST /api/upload-image (upload image)")
    print("   - GET /uploads/<filename> (serve uploaded images)")
    print("\n   Comments System:")
    print("   - GET /api/blogs/<id>/comments (get blog comments, public)")
    print("   - POST /api/blogs/<id>/comments (create comment, public + authenticated)")
    print("   - PUT /api/comments/<id> (update comment, authenticated only)")
    print("   - DELETE /api/comments/<id> (delete comment, authenticated only)")
    app.run(debug=True, port=5000)