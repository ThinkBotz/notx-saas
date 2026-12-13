import React, { useState, useMemo } from 'react';
import { UserProfile } from '../types';
import { updateUserProfile, auth } from '../firebase';
import { updatePassword } from 'firebase/auth';
import { hashPassword, recordUserActivity } from '../utils/auth';
import { notifyUser } from '../utils/notify';
import ImageUploader from './ImageUploader';
import UserAvatar, { DEFAULT_PROFILE_AVATAR_URL, isUploadedProfileImage } from './UserAvatar';
import { Sparkles, Phone, ShieldCheck, Loader2, Eye, EyeOff, Lock, CheckCircle2, User, Mail } from 'lucide-react';

interface FirstTimeSetupViewProps {
  user: UserProfile;
  onComplete: (updatedUser: UserProfile) => void;
}

export default function FirstTimeSetupView({ user, onComplete }: FirstTimeSetupViewProps) {
  const hasPlaceholderName = !user.name || /^Student\s*\(/i.test(user.name.trim());
  // Check if this is just a password reset (i.e., user already has onboarding data)
  const isPasswordResetOnly = Boolean(user.phone && user.year && user.section && !hasPlaceholderName);

  const [fullName, setFullName] = useState(hasPlaceholderName ? '' : (user.name || ''));
  const [personalEmail, setPersonalEmail] = useState(user.personalEmail || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [year, setYear] = useState(user.year || '3rd Year');
  const [section, setSection] = useState(user.section || 'A');
  const [profilePic, setProfilePic] = useState(isUploadedProfileImage(user.profile_pic) ? (user.profile_pic || '') : '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const uploadedPhotoInitial = useMemo(
    () => (isUploadedProfileImage(profilePic) ? [profilePic.trim()] : []),
    [profilePic]
  );
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isPasswordResetOnly) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      const cleanEmail = personalEmail.trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Please enter a valid personal email address.');
        return;
      }
    }

    if (!newPassword || !confirmPassword) {
      setError('Please enter and confirm your new password.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    
    try {
      // Sync with Firebase Auth if user is currently signed in
      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, newPassword.trim());
        } catch (authErr) {
          console.warn('Firebase Auth password update warning in FirstTimeSetupView:', authErr);
        }
      }

      // Hash the password securely using salted SHA-256
      const hashedPassword = await hashPassword(newPassword.trim());

      const updates: Partial<UserProfile> = {
        password: hashedPassword,
        isFirstLogin: false
      };
      
      if (fullName.trim()) updates.name = fullName.trim();
      if (personalEmail.trim()) updates.personalEmail = personalEmail.trim().toLowerCase();
      if (phone && phone.trim()) updates.phone = phone.trim();
      if (year) updates.year = year;
      if (section && section.trim()) updates.section = section.trim().toUpperCase();
      if (isUploadedProfileImage(profilePic)) {
        updates.profile_pic = profilePic.trim();
      } else if (!isUploadedProfileImage(user.profile_pic)) {
        updates.profile_pic = DEFAULT_PROFILE_AVATAR_URL;
      }
      
      await updateUserProfile(user.uid, updates);
      
      const updatedUser = { ...user, ...updates } as UserProfile;
      recordUserActivity();
      void notifyUser({
        title: 'Account Activated',
        message: 'Your new password is set and your profile is secured.',
        tone: 'emerald',
        persist: true,
        userId: user.uid,
        tenantId: user.tenantId || 'cse-aiml',
        type: 'system',
      });
      onComplete(updatedUser);
    } catch (err) {
      console.error(err);
      setError('Failed to save details. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div
      className="h-full w-full bg-[var(--nb-bg)] mx-dot-grid flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      style={{ paddingTop: 'max(12px, env(safe-area-inset-top, 0px))' }}
    >
      <div 
        className="w-full max-w-md mx-panel-layered p-5 sm:p-7 relative overflow-hidden my-auto"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--nb-yellow)] border border-black/10 shadow-[var(--shadow-hard-sm)] font-mono text-[10px] font-black uppercase text-neutral-950 mb-3">
            <Sparkles className="w-3 h-3" />
            <span>{isPasswordResetOnly ? 'SECURITY UPDATE' : 'ONBOARDING'}</span>
          </div>
          <h2 className="mx-display text-2xl sm:text-3xl text-[var(--nb-content)] mb-1">
            {isPasswordResetOnly ? `Reset Password, ${user.rollNumber}` : `Welcome, ${user.rollNumber}!`}
          </h2>
          <p className="text-[11px] font-mono font-bold text-[var(--nb-secondary)]">
            {isPasswordResetOnly ? "SET A NEW SECURE PASSWORD FOR YOUR ACCOUNT" : "COMPLETE YOUR PROFILE SETUP TO ENTER THE WORKSPACE"}
          </p>
        </div>

        {error && (
          <div 
            className="mb-4 text-xs font-bold text-rose-600 bg-rose-500/10 p-3 rounded-lg text-center"
            style={{ border: '1.5px solid var(--nb-ink)' }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isPasswordResetOnly && (
            <>
              <div
                className="p-3 rounded-xl bg-[var(--nb-surface-accent)] flex items-center gap-3.5"
                style={{ border: '1.5px solid var(--nb-ink)' }}
              >
                <div
                  className="w-16 h-16 rounded-full overflow-hidden shrink-0 bg-[#0B0B0D]"
                  style={{ border: '2px solid var(--nb-ink)' }}
                >
                  <UserAvatar
                    src={profilePic}
                    name={fullName || user.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="nb-label text-[9px] text-[var(--nb-secondary)]">
                    PROFILE PHOTO (OPTIONAL)
                  </div>
                  <ImageUploader
                    maxFiles={1}
                    buttonLabel="Upload Photo"
                    initialImages={uploadedPhotoInitial}
                    onUploadSuccess={(urls) => setProfilePic(urls[0] || '')}
                  />
                </div>
              </div>

              <div>
                <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">FULL NAME *</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-secondary)]" />
                  <input 
                    type="text" 
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="nb-input !pl-9 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">PERSONAL EMAIL *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-secondary)]" />
                  <input 
                    type="email" 
                    required
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="nb-input !pl-9 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">PHONE NUMBER *</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-secondary)]" />
                  <input 
                    type="tel" 
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="nb-input !pl-9 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">YEAR *</label>
                  <select 
                    value={year} 
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full bg-[var(--nb-surface-accent)] text-xs font-bold text-[var(--nb-content)] rounded py-2.5 px-3 outline-none"
                    style={{ border: '1.5px solid var(--nb-ink)' }}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">SECTION *</label>
                  <input 
                    type="text" 
                    required
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="A"
                    className="w-full bg-[var(--nb-surface-accent)] text-xs font-bold text-[var(--nb-content)] rounded py-2.5 px-3 outline-none uppercase font-mono"
                    style={{ border: '1.5px solid var(--nb-ink)' }}
                  />
                </div>
              </div>
            </>
          )}

          {/* New Password */}
          <div>
            <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">SET NEW PASSWORD (MIN 6 CHARS) *</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-secondary)]" />
              <input 
                type={showPassword ? "text" : "password"} 
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Choose a strong password"
                className="w-full bg-[var(--nb-surface-accent)] text-xs font-bold text-[var(--nb-content)] rounded py-2.5 pl-9 pr-10 outline-none"
                style={{ border: '1.5px solid var(--nb-ink)' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-neutral-500 hover:text-neutral-900 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block nb-label text-[10px] text-[var(--nb-secondary)] mb-1">CONFIRM NEW PASSWORD *</label>
            <div className="relative">
              <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-secondary)]" />
              <input 
                type={showConfirmPassword ? "text" : "password"} 
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full bg-[var(--nb-surface-accent)] text-xs font-bold text-[var(--nb-content)] rounded py-2.5 pl-9 pr-10 outline-none"
                style={{ border: '1.5px solid var(--nb-ink)' }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-neutral-500 hover:text-neutral-900 cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPassword && confirmPassword && (
              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-mono">
                {newPassword === confirmPassword ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Passwords match
                  </span>
                ) : (
                  <span className="text-rose-500">Passwords do not match</span>
                )}
              </div>
            )}
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full nb-btn text-xs font-bold uppercase tracking-wider rounded-lg py-3 mt-4 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            style={{ border: '2px solid var(--nb-ink)', boxShadow: '3px 3px 0 var(--nb-ink)' }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isPasswordResetOnly ? "Update Password" : "Save & Enter Platform")}
          </button>
        </form>
      </div>
    </div>
  );
}
