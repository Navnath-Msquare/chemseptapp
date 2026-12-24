import React from 'react';
import { NavLink } from 'react-router-dom';
import logoImg from '../../assets/chemlogo1-removebg-preview.png';
import { useAuth } from '../../context/AuthContext';
import { getNavigationForRole } from '../../config/navigationConfig';
import { X, Globe, ExternalLink } from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { roleSlug, isOwner } = useAuth();
  const menuGroups = getNavigationForRole(roleSlug, isOwner);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-[#0a192f] text-slate-100 transition-transform duration-300 ease-in-out lg:translate-x-0 border-r border-slate-800/80 shadow-xl ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-20 px-5 bg-[#071324] border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white rounded-xl shadow-md p-1.5 flex items-center justify-center shrink-0 border border-slate-200/80">
              <img
                src={logoImg}
                alt="ChemSepT Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg tracking-wider text-white">
                Chem<span className="text-cyan-400">SepT</span>
              </span>
              <p className="text-[10px] text-cyan-200/80 uppercase tracking-widest font-semibold">
                Multi-Role ERP
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-md text-slate-400 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
          {menuGroups.map((group, groupIdx) => (
            <div key={groupIdx}>
              <h3 className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => {
                        if (window.innerWidth < 1024) setIsOpen(false);
                      }}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md font-semibold'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      <div className="flex items-center truncate">
                        <Icon className="w-4 h-4 mr-3 shrink-0 text-slate-400 group-hover:text-white" />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            item.badge === 'View Only'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Status Tag & Official Website Link */}
        <div className="p-3 border-t border-slate-800 bg-[#071324] space-y-2 shrink-0">
          <a
            href="https://www.chemsept.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition border border-slate-700/60 text-xs font-semibold group"
            title="Open ChemSepT Official Website"
          >
            <div className="flex items-center space-x-2">
              <Globe size={14} className="text-cyan-400 group-hover:rotate-12 transition-transform" />
              <span>www.chemsept.in</span>
            </div>
            <ExternalLink size={12} className="text-slate-400 group-hover:text-cyan-300" />
          </a>
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-0.5">
            <div>
              <p className="font-semibold text-white text-[11px]">ChemSepT Plant</p>
              <p className="text-[10px] text-cyan-300">RBAC Secured • Active</p>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Online
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
