import React, { useState } from 'react';
import BlogList from './BlogList';
import BlogForm from './BlogForm';

function Dashboard({ user, onLogout, onViewPublic }) {
  const [activeTab, setActiveTab] = useState('blogs');
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [refreshBlogs, setRefreshBlogs] = useState(0);

  const handleEditBlog = (blog) => {
    setSelectedBlog(blog);
    setActiveTab('create');
  };

  const handleBlogSaved = () => {
    setSelectedBlog(null);
    setActiveTab('blogs');
    setRefreshBlogs(prev => prev + 1);
  };

  const handleBlogDeleted = () => {
    setRefreshBlogs(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">
              Welcome, {user?.username}! 👋
            </h1>
            <div className="flex items-center space-x-4">
              {onViewPublic && (
                <button
                  onClick={onViewPublic}
                  className="bg-purple-600 hover:bg-purple-700 transition-colors duration-300 px-4 py-2 rounded-lg font-semibold text-white"
                >
                  🌍 View Public Blogs
                </button>
              )}
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 transition-colors duration-300 px-4 py-2 rounded-lg font-semibold text-white"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-1 mb-6 inline-flex">
          <button
            onClick={() => setActiveTab('blogs')}
            className={`px-6 py-2 rounded-lg font-medium transition-all duration-300 ${
              activeTab === 'blogs' 
                ? 'bg-white text-purple-600 shadow-lg' 
                : 'text-white hover:bg-white/10'
            }`}
          >
            📚 My Blogs
          </button>
          <button
            onClick={() => {
              setSelectedBlog(null);
              setActiveTab('create');
            }}
            className={`px-6 py-2 rounded-lg font-medium transition-all duration-300 ${
              activeTab === 'create' 
                ? 'bg-white text-purple-600 shadow-lg' 
                : 'text-white hover:bg-white/10'
            }`}
          >
            ✨ Create Blog
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-2 rounded-lg font-medium transition-all duration-300 ${
              activeTab === 'profile' 
                ? 'bg-white text-purple-600 shadow-lg' 
                : 'text-white hover:bg-white/10'
            }`}
          >
            👤 Profile
          </button>
        </div>

        {/* Content */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-6 text-white min-h-[500px]">
          {activeTab === 'blogs' && (
            <BlogList 
              user={user} 
              onEdit={handleEditBlog} 
              onDelete={handleBlogDeleted}
              refresh={refreshBlogs}
            />
          )}
          
          {activeTab === 'create' && (
            <BlogForm 
              user={user} 
              blog={selectedBlog}
              onSave={handleBlogSaved}
              onCancel={() => {
                setSelectedBlog(null);
                setActiveTab('blogs');
              }}
            />
          )}
          
          {activeTab === 'profile' && (
            <div>
              <h2 className="text-2xl font-bold mb-6">👤 Account Information</h2>
              <div className="space-y-4 text-white/90">
                <div className="bg-white/5 p-4 rounded-lg">
                  <p className="text-sm text-white/70 mb-1">Username</p>
                  <p className="text-lg font-medium">{user?.username}</p>
                </div>
                <div className="bg-white/5 p-4 rounded-lg">
                  <p className="text-sm text-white/70 mb-1">Email</p>
                  <p className="text-lg font-medium">{user?.email}</p>
                </div>
                <div className="bg-white/5 p-4 rounded-lg">
                  <p className="text-sm text-white/70 mb-1">User ID</p>
                  <p className="text-lg font-medium">{user?.id}</p>
                </div>
              </div>
              
              <div className="mt-8 p-4 bg-green-500/20 rounded-lg border border-green-400/20">
                <h3 className="text-lg font-bold mb-2 text-green-300">🎉 Success!</h3>
                <p className="text-green-100">
                  You've successfully built a full-stack blog system with authentication, 
                  CRUD operations, like system, comments (including anonymous), and a modern React frontend!
                </p>
              </div>

              <div className="mt-6 p-4 bg-blue-500/20 rounded-lg border border-blue-400/20">
                <h3 className="text-lg font-bold mb-2 text-blue-300">✨ New Features Available!</h3>
                <ul className="text-blue-100 space-y-1">
                  <li>• ❤️ Like/Unlike system for all posts</li>
                  <li>• 💬 Comment on any post (even as a guest!)</li>
                  <li>• 🌍 Public blog viewing with enhanced interactions</li>
                  <li>• 👥 Anonymous commenting support</li>
                  <li>• 🔄 Real-time like and comment counts</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;