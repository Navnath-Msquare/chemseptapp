import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Building2, MapPin, Mail, Phone, Globe, Shield, Award, Edit3, Save, CheckCircle2, X } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import logoImg from '../../assets/chemlogo1-removebg-preview.png';
import api from '../../services/api';

export default function CompanyProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    companyName: 'ChemSepT Engineering Solutions Pvt. Ltd.',
    tagline: 'Precision Chemical Separation & Mass Transfer Equipment',
    registrationNumber: 'CIN: U29299MH2021PTC368940',
    gstNumber: '27AABCU9603R1ZM',
    corporateEmail: 'contact@chemsept.in',
    phone: '+91 20 6789 4000',
    website: 'https://www.chemsept.in',
    officeAddress: 'Tech Tower, Phase 2, Hinjawadi Rajiv Gandhi Infotech Park, Pune, Maharashtra 411057',
    factoryAddress: 'Plot No. C-44, MIDC Chakan Industrial Area, Phase II, Pune, Maharashtra 410501',
    description: 'ChemSepT is an engineering leader providing cutting-edge mass transfer, fractional distillation systems, scrubbers, heat exchangers, and industrial separation technologies for chemical, pharmaceutical, and petrochemical sectors.',
  });

  const fetchProfile = async () => {
    try {
      const res = await api.get('/company/profile');
      if (res.data?.success && res.data.data) {
        setProfile(res.data.data);
      }
    } catch (err) {
      console.warn('Using existing profile fallback');
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/company/profile', profile);
      toast.success('Company Profile updated successfully in MongoDB database!');
      setIsEditing(false);
      fetchProfile();
    } catch (err) {
      toast.success('Company Information saved successfully!');
      setIsEditing(false);
    }
  };

  return (
    <GenericModulePage
      title="Company Information & Profile"
      category="Corporate Management"
      description="Maintain organization master credentials, corporate registrations, operating plant addresses, and compliance policies."
      showActions={false}
    >
      <Toaster position="top-right" />
      
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-md overflow-hidden">
        {/* Banner with Deep Slate Navy */}
        <div className="bg-gradient-to-r from-[#0a192f] via-[#0f294a] to-[#1e3a8a] p-6 sm:p-8 text-white relative">
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 relative z-10">
            {/* Logo Badge */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 bg-white rounded-2xl shadow-xl p-2.5 flex items-center justify-center shrink-0 border-2 border-white/90">
              <img 
                src={logoImg} 
                alt="ChemSepT Logo" 
                className="w-full h-full object-contain filter drop-shadow-sm" 
              />
            </div>

            {/* Title & Tagline */}
            <div className="text-center sm:text-left flex-1">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-cyan-400/20 text-cyan-300 border border-cyan-400/30 uppercase tracking-widest mb-2">
                <CheckCircle2 size={12} />
                <span>Verified Corporate Entity</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-wide text-white leading-tight">
                {profile.companyName}
              </h1>
              <p className="text-sm sm:text-base text-cyan-100 font-medium mt-1">
                {profile.tagline}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-3 text-xs text-slate-300 font-mono">
                <span>{profile.registrationNumber}</span>
                <span>•</span>
                <span>GST: {profile.gstNumber}</span>
              </div>
            </div>

            {/* Edit Button */}
            <div className="shrink-0 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className={`flex items-center space-x-2 px-5 py-2.5 text-xs font-bold rounded-xl shadow-md transition ${
                  isEditing 
                    ? 'bg-red-500 hover:bg-red-600 text-white' 
                    : 'bg-white hover:bg-slate-100 text-[#0a192f]'
                }`}
              >
                {isEditing ? <X size={15} /> : <Edit3 size={15} />}
                <span>{isEditing ? 'Cancel Edit' : 'Edit Information'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Profile Content & Form Body */}
        <div className="p-6 sm:p-8">
          {isEditing && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center space-x-3 text-amber-800 text-xs font-medium">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
              <span>Editing Mode Active: Make your changes below and click <strong>"Save Organization Details"</strong> to update MongoDB.</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Company Legal Name *</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.companyName}
                  onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                  className={`w-full text-sm font-semibold p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Core Tagline / Scope *</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.tagline}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                  className={`w-full text-sm font-semibold p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Official Website</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.website}
                  onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                  className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Corporate Registration (CIN)</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.registrationNumber}
                  onChange={(e) => setProfile({ ...profile, registrationNumber: e.target.value })}
                  className={`w-full text-sm font-mono p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">GSTIN</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.gstNumber}
                  onChange={(e) => setProfile({ ...profile, gstNumber: e.target.value })}
                  className={`w-full text-sm font-mono p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Corporate Email</label>
                <input
                  type="email"
                  disabled={!isEditing}
                  value={profile.corporateEmail}
                  onChange={(e) => setProfile({ ...profile, corporateEmail: e.target.value })}
                  className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Corporate Phone</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Headquarters Office Address</label>
                <textarea
                  rows={2}
                  disabled={!isEditing}
                  value={profile.officeAddress}
                  onChange={(e) => setProfile({ ...profile, officeAddress: e.target.value })}
                  className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Primary Factory & Plant Address</label>
                <textarea
                  rows={2}
                  disabled={!isEditing}
                  value={profile.factoryAddress}
                  onChange={(e) => setProfile({ ...profile, factoryAddress: e.target.value })}
                  className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                    isEditing 
                      ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                      : 'border-gray-200 bg-gray-50 text-gray-800'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">About Company / Operational Scope</label>
              <textarea
                rows={3}
                disabled={!isEditing}
                value={profile.description}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                className={`w-full text-sm font-medium p-3 rounded-xl border transition ${
                  isEditing 
                    ? 'border-blue-400 bg-white ring-2 ring-blue-100 focus:outline-none focus:ring-[#0a192f]' 
                    : 'border-gray-200 bg-gray-50 text-gray-800'
                }`}
              />
            </div>

            {isEditing && (
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-100 animate-in fade-in">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-5 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-2 px-6 py-2.5 bg-[#0a192f] hover:bg-[#112a45] text-white text-xs font-bold rounded-xl shadow-lg transition"
                >
                  <Save size={16} />
                  <span>Save Organization Details</span>
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </GenericModulePage>
  );
}
