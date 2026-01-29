import React, { useState, useEffect } from 'react';
import Comments from './Comments';

export default function BlogDetail({ blog, user, onClose, onEdit, onDelete, openCommentsDirectly = false }) {
  const [currentBlog, setCurrentBlog] = useState(blog);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showComments, setShowComments] = useState(openCommentsDirectly); // Open comments if requested

  useEffect(() => {
    if (blog?.id) {
      fetchBlogDetails();
    }
  }, [blog?.id]);

  // Auto-open comments if requested
  useEffect(() => {
    if (openCommentsDirectly) {
      setShowComments(true);
    }
  }, [openCommentsDirectly]);

  const fetchBlogDetails = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blog.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentBlog(data.blog);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to load blog details');
      }
    } catch (error) {
      console.error('Error fetching blog details:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this blog? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${currentBlog.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        onDelete(currentBlog.id);
        onClose();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to delete blog');
      }
    } catch (error) {
      console.error('Error deleting blog:', error);
      setError('Failed to connect to server');
    }
  };

  if (!currentBlog) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 rounded-xl border border-white/20 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex justify-between items-center p-6 border-b border-white/10">
            <h2 className="text-2xl font-bold text-white">📖 Blog Details</h2>
            <div className="flex space-x-2">
              {/* Comments Button in Header */}
              <button
                onClick={() => setShowComments(true)}
                className="flex items-center space-x-1 p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                title="View comments"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span className="text-sm">Comments</span>
              </button>
              <button
                onClick={() => onEdit(currentBlog)}
                className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                title="Edit blog"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={handleDelete}
                className="p-2 text-white/60 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                title="Delete blog"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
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
          </div>

          {error && (
            <div className="bg-red-500/20 border-b border-red-400/20 text-red-100 px-6 py-3">
              <p>{error}</p>
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
              </div>
            ) : (
              <div className="p-6 space-y-8">
                {/* Blog Content */}
                <article className="space-y-6">
                  {/* Blog Image */}
                  {currentBlog.image_url && (
                    <div className="w-full">
                      <img 
                        src={currentBlog.image_url} 
                        alt={currentBlog.title}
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
                      {currentBlog.title}
                    </h1>
                    <div className="flex items-center space-x-6 text-white/60 text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                          <span className="text-sm font-semibold text-white">
                            {user?.username?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span>By {user?.username}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatDate(currentBlog.created_at)}</span>
                      </div>
                      {currentBlog.updated_at !== currentBlog.created_at && (
                        <div className="flex items-center space-x-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span>Updated {formatDate(currentBlog.updated_at)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="prose prose-invert max-w-none">
                    <div className="text-white/90 leading-relaxed text-lg whitespace-pre-wrap">
                      {currentBlog.content}
                    </div>
                  </div>
                </article>

                {/* Divider */}
                <div className="border-t border-white/10 pt-6">
                  {/* Comments Button - More Prominent */}
                  <button
                    onClick={() => setShowComments(true)}
                    className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-4 rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02]"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <span className="text-lg font-semibold">View & Add Comments</span>
                    <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
                      {currentBlog.comment_count || 0}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comments Modal */}
      {showComments && (
        <Comments 
          blogId={currentBlog.id} 
          currentUser={user}
          onClose={() => setShowComments(false)}
        />
      )}
    </>
  );
}