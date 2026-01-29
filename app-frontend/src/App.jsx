import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import PublicBlogs from './components/PublicBlogs';
import PublicProfile from './components/PublicProfile';

function App() {
  const [currentPage, setCurrentPage] = useState('public');
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing token on app load
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        const tokenPayload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Date.now() / 1000;
        
        if (tokenPayload.exp > currentTime) {
          setUser(parsedUser);
          setIsAuthenticated(true);
          // Stay on public page - don't auto-redirect to dashboard
          setCurrentPage('public');
        } else {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setCurrentPage('public');
        }
      } catch (error) {
        console.error('Error parsing user data or token:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setCurrentPage('public');
      }
    } else {
      setCurrentPage('public');
    }
    
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem('user', JSON.stringify(userData));
    // After login, go to dashboard
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
    setCurrentPage('public');
  };

  // Navigation functions
  const goToDashboard = () => {
    if (isAuthenticated) {
      setCurrentPage('dashboard');
    } else {
      setCurrentPage('login');
    }
  };

  const goToPublic = () => {
    setCurrentPage('public');
  };

  const goToLogin = () => {
    setCurrentPage('login');
  };

  const goToSignup = () => {
    setCurrentPage('signup');
  };

  const renderPage = () => {
    if (loading) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 flex items-center justify-center">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-lg">Loading...</p>
          </div>
        </div>
      );
    }

    switch(currentPage) {
      case 'public':
        return (
          <PublicBlogs 
            currentUser={user}
            onViewProfile={(userInfo) => {
              setSelectedUserProfile(userInfo);
              setCurrentPage('publicProfile');
            }}
            onLogin={goToLogin}
            onSignup={goToSignup}
            onGoToDashboard={goToDashboard}
          />
        );
      case 'publicProfile':
        return (
          <PublicProfile 
            userInfo={selectedUserProfile}
            onBack={goToPublic}
          />
        );
      case 'login':
        return (
          <Login 
            onLogin={handleLogin} 
            onSwitchToSignup={goToSignup}
            onBack={goToPublic}
          />
        );
      case 'signup':
        return (
          <Signup 
            onLogin={handleLogin}  // Add this for OAuth signup
            onSwitchToLogin={goToLogin}
            onBack={goToPublic}
          />
        );
      case 'dashboard':
        return (
          <Dashboard 
            user={user} 
            onLogout={handleLogout}
            onViewPublic={goToPublic}
          />
        );
      default:
        return (
          <PublicBlogs 
            currentUser={user}
            onViewProfile={(userInfo) => {
              setSelectedUserProfile(userInfo);
              setCurrentPage('publicProfile');
            }}
            onLogin={goToLogin}
            onSignup={goToSignup}
            onGoToDashboard={goToDashboard}
          />
        );
    }
  };

  return (
    <div>
      {renderPage()}
    </div>
  );
}

export default App;