import React, { useState } from 'react';
import { Menu, Search, Bell, User, LogOut, ChevronDown, CheckCircle, Globe, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Header = ({ onToggleSidebar, title = 'Dashboard' }) => {
  const { user, logout } = useAuth();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const getAvatarUrl = (photo) => {
    if (!photo) return null;
    if (photo.startsWith('data:') || photo.startsWith('http://') || photo.startsWith('https://')) {
      return photo;
    }
    const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '') || 'http://localhost:5000';
    return `${baseUrl}${photo.startsWith('/') ? '' : '/'}${photo}`;
  };

  const userPhoto = getAvatarUrl(user?.profilePicture || user?.profilePhoto);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-white border-b border-gray-200 shadow-sm">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-gray-500 rounded-lg lg:hidden hover:bg-gray-100 focus:outline-none"
        >
          <Menu size={22} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-800 leading-tight">{title}</h1>
          <p className="text-xs text-gray-400 hidden sm:block">ChemSepT Operations & Management</p>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Search employees, tasks, inventory, reports..."
            className="w-full py-2 pl-10 pr-4 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#163B67] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Right: Actions & User Info */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Company Official Website Link */}
        <a
          href="https://www.chemsept.in"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50/80 hover:bg-blue-100/90 text-[#0a192f] border border-blue-200/80 rounded-xl text-xs font-bold transition shadow-xs group"
          title="Visit Official ChemSepT Website (www.chemsept.in)"
        >
          <Globe size={14} className="text-blue-600 group-hover:rotate-12 transition-transform" />
          <span>www.chemsept.in</span>
          <ExternalLink size={11} className="text-blue-400" />
        </a>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(!notificationOpen)}
            className="relative p-2 text-gray-500 rounded-full hover:bg-gray-100 focus:outline-none"
          >
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
          </button>

          {notificationOpen && (
            <div className="absolute right-0 w-80 mt-2 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
              <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800">Notifications</span>
                <span className="text-xs bg-blue-100 text-[#163B67] px-2 py-0.5 rounded-full font-medium">3 New</span>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-gray-50">
                <div className="p-3 hover:bg-gray-50 transition cursor-pointer flex space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-gray-800">Leave Request Approved</p>
                    <p className="text-[11px] text-gray-500">Rajesh Sharma approved John's leave.</p>
                  </div>
                </div>
                <div className="p-3 hover:bg-gray-50 transition cursor-pointer flex space-x-3">
                  <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-[10px] font-bold">!</div>
                  <div>
                    <p className="text-xs font-medium text-gray-800">Low Stock Alert</p>
                    <p className="text-[11px] text-gray-500">Chemical Solvent A-12 is below reorder level.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center space-x-3 focus:outline-none p-1 rounded-lg hover:bg-gray-50"
          >
            {userPhoto && !imgError ? (
              <img
                src={userPhoto}
                alt={user?.name || 'User Avatar'}
                onError={() => setImgError(true)}
                className="w-9 h-9 rounded-full object-cover shadow border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#163B67] text-white flex items-center justify-center font-semibold text-sm shadow shrink-0">
                {user?.name ? user.name[0].toUpperCase() : 'C'}
              </div>
            )}
            <div className="hidden text-left md:block">
              <span className="block text-sm font-medium text-gray-800 leading-none">
                {user?.name || 'Chemsept Admin HR'}
              </span>
              <span className="text-[11px] text-gray-500 capitalize">
                {user?.role || 'Admin HR'}
              </span>
            </div>
            <ChevronDown size={14} className="text-gray-400 hidden md:block" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 w-48 mt-2 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
              <div className="px-4 py-2 border-b border-gray-100 md:hidden">
                <p className="text-sm font-medium text-gray-800">{user?.name || 'Chemsept Admin HR'}</p>
                <p className="text-xs text-gray-500">{user?.role || 'Admin HR'}</p>
              </div>
              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  window.location.href = '/settings';
                }}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <User size={16} className="mr-2 text-gray-500" />
                Profile Settings
              </button>
              <button
                onClick={logout}
                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 border-t border-gray-50"
              >
                <LogOut size={16} className="mr-2 text-red-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
