import React from 'react';

function Navbar({ isAuthenticated, user, onLogout, onGoToDashboard, onViewPublic }) {
  return (
    <nav style={{
      background: 'rgba(255, 255, 255, 0.1)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
      padding: '15px 0'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h1 style={{color: 'white', fontSize: '24px', fontWeight: 'bold'}}>
            BlogApp
          </h1>
          
          {/* Navigation Links */}
          <div style={{ display: 'flex', gap: '15px' }}>
            <button
              onClick={onViewPublic}
              style={{
                background: 'transparent',
                color: 'rgba(255, 255, 255, 0.8)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '16px',
                padding: '5px 10px',
                borderRadius: '6px',
                transition: 'color 0.2s'
              }}
              onMouseOver={(e) => e.target.style.color = 'white'}
              onMouseOut={(e) => e.target.style.color = 'rgba(255, 255, 255, 0.8)'}
            >
              Public Blogs
            </button>
            
            {isAuthenticated && (
              <button
                onClick={onGoToDashboard}
                style={{
                  background: 'transparent',
                  color: 'rgba(255, 255, 255, 0.8)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '16px',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  transition: 'color 0.2s'
                }}
                onMouseOver={(e) => e.target.style.color = 'white'}
                onMouseOut={(e) => e.target.style.color = 'rgba(255, 255, 255, 0.8)'}
              >
                Dashboard
              </button>
            )}
          </div>
        </div>
        
        {isAuthenticated && user ? (
          <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* User Avatar */}
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={`${user.username}'s avatar`}
                  style={{
                    width: '35px',
                    height: '35px',
                    borderRadius: '50%',
                    border: '2px solid rgba(255, 255, 255, 0.3)',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{
                  width: '35px',
                  height: '35px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  color: 'white'
                }}>
                  {user.username ? user.username.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <span style={{color: 'white', fontSize: '14px', fontWeight: '500'}}>
                  {user.username}
                </span>
                {user.oauth_provider && (
                  <span style={{
                    color: 'rgba(255, 255, 255, 0.6)', 
                    fontSize: '12px',
                    textTransform: 'capitalize'
                  }}>
                    via {user.oauth_provider}
                  </span>
                )}
              </div>
            </div>
            
            <button
              onClick={onLogout}
              style={{
                background: '#f44336',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#d32f2f'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#f44336'}
            >
              Logout
            </button>
          </div>
        ) : (
          <div style={{display: 'flex', gap: '10px'}}>
            <button
              onClick={() => window.location.href = '#login'}
              style={{
                background: 'transparent',
                color: 'rgba(255, 255, 255, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                e.target.style.color = 'white';
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = 'transparent';
                e.target.style.color = 'rgba(255, 255, 255, 0.8)';
              }}
            >
              Login
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;