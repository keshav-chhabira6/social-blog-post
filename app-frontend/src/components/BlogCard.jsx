import React, { useState } from 'react';
import { FiCalendar, FiEdit, FiTrash2, FiMessageCircle, FiHeart, FiEye } from 'react-icons/fi';

export default function BlogCard({ 
  blog, 
  onEdit, 
  onDelete, 
  onViewComments, 
  onViewDetails,
  onViewBlog, // NEW: Added for compatibility
  user, 
  showActions = true, 
  isPublic = false 
}) {
  const [blogData, setBlogData] = useState(blog);
  const [isLiking, setIsLiking] = useState(false);

  const truncateContent = (content, maxLength = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const handleLike = async () => {
    if (!user) {
      alert('Please login to like posts!');
      return;
    }

    if (isLiking) return;

    setIsLiking(true);
    
    try {
      const token = localStorage.getItem('token');
      const method = blogData.user_liked ? 'DELETE' : 'POST';
      
      const response = await fetch(`http://127.0.0.1:5000/api/blogs/${blogData.id}/like`, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setBlogData(prev => ({
          ...prev,
          likes_count: data.likes_count,
          user_liked: data.user_liked
        }));
      } else {
        const errorData = await response.json();
        console.error('Like error:', errorData);
        alert(errorData.message || 'Failed to update like status');
      }
    } catch (error) {
      console.error('Like error:', error);
      alert('Failed to connect to server');
    } finally {
      setIsLiking(false);
    }
  };

  // Handle view details - use onViewBlog if provided, otherwise onViewDetails
  const handleViewDetails = () => {
    if (onViewBlog) {
      onViewBlog(blogData);
    } else if (onViewDetails) {
      onViewDetails(blogData);
    }
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20 hover:border-white/30 transition-all duration-300 group">
      {/* Blog Image - Click to view full blog */}
      {blogData.image_url && (
        <div 
          className="mb-4 rounded-lg overflow-hidden cursor-pointer"
          onClick={handleViewDetails}
        >
          <img 
            src={blogData.image_url} 
            alt={blogData.title}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}
      
      <div className="space-y-4">
        <div>
          {/* Title - Click to view full blog */}
          <h3 
            className="text-xl font-bold text-white mb-2 group-hover:text-purple-200 transition-colors cursor-pointer"
            onClick={handleViewDetails}
          >
            {blogData.title}
          </h3>
          <p className="text-white/80 leading-relaxed">
            {truncateContent(blogData.content)}
          </p>
        </div>

        <div className="flex items-center justify-between text-sm text-white/60">
          <div className="flex items-center space-x-2">
            <FiCalendar size={16} />
            <span>{new Date(blogData.created_at).toLocaleDateString()}</span>
          </div>
          {blogData.updated_at && blogData.updated_at !== blogData.created_at && (
            <span className="text-xs bg-purple-500/20 px-2 py-1 rounded">
              Updated {new Date(blogData.updated_at).toLocaleDateString()}
            </span>
          )}
        </div>

        {/* Interaction Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center space-x-3">
            {/* Like Button */}
            <button
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                blogData.user_liked 
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' 
                  : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-red-400'
              } ${isLiking ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <FiHeart 
                size={18} 
                className={blogData.user_liked ? 'fill-current' : ''}
              />
              <span className="font-medium">
                {blogData.likes_count || 0}
              </span>
            </button>
            
            {/* Comments Button - Opens comments modal directly */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onViewComments) {
                  onViewComments(blogData);
                }
              }}
              className="flex items-center space-x-2 px-3 py-2 bg-white/10 text-white/70 hover:bg-white/20 hover:text-blue-400 rounded-lg transition-all duration-200"
              title="View and add comments"
            >
              <FiMessageCircle size={18} />
              <span className="font-medium">
                {blogData.comments_count || blogData.comment_count || 0}
              </span>
            </button>
          </div>

          {/* Action buttons for blog owner */}
          {showActions && user && user.id === blogData.user_id && (
            <div className="flex space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(blogData);
                }}
                className="p-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 hover:text-blue-300 rounded-lg transition-all duration-200"
                title="Edit blog"
              >
                <FiEdit size={16} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(blogData.id);
                }}
                className="p-2 bg-red-600/20 text-red-400 hover:bg-red-600/30 hover:text-red-300 rounded-lg transition-all duration-200"
                title="Delete blog"
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Author info for public view */}
        {isPublic && blogData.username && (
          <div className="flex items-center justify-between text-sm text-white/60 pt-2 border-t border-white/10">
            <span>By <span className="text-purple-300 font-medium">{blogData.username}</span></span>
            <button
              onClick={() => onViewComments && onViewComments({ user_id: blogData.user_id, username: blogData.username })}
              className="flex items-center space-x-1 text-purple-400 hover:text-purple-300 transition-colors"
            >
              <FiEye size={14} />
              <span>View Profile</span>
            </button>
          </div>
        )}

        {/* Read More Button */}
        {blogData.content.length > 150 && (
          <div className="pt-2">
            <button
              onClick={handleViewDetails}
              className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors flex items-center space-x-1"
            >
              <span>Read full blog</span>
              <span>→</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}