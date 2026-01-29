import React, { useState, useEffect } from 'react';
import BlogCard from './BlogCard';
import Comments from './Comments';

function PublicBlogs({ onViewProfile, onLogin, onSignup, currentUser, onGoToDashboard }) {
  const [blogs, setBlogs] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedBlogForComments, setSelectedBlogForComments] = useState(null);
  const [selectedBlogForDetails, setSelectedBlogForDetails] = useState(null);

  useEffect(() => {
    fetchRecentBlogs();
  }, [currentUser]); // Refetch when user login state changes

  const fetchRecentBlogs = async () => {
    try {
      setLoading(true);
      setError('');

      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://127.0.0.1:5000/api/blogs', {
        headers
      });

      if (response.ok) {
        const data = await response.json();
        setBlogs(data);
      } else {
        throw new Error('Failed to fetch blogs');
      }
    } catch (err) {
      console.error('Error fetching public blogs:', err);
      setError('Failed to load recent posts. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewComments = (blog) => {
    setSelectedBlogForComments(blog);
  };

  const handleViewDetails = (blog) => {
    setSelectedBlogForDetails(blog);
  };

  const handleCloseComments = () => {
    setSelectedBlogForComments(null);
    // Refresh the blog data to get updated comment counts
    fetchRecentBlogs();
  };

  const handleCloseDetails = () => {
    setSelectedBlogForDetails(null);
  };

  const BlogDetailModal = ({ blog, onClose }) => (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-40">
      <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 rounded-xl border border-white/20 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-white/10">
          <h2 className="text-2xl font-bold text-white">📖 Blog Details</h2>
          <button
            onClick={onClose}
            className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            title="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Blog Image */}
          {blog.image_url && (
            <div className="w-full">
              <img 
                src={blog.image_url} 
                alt={blog.title}
                className="w-full max-h-96 object-cover rounded-lg border border-white/20"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Title and Meta */}
          <div>
            <h1 className="text-3xl font-bold text-white mb-4 leading-tight">
              {blog.title}
            </h1>
            <div className="flex items-center space-x-6 text-white/60 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-sm font-semibold text-white">
                    {blog.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span>By {blog.username}</span>
              </div>
              <div className="flex items-center space-x-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{new Date(blog.created_at).toLocaleDateString()}</span>
              </div>
              {blog.updated_at !== blog.created_at && (
                <div className="flex items-center space-x-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Updated {new Date(blog.updated_at).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-invert max-w-none">
            <div className="text-white/90 leading-relaxed text-lg whitespace-pre-wrap">
              {blog.content}
            </div>
          </div>

          {/* Interaction Section */}
          <div className="flex items-center space-x-4 pt-6 border-t border-white/10">
            <div className="flex items-center space-x-2 text-white/70">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span>{blog.likes_count || 0} likes</span>
            </div>
            <div className="flex items-center space-x-2 text-white/70">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span>{blog.comments_count || 0} comments</span>
            </div>
            <button
              onClick={() => handleViewComments(blog)}
              className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white transition-colors"
            >
              View Comments
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Blog Site</h1>
            <div className="space-x-4">
              {currentUser ? (
                <div className="flex items-center space-x-4">
                  <span className="text-white/80">Welcome, {currentUser.username}!</span>
                  {/* FIXED: Proper dashboard button */}
                  <button
                    onClick={onGoToDashboard}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white font-medium transition-colors"
                  >
                    Dashboard
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={onLogin}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    onClick={onSignup}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-white transition-colors"
                  >
                    Signup
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-white">Recent Posts</h2>
          <div className="text-white/70 text-sm">
            {currentUser ? '❤️ You can now like and comment on posts!' : '👋 Login to like posts and comment'}
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-6 text-white">
          {error && (
            <div className="bg-red-500/20 border border-red-400/20 text-red-100 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              <span className="ml-3 text-lg">Loading recent posts...</span>
            </div>
          ) : blogs.length === 0 && !error ? (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold mb-2">No posts yet</h3>
              <p className="text-white/70 mb-6">
                Be the first to share your thoughts with the world!
              </p>
              {!currentUser && (
                <button
                  onClick={onSignup}
                  className="bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-lg font-semibold transition-colors"
                >
                  Sign Up to Create Posts
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {blogs.map((blog) => (
                <BlogCard
                  key={blog.id}
                  blog={blog}
                  user={currentUser}
                  isPublic={true}
                  showActions={false}
                  onViewComments={handleViewComments}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          )}
        </div>

        {/* Profile Links Section */}
        {blogs.length > 0 && (
          <div className="mt-8 bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">✨ Featured Authors</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...new Map(blogs.map(blog => [blog.user_id, blog])).values()]
                .slice(0, 8)
                .map((blog) => (
                <button
                  key={blog.user_id}
                  onClick={() => onViewProfile({ user_id: blog.user_id, username: blog.username })}
                  className="bg-white/5 hover:bg-white/10 p-3 rounded-lg transition-colors text-left"
                >
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-sm font-semibold text-white">
                        {blog.username?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="text-purple-300 font-medium">{blog.username}</div>
                      <div className="text-xs text-white/60">View Profile →</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Comments Modal */}
      {selectedBlogForComments && (
        <Comments
          blogId={selectedBlogForComments.id}
          currentUser={currentUser}
          onClose={handleCloseComments}
        />
      )}

      {/* Blog Details Modal */}
      {selectedBlogForDetails && (
        <BlogDetailModal
          blog={selectedBlogForDetails}
          onClose={handleCloseDetails}
        />
      )}
    </div>
  );
}

export default PublicBlogs;