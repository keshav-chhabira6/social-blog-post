import React, { useState, useEffect } from 'react';
import BlogCard from './BlogCard';
import BlogDetail from './BlogDetail';
import Comments from './Comments';

export default function BlogList({ user, onEdit, onDelete, refresh }) {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [showComments, setShowComments] = useState(false); // New state for comments modal
  const [commentsBlog, setCommentsBlog] = useState(null); // Track which blog's comments to show

  useEffect(() => {
    fetchBlogs();
  }, [refresh, user]);

  const fetchBlogs = async () => {
    if (!user || !user.id) {
      setError('User information not available');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      console.log('Fetching blogs for user:', user.id);
      console.log('Token:', token ? 'Present' : 'Missing');
      
      const response = await fetch(`http://127.0.0.1:5000/api/blogs/user/${user.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Fetched user blogs:', data);
        
        if (Array.isArray(data)) {
          setBlogs(data);
        } else if (data.blogs && Array.isArray(data.blogs)) {
          setBlogs(data.blogs);
        } else {
          setBlogs([]);
        }
        
        setError('');
      } else {
        const errorData = await response.json();
        console.error('Error response:', errorData);
        setError(errorData.message || 'Failed to fetch your blogs');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      setError('Failed to connect to server. Make sure backend is running on http://127.0.0.1:5000');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (blogId) => {
    if (!window.confirm('Are you sure you want to delete this blog?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blogId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setBlogs(blogs.filter(blog => blog.id !== blogId));
        onDelete();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to delete blog');
      }
    } catch (error) {
      console.error('Error deleting blog:', error);
      setError('Failed to delete blog');
    }
  };

  // NEW: Handler to open comments directly
  const handleViewComments = (blog) => {
    setCommentsBlog(blog);
    setShowComments(true);
  };

  // Handler to open full blog details
  const handleViewBlog = (blog) => {
    setSelectedBlog(blog);
  };

  const handleCloseModal = () => {
    setSelectedBlog(null);
  };

  const handleCloseComments = () => {
    setShowComments(false);
    setCommentsBlog(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
        <span className="ml-3 text-lg">Loading your blogs...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-500/20 border border-red-400/20 text-red-100 px-4 py-3 rounded-lg">
          <p className="font-semibold">Error</p>
          <p>{error}</p>
        </div>
        <button 
          onClick={fetchBlogs}
          className="mt-4 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">📝 My Blogs</h2>
        <div className="text-white/70">
          <span>{blogs.length} {blogs.length === 1 ? 'blog' : 'blogs'}</span>
          <span className="ml-4 text-sm bg-blue-500/20 px-2 py-1 rounded">
            User ID: {user?.id}
          </span>
        </div>
      </div>

      {blogs.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-semibold mb-2">No blogs yet</h3>
          <p className="text-white/70 mb-6">
            Start sharing your thoughts with the world!
          </p>
          <button
            onClick={() => onEdit(null)}
            className="bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            Create Your First Blog
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {blogs.map(blog => (
            <BlogCard
              key={blog.id}
              blog={blog}
              onEdit={onEdit}
              onDelete={handleDelete}
              onViewComments={() => handleViewComments(blog)} // Opens comments directly
              onViewBlog={() => handleViewBlog(blog)} // NEW: Opens full blog details
            />
          ))}
        </div>
      )}

      {/* Render BlogDetail modal if a blog is selected */}
      {selectedBlog && (
        <BlogDetail
          blog={selectedBlog}
          user={user}
          onClose={handleCloseModal}
          onEdit={onEdit}
          onDelete={() => {
            handleDelete(selectedBlog.id);
            handleCloseModal();
          }}
        />
      )}

      {/* Render Comments modal directly if comments are opened */}
      {showComments && commentsBlog && (
        <Comments
          blogId={commentsBlog.id}
          currentUser={user}
          onClose={handleCloseComments}
        />
      )}
    </div>
  );
}