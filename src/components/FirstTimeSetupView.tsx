import React, { useState } from 'react';
import { UserProfile } from '../types';
import { updateUserProfile, auth } from '../firebase';
import { updatePassword } from 'firebase/auth';
import { hashPassword, recordUserActivity } from '../utils/auth';
import { Sparkles, Phone, ShieldCheck, Eye, EyeOff, Lock, CheckCircle2 } from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';
import { ThemeToggle } from './ui/ThemeToggle';

interface FirstTimeSetupViewProps {
  user: UserProfile;
  onComplete: (updatedUser: UserProfile) => void;
}

export default function FirstTimeSetupView({ user, onComplete }: FirstTimeSetupViewProps) {
  const isPasswordResetOnly = Boolean(user.phone && user.year && user.section);

  const [phone, setPhone] = useState(user.phone || '');
  const [year, setYear] = useState(user.year || '3rd Year');
  const [section, setSection] = useState(user.section || 'A');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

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
      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, newPassword.trim());
        } catch (authErr) {
          console.warn('Firebase Auth password update warning in FirstTimeSetupView:', authErr);
        }
      }

      const hashedPassword = await hashPassword(newPassword.trim());

      const updates: Partial<UserProfile> = {
        password: hashedPassword,
        isFirstLogin: false,
      };

      if (phone && phone.trim()) updates.phone = phone.trim();
      if (year) updates.year = year;
      if (section && section.trim()) updates.section = section.trim().toUpperCase();

      await updateUserProfile(user.uid, updates);

      const updatedUser = { ...user, ...updates } as UserProfile;
      recordUserActivity();
      onComplete(updatedUser);
    } catch (err) {
      console.error(err);
      setError('Failed to save details. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <div className="flex justify-end p-4 shrink-0">
        <ThemeToggle variant="icon" />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-8">
        <Card padding="lg" className="w-full max-w-md shadow-[var(--shadow-md)]">
          <div className="text-center mb-6 space-y-2">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {isPasswordResetOnly
                ? `Reset Password, ${user.rollNumber || user.name}`
                : `Welcome, ${user.rollNumber || user.name}`}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {isPasswordResetOnly
                ? 'Set a new secure password to continue.'
                : 'Complete your profile setup to enter the workspace.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 text-xs font-medium text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-3 rounded-xl text-center"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isPasswordResetOnly && (
              <>
                <Input
                  label="Phone Number"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  leftIcon={<Phone className="w-4 h-4" />}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </Select>

                  <Input
                    label="Section"
                    type="text"
                    required
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="A"
                    className="uppercase font-mono"
                  />
                </div>
              </>
            )}

            <Input
              label="New Password (min 6 characters)"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Choose a strong password"
              leftIcon={<Lock className="w-4 h-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <div className="space-y-1.5">
              <Input
                label="Confirm New Password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                leftIcon={<ShieldCheck className="w-4 h-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
              {newPassword && confirmPassword && (
                <div className="flex items-center gap-1.5 text-xs">
                  {newPassword === confirmPassword ? (
                    <span className="text-[var(--status-success)] flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Passwords match
                    </span>
                  ) : (
                    <span className="text-[var(--status-danger)] font-medium">
                      Passwords do not match
                    </span>
                  )}
                </div>
              )}
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading} className="mt-2">
              {isPasswordResetOnly ? 'Update Password' : 'Save & Enter Platform'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
