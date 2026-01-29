import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, Reply, Edit, Trash2, Send, User, X } from 'lucide-react';

export default function Comments({ blogId, currentUser, onClose }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [anonymousName, setAnonymousName] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [replyAnonymousName, setReplyAnonymousName] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const modalRef = useRef(null);

  useEffect(() => {
    fetchComments();
  }, [blogId]);

  // Handle clicking outside modal
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };

    // Handle Escape key press
    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [onClose]);

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError('');
      
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blogId}/comments`, {
        headers
      });

      if (response.ok) {
        const data = await response.json();
        setComments(data.comments || []);
        setError('');
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to load comments');
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!currentUser && !anonymousName.trim()) {
      setError('Please enter your name to comment');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const requestBody = {
        content: newComment.trim(),
        parent_id: null
      };

      if (!currentUser) {
        requestBody.username = anonymousName.trim();
      }

      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blogId}/comments`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        setNewComment('');
        setAnonymousName('');
        await fetchComments();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to post comment');
      }
    } catch (error) {
      console.error('Error posting comment:', error);
      setError('Failed to connect to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e, parentId) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    if (!currentUser && !replyAnonymousName.trim()) {
      setError('Please enter your name to reply');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const requestBody = {
        content: replyContent.trim(),
        parent_id: parentId
      };

      if (!currentUser) {
        requestBody.username = replyAnonymousName.trim();
      }

      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blogId}/comments`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        setReplyContent('');
        setReplyAnonymousName('');
        setReplyTo(null);
        await fetchComments();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to post reply');
      }
    } catch (error) {
      console.error('Error posting reply:', error);
      setError('Failed to connect to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditComment = async (commentId) => {
    if (!editContent.trim()) return;

    try {
      setSubmitting(true);
      setError('');
      const token = localStorage.getItem('token');
      const response = await fetch(`http://127.0.0.1:5000/api/comments/${commentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: editContent.trim()
        })
      });

      if (response.ok) {
        setEditingComment(null);
        setEditContent('');
        await fetchComments();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to update comment');
      }
    } catch (error) {
      console.error('Error updating comment:', error);
      setError('Failed to connect to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    try {
      setError('');
      const token = localStorage.getItem('token');
      const response = await fetch(`http://127.0.0.1:5000/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        await fetchComments();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to delete comment');
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      setError('Failed to connect to server');
    }
  };

  const organizeComments = (comments) => {
    const commentMap = {};
    const rootComments = [];

    comments.forEach(comment => {
      commentMap[comment.id] = { ...comment, replies: [] };
    });

    Object.values(commentMap).forEach(comment => {
      if (comment.parent_id) {
        if (commentMap[comment.parent_id]) {
          commentMap[comment.parent_id].replies.push(comment);
        }
      } else {
        rootComments.push(comment);
      }
    });

    return rootComments.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const renderComment = (comment, isReply = false) => (
    <div key={comment.id} className={`${isReply ? 'ml-8 border-l-2 border-purple-400/30 pl-4' : ''} mb-4`}>
      <div className="bg-white/5 rounded-lg p-4 border border-white/10">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              comment.is_anonymous ? 'bg-gray-600' : 'bg-purple-600'
            }`}>
              {comment.is_anonymous ? (
                <User size={16} className="text-white" />
              ) : (
                <span className="text-sm font-semibold text-white">
                  {comment.username?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <span className={`font-medium ${comment.is_anonymous ? 'text-gray-300' : 'text-purple-300'}`}>
                {comment.username}
                {comment.is_anonymous && <span className="text-xs text-gray-400 ml-1">(Guest)</span>}
              </span>
              <span className="text-xs text-white/60 ml-2">{formatDate(comment.created_at)}</span>
            </div>
          </div>
          
          {currentUser && currentUser.id === comment.user_id && !comment.is_anonymous && (
            <div className="flex space-x-2">
              <button
                onClick={() => {
                  setEditingComment(comment.id);
                  setEditContent(comment.content);
                  setReplyTo(null);
                  setReplyContent('');
                  setReplyAnonymousName('');
                }}
                className="text-blue-400 hover:text-blue-300 p-1"
                title="Edit comment"
              >
                <Edit size={16} />
              </button>
              <button
                onClick={() => handleDeleteComment(comment.id)}
                className="text-red-400 hover:text-red-300 p-1"
                title="Delete comment"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {editingComment === comment.id ? (
          <div className="space-y-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-3 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-300 resize-none"
              rows="3"
              placeholder="Edit your comment..."
              maxLength="1000"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => {
                  setEditingComment(null);
                  setEditContent('');
                }}
                className="px-3 py-1 text-sm bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleEditComment(comment.id)}
                disabled={submitting || !editContent.trim()}
                className="px-3 py-1 text-sm bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded transition-colors"
              >
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-white/90 mb-3 leading-relaxed">{comment.content}</p>
            {!isReply && (
              <button
                onClick={() => {
                  setReplyTo(comment.id);
                  setReplyContent('');
                  setReplyAnonymousName('');
                  setEditingComment(null);
                  setEditContent('');
                }}
                className="flex items-center space-x-1 text-purple-400 hover:text-purple-300 text-sm transition-colors"
              >
                <Reply size={14} />
                <span>Reply</span>
              </button>
            )}
          </>
        )}

        {replyTo === comment.id && (
          <form onSubmit={(e) => handleSubmitReply(e, comment.id)} className="mt-4 space-y-3">
            {!currentUser && (
              <input
                type="text"
                value={replyAnonymousName}
                onChange={(e) => setReplyAnonymousName(e.target.value)}
                placeholder="Your name"
                className="w-full p-3 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-300"
                maxLength="80"
              />
            )}
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Write your reply..."
              className="w-full p-3 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-300 resize-none"
              rows="3"
              maxLength="1000"
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setReplyTo(null);
                  setReplyContent('');
                  setReplyAnonymousName('');
                }}
                className="px-3 py-1 text-sm bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !replyContent.trim() || (!currentUser && !replyAnonymousName.trim())}
                className="px-3 py-1 text-sm bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded transition-colors flex items-center space-x-1"
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                )}
                <span>{submitting ? 'Posting...' : 'Reply'}</span>
              </button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-4 space-y-4">
            {comment.replies.map(reply => renderComment(reply, true))}
          </div>
        )}
      </div>
    </div>
  );

  const organizedComments = organizeComments(comments);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
      <div 
        ref={modalRef}
        className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between p-6 border-b border-white/20">
          <div className="flex items-center space-x-2">
            <MessageCircle className="text-white" size={24} />
            <h3 className="text-xl font-bold text-white">Comments ({comments.length})</h3>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-purple-200 hover:bg-white/10 rounded-lg p-2 transition-all"
            title="Close (Esc)"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-96">
          {error && (
            <div className="bg-red-500/20 border border-red-400/20 text-red-100 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
            </div>
          ) : organizedComments.length === 0 ? (
            <div className="text-center py-8 text-white/60">
              <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <p>No comments yet. Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {organizedComments.map(comment => renderComment(comment))}
            </div>
          )}
        </div>

        {/* Comment form */}
        <div className="p-6 border-t border-white/20 bg-gradient-to-br from-blue-700 to-purple-800">
          <form onSubmit={handleSubmitComment} className="space-y-3">
            {!currentUser && (
              <div>
                <input
                  type="text"
                  value={anonymousName}
                  onChange={(e) => setAnonymousName(e.target.value)}
                  placeholder="Your name (required for guest comments)"
                  className="w-full p-3 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-300"
                  maxLength="80"
                />
                <p className="text-xs text-white/60 mt-1">
                  Commenting as a guest. <button 
                    type="button" 
                    className="text-purple-300 hover:text-purple-200 underline"
                    onClick={() => alert('Please use the Login button in the header to sign in')}
                  >
                    Login to comment with your account
                  </button>
                </p>
              </div>
            )}
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={currentUser ? "Share your thoughts..." : "Write your comment..."}
              className="w-full p-3 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-300 resize-none"
              rows="4"
              maxLength="1000"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/60">
                {newComment.length}/1000 characters
              </span>
              <button
                type="submit"
                disabled={!newComment.trim() || submitting || (!currentUser && !anonymousName.trim())}
                className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-4 py-2 rounded-lg transition-colors"
              >
                <Send size={16} />
                <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}