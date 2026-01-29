import React, { useState, useEffect } from 'react';

function PublicProfile({ userInfo, onBack }) {
  const [blogs, setBlogs] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userInfo) return;
    async function fetchUserBlogs(attempt = 1, maxAttempts = 3) {
      try {
        setLoading(true);
        const response = await fetch(`http://127.0.0.1:5000/api/blogs/user/${userInfo.user_id}`, {  // Fixed URL
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        if (!response.ok) {
          if (response.status === 401 && attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            return fetchUserBlogs(attempt + 1, maxAttempts);
          }
          throw new Error(`HTTP ${response.status}: Failed to fetch user blogs`);
        }
        const data = await response.json();
        setBlogs(data);
        setError('');
      } catch (err) {
        console.error('Error fetching user blogs:', err);
        setError('Failed to load user posts. Please try again later.');
      } finally {
        setLoading(false);
      }
    }
    fetchUserBlogs();
  }, [userInfo]);

  if (!userInfo) {
    return <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 flex items-center justify-center text-white">No user selected.</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600">
      <div className="bg-white/10 backdrop-blur-md shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Profile: {userInfo.username}</h1>
            <button
              onClick={onBack}
              className="text-white hover:text-purple-300 transition-colors"
            >
              Back to Recent Posts
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-6 text-white">
          <h2 className="text-2xl font-bold mb-6">Posts by {userInfo.username}</h2>
          {loading && (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
            </div>
          )}
          {error && !loading && (
            <div className="bg-red-500/20 border border-red-400/20 text-red-100 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}
          {!loading && blogs.length === 0 && !error ? (
            <p className="text-white/70">This user has no posts yet.</p>
          ) : (
            !loading &&
            blogs.map((blog) => (
              <div key={blog.id} className="mb-8 border-b border-white/20 pb-6 last:mb-0 last:border-b-0">
                <h3 className="text-xl font-bold mb-2">{blog.title}</h3>
                <p className="text-white/80 mb-4">{blog.content}</p>
                <div className="flex items-center text-sm text-white/70">
                  <span>{new Date(blog.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default PublicProfile;