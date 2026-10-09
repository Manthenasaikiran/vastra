import React from "react";
import Navbar from "./Navbar";

interface LayoutProps {
  children: React.ReactNode;
  showNavbar?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, showNavbar = true }) => {
  return (
    <div className="app-shell">
      {showNavbar && <Navbar />}
      <main className={showNavbar ? "app-main" : "app-main app-main-full"}>
        {children}
      </main>
    </div>
  );
};

export default Layout;
