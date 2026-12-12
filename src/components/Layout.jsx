import React from 'react';
import Sidebar from './Sidebar';
import MiniTracker from './MiniTracker';

const Layout = ({ children }) => {
  return (
    <div className="app-container">
      <Sidebar />
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100vh', minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        <MiniTracker />
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
