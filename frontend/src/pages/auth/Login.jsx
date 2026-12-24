import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, KeyRound, Check, X, ArrowRight, Sparkles, Trees, Building2, Globe, ExternalLink } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import logoImg from '../../assets/chemlogo1-removebg-preview.png';
import factoryImg from '../../assets/chemfactory.jpeg';
import greenTreeImg from '../../assets/green-tree.jpg';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    }
  });

  const [showPassword, setShowPassword] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      const result = await login(data.email, data.password, data.rememberMe);

      if (result.success) {
        toast.success(`Welcome back, ${result.user.name}!`);
        setTimeout(() => {
          // Dynamic redirection based on user's authenticated role
          navigate(result.targetDashboard || '/dashboard');
        }, 300);
      } else {
        toast.error(result.message || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Authentication failed.');
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error('Please enter your registered email address.');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail });
      toast.success(res.data?.message || 'Password reset link sent to your email.');
      setResetSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process password reset request.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between font-sans selection:bg-blue-600 selection:text-white">
      <Toaster position="top-right" />

      {/* Main Container */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="max-w-5xl w-full bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
          
          {/* Left Hero Column: Factory Image & Brand (5 Cols on LG) */}
          <div className="lg:col-span-5 relative bg-[#071324] text-white flex flex-col justify-between p-8 overflow-hidden">
            {/* Background Factory Image with Gradient Overlay */}
            <div className="absolute inset-0 z-0">
              <img
                src={factoryImg}
                alt="ChemSepT Chemical Plant"
                className="w-full h-full object-cover object-center filter brightness-90 contrast-105 scale-105 hover:scale-110 transition-transform duration-1000 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071324] via-[#071324]/75 to-[#071324]/40" />
            </div>

            {/* Top Left Corner: Logo & Branding */}
            <div className="relative z-10 flex items-center space-x-3.5">
              <div className="w-14 h-14 bg-white rounded-2xl shadow-xl p-1.5 flex items-center justify-center shrink-0 border border-white/90">
                <img
                  src={logoImg}
                  alt="ChemSepT Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="leading-tight">
                <span className="font-extrabold text-xl tracking-wider text-white">
                  Chem<span className="text-cyan-400">SepT</span>
                </span>
                <p className="text-[11px] text-cyan-200 uppercase tracking-widest font-bold">
                  Engineering Solutions
                </p>
              </div>
            </div>

            {/* Bottom Hero Info: Facility & Plant Info */}
            <div className="relative z-10 pt-20">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-cyan-300 text-xs font-semibold mb-3">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>MIDC Chakan Industrial Plant</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
                Precision Chemical Separation & Mass Transfer
              </h2>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Fractional Distillation Columns, Reactor Bays, Gas Scrubbers & Industrial Chemical Processing.
              </p>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                <span>ISO 9001:2015 Certified</span>
                <span>Pune, Maharashtra</span>
              </div>
            </div>
          </div>

          {/* Right Column: Sleek Login Form (7 Cols on LG) */}
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center bg-white relative">
            <div className="max-w-md w-full mx-auto">

              {/* Top Bar with Official Website Link */}
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
                <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Portal Login</span>
                </div>
                <a
                  href="https://www.chemsept.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50/90 hover:bg-blue-100 text-[#0a192f] border border-blue-200/80 text-xs font-bold transition shadow-xs group"
                  title="Visit Official ChemSepT Website (www.chemsept.in)"
                >
                  <Globe size={13} className="text-blue-600 group-hover:rotate-12 transition-transform" />
                  <span>www.chemsept.in</span>
                  <ExternalLink size={11} className="text-blue-500" />
                </a>
              </div>
              
              {/* Form Header */}
              <div className="mb-6">
                <div className="inline-flex items-center space-x-2 text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-lg mb-2">
                  <ShieldCheck size={14} />
                  <span>Enterprise Single Sign-On</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Sign in to Portal
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your official email address and password to access your role dashboard.
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Official Work Email
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail size={18} />
                    </span>
                    <input
                      type="email"
                      {...register('email', { required: 'Please enter your registered email' })}
                      placeholder="name@chemsept.in"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0a192f] focus:bg-white transition"
                    />
                  </div>
                  {errors.email && (
                    <span className="text-xs text-rose-500 mt-1 block font-medium">{errors.email.message}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={18} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('password', { required: 'Please enter your password' })}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0a192f] focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password && (
                    <span className="text-xs text-rose-500 mt-1 block font-medium">{errors.password.message}</span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center text-slate-600 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('rememberMe')}
                      className="rounded text-[#0a192f] focus:ring-[#0a192f] mr-2 cursor-pointer w-4 h-4"
                    />
                    Remember credentials
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail('');
                      setResetSent(false);
                      setForgotModalOpen(true);
                    }}
                    className="text-blue-700 font-semibold hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-[#0a192f] hover:bg-[#112a45] text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50 mt-2 cursor-pointer"
                >
                  <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Portal'}</span>
                  {!isSubmitting && <ArrowRight size={16} />}
                </button>
              </form>

              {/* Tree Image & Green Sustainability Card below login form */}
              <div className="mt-6 p-3 bg-gradient-to-r from-emerald-50/90 via-teal-50/60 to-white rounded-2xl border border-emerald-200/70 shadow-sm flex items-center justify-between gap-3">
                <div className="flex-1 pr-1">
                  <div className="flex items-center space-x-1.5 mb-1">
                    <span className="p-1 rounded-md bg-emerald-100 text-emerald-700">
                      <Trees size={14} className="text-emerald-700" />
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                      Sustainable Engineering
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800/85 leading-snug">
                    Zero-effluent plant systems, clean mass transfer & eco-friendly chemical operations.
                  </p>
                  <a
                    href="https://www.chemsept.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-950 mt-1.5 underline decoration-emerald-300"
                  >
                    <span>Visit www.chemsept.in</span>
                    <ExternalLink size={10} />
                  </a>
                </div>
                <div className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden shadow-md border-2 border-emerald-200 bg-white">
                  <img
                    src={greenTreeImg}
                    alt="ChemSepT Green Environment Tree"
                    className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-500"
                  />
                </div>
              </div>

              {/* Bottom Security Note */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center space-x-1">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>256-Bit SSL Encrypted Portal</span>
                </span>
                <span>ChemSepT Security Policy</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Beautiful Footer with Natural Tree / Eco Compliance Theme */}
      <footer className="w-full bg-white border-t border-slate-200/80 py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          
          {/* Left: Beautiful Eco / Tree Compliance Tag */}
          <div className="flex items-center space-x-2 text-slate-600">
            <span className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg flex items-center justify-center">
              <Trees size={16} className="text-emerald-600" />
            </span>
            <span className="font-semibold text-slate-700">
              Clean Chemical Engineering • ISO 14001 Environmental & Safety Compliant
            </span>
          </div>

          {/* Right: Copyright & Legal */}
          <div className="flex items-center space-x-4 text-[11px] text-slate-400">
            <span>© 2026 ChemSepT Engineering Solutions Pvt. Ltd.</span>
            <span>•</span>
            <span className="text-slate-600 font-medium">All Rights Reserved</span>
          </div>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setForgotModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl">
                <KeyRound size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Reset Account Password</h3>
                <p className="text-xs text-slate-500">ChemSepT Single Sign-On Recovery</p>
              </div>
            </div>

            {resetSent ? (
              <div className="py-4 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check size={24} />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Recovery Instructions Dispatched</h4>
                <p className="text-xs text-slate-600">
                  If an account exists with <span className="font-semibold text-slate-800">{forgotEmail}</span>, instructions have been generated with an expiring security token.
                </p>
                <button
                  type="button"
                  onClick={() => setForgotModalOpen(false)}
                  className="mt-4 px-5 py-2.5 bg-[#0a192f] text-white text-xs font-semibold rounded-xl hover:bg-[#112a45]"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <p className="text-xs text-slate-600">
                  Enter your registered work email. We will generate a secure one-time password reset token valid for 15 minutes.
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Your Official Email
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="user@chemsept.in"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0a192f] focus:bg-white"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2.5 bg-[#0a192f] text-white text-xs font-semibold rounded-xl hover:bg-[#112a45] disabled:opacity-50"
                  >
                    {forgotLoading ? 'Processing...' : 'Send Recovery Token'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
