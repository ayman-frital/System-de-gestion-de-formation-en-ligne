import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function MainLayout({ children }) {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar isHomePage={isHome} />
      <main className="flex-1 overflow-x-hidden">
        {isHome ? (children ?? <Outlet />) : (
          <div className="container mx-auto px-4 py-8 sm:px-6 sm:py-10">
            {children ?? <Outlet />}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

