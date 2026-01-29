import React, { useState, useEffect, useRef } from 'react';

export default function BlogForm({ user, blog, onSave, onCancel }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [error, setError] = useState('');
  
  const fileInputRef = useRef(null);

  const isEditing = !!blog;

  useEffect(() => {
    if (blog) {
      setTitle(blog.title);
      setContent(blog.content);
      setImageUrl(blog.image_url || '');
      setImagePreview(blog.image_url || '');
    } else {
      setTitle('');
      setContent('');
      setImageUrl('');
      setImagePreview('');
    }
    setError('');
    setImage(null);
  }, [blog]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Only PNG, JPG, JPEG, GIF, and WEBP are allowed');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setError('File too large. Maximum size is 5MB');
      return;
    }

    setImage(file);
    setError('');

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = async () => {
    if (!image) return;

    setImageLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('image', image);

      const response = await fetch('http://127.0.0.1:5000/api/upload-image', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setImageUrl(data.image_url);
        setImage(null);
        console.log('Image uploaded successfully:', data.image_url);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      setError('Failed to upload image. Make sure backend is running.');
    } finally {
      setImageLoading(false);
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setImageUrl('');
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      setError('Both title and content are required');
      return;
    }

    // Upload image first if there's a new one
    if (image && !imageUrl) {
      setError('Please upload the selected image first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const url = isEditing 
        ? `http://127.0.0.1:5000/api/blogs/${blog.id}`
        : 'http://127.0.0.1:5000/api/blogs';
      
      const method = isEditing ? 'PUT' : 'POST';

      console.log(`${method} request to:`, url);
      console.log('Request data:', { 
        title: title.trim(), 
        content: content.trim(), 
        image_url: imageUrl 
      });

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          image_url: imageUrl
        })
      });

      console.log('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Success response:', data);
        onSave();
      } else {
        const errorData = await response.json();
        console.error('Error response:', errorData);
        setError(errorData.message || `Failed to ${isEditing ? 'update' : 'create'} blog`);
      }
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} blog:`, error);
      setError('Failed to connect to server. Make sure backend is running on http://127.0.0.1:5000');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">
          {isEditing ? '✏️ Edit Blog' : '✨ Create New Blog'}
        </h2>
        <button
          onClick={onCancel}
          className="text-white/70 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-400/20 text-red-100 px-4 py-3 rounded-lg mb-6">
          <p className="font-semibold">Error</p>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title Input */}
        <div>
          <label className="block text-sm font-medium text-white/90 mb-2">
            Blog Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all"
            placeholder="Enter an engaging title for your blog..."
            maxLength="200"
            required
          />
          <p className="text-xs text-white/50 mt-1">
            {title.length}/200 characters
          </p>
        </div>

        {/* Image Upload Section */}
        <div>
          <label className="block text-sm font-medium text-white/90 mb-2">
            Blog Image (Optional)
          </label>
          
          {/* Image Preview */}
          {imagePreview && (
            <div className="mb-4">
              <div className="relative inline-block">
                <img 
                  src={imagePreview} 
                  alt="Preview" 
                  className="max-w-full h-48 object-cover rounded-lg border border-white/20"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* File Input */}
          <div className="flex items-center space-x-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="image-upload"
            />
            <label
              htmlFor="image-upload"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white cursor-pointer transition-colors flex items-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Choose Image</span>
            </label>

            {image && !imageUrl && (
              <button
                type="button"
                onClick={handleImageUpload}
                disabled={imageLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
              >
                {imageLoading && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                <span>{imageLoading ? 'Uploading...' : 'Upload Image'}</span>
              </button>
            )}
          </div>

          <p className="text-xs text-white/50 mt-1">
            Supports PNG, JPG, JPEG, GIF, and WEBP. Maximum size: 5MB
          </p>
        </div>

        {/* Content Textarea */}
        <div>
          <label className="block text-sm font-medium text-white/90 mb-2">
            Blog Content *
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all resize-y"
            placeholder="Share your thoughts, stories, or insights..."
            required
          />
          <p className="text-xs text-white/50 mt-1">
            {content.length} characters
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors"
            disabled={loading || imageLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || imageLoading || !title.trim() || !content.trim() || (image && !imageUrl)}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
          >
            {loading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            <span>
              {loading 
                ? (isEditing ? 'Updating...' : 'Creating...') 
                : (isEditing ? 'Update Blog' : 'Create Blog')
              }
            </span>
          </button>
        </div>
      </form>

      {/* Preview Section */}
      {(title.trim() || content.trim() || imagePreview) && (
        <div className="mt-8 pt-8 border-t border-white/10">
          <h3 className="text-lg font-semibold mb-4 text-white/90">👀 Preview</h3>
          <div className="bg-white/5 rounded-lg p-6 border border-white/10">
            {imagePreview && (
              <img 
                src={imagePreview} 
                alt="Blog preview" 
                className="w-full h-64 object-cover rounded-lg mb-4"
              />
            )}
            <h4 className="text-xl font-bold text-white mb-2">
              {title || 'Your Blog Title'}
            </h4>
            <p className="text-sm text-white/60 mb-4">
              By {user?.username} • {new Date().toLocaleDateString()}
            </p>
            <div className="text-white/80 leading-relaxed whitespace-pre-wrap">
              {content || 'Your blog content will appear here...'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}