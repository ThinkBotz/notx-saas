import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  Edit,
  Save,
  X,
  User,
  QrCode,
  ShieldCheck,
  Award,
  Code,
  Linkedin,
  ExternalLink,
  Check,
  Users,
  PhoneCall,
  BookOpen,
  Smartphone,
  RefreshCw,
  ArrowRight,
  Lock,
  Copy,
  FileBadge,
  Eye,
  Grid,
  Sparkles,
  Upload,
  Camera,
  Shield,
  SlidersHorizontal,
  LogOut,
  Printer,
} from 'lucide-react';
import { checkForAppUpdates } from '../pwaUpdateManager';
import {
  UserProfile,
  EventRegistration,
  DepartmentEvent,
  SupportInfo,
  DEFAULT_SUPPORT_INFO,
  CertificateTemplate,
  DEFAULT_CERTIFICATE_TEMPLATE,
  AppBranding,
  DEFAULT_BRANDING,
  Tenant,
  IssuedCertificate,
  SUPER_ADMIN_EMAILS,
  isSuperAdmin as checkIsSuperAdmin,
} from '../types';
import CertificateCard from './CertificateCard';
import { updateUserProfile, auth, subscribeToCertificates } from '../firebase';
import { GoogleAuthProvider, signInWithPopup, updatePassword } from 'firebase/auth';
import { CRAFTWORK_SPECIAL_DATA_URL } from '../lib/craftworkAvatar';
import { uploadToCloudinary } from '../cloudinary';
import { AvatarGalleryModal } from './AvatarGalleryModal';
import EditSupportBoxModal from './EditSupportBoxModal';
import CertificateRecipientsModal from './CertificateRecipientsModal';
import CertificateVerificationModal from './CertificateVerificationModal';
import EventTicketModal from './EventTicketModal';
import { hashPassword } from '../utils/auth';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Badge,
  Input,
  Select,
  Dialog,
  EmptyState,
  ThemeToggle,
} from './ui';
import { getRoleBadgeVariant } from '../utils/uiHelpers';

interface ProfileViewProps {
  user: UserProfile;
  setUser: (user: UserProfile) => void;
  registrations: EventRegistration[];
  events: DepartmentEvent[];
  allUsers: UserProfile[];
  onLogout: () => void;
  refreshUsers: () => void;
  onOpenAdminPanel?: () => void;
  setActiveTab?: (tab: 'home' | 'events' | 'announcements' | 'gallery' | 'profile') => void;
  supportInfo?: SupportInfo;
  onOpenSupportBox?: () => void;
  onOpenMembers?: () => void;
  onSupportInfoUpdated?: (info: SupportInfo) => void;
  isCertificatesEnabled?: boolean;
  certificateTemplate?: CertificateTemplate;
  branding?: AppBranding;
  activeTenantId?: string;
  activeTenant?: Tenant | null;
}

export default function ProfileView({
  user,
  setUser,
  registrations,
  events,
  onLogout,
  refreshUsers,
  onOpenAdminPanel,
  supportInfo,
  onOpenSupportBox,
  onOpenMembers,
  onSupportInfoUpdated,
  isCertificatesEnabled = true,
  certificateTemplate,
  branding = DEFAULT_BRANDING,
  activeTenantId,
  activeTenant,
}: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isEditSupportModalOpen, setIsEditSupportModalOpen] = useState(false);
  const [currentSupportInfo, setCurrentSupportInfo] = useState<SupportInfo>(
    supportInfo || DEFAULT_SUPPORT_INFO
  );

  useEffect(() => {
    if (supportInfo) {
      setCurrentSupportInfo(supportInfo);
    }
  }, [supportInfo]);

  const memberResponsibilities = () => {
    if (user.role === 'admin' || user.role === 'president') {
      return user.responsibilities || 'Strategic oversight';
    }
    if (user.role === 'associate') {
      return user.responsibilities || 'Coordination and management';
    }
    if (user.role === 'coordinator') {
      return user.responsibilities || 'Event execution and coordination';
    }
    return '';
  };

  const [name, setName] = useState(user.name || '');
  const [personalEmail, setPersonalEmail] = useState(user.personalEmail || '');
  const [year, setYear] = useState(user.year || '3rd Year');
  const [section, setSection] = useState(user.section || 'A');
  const [newPassword, setNewPassword] = useState('');
  const [phone, setPhone] = useState(user.phone || '');
  const [skills, setSkills] = useState(user.skills || '');
  const [linkedin, setLinkedin] = useState(user.linkedin || '');
  const [responsibilities, setResponsibilities] = useState(memberResponsibilities());
  const [profilePic, setProfilePic] = useState(user.profile_pic || '');
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isElevatedRole = Boolean(
    user.isSuperAdmin ||
      user.role === 'admin' ||
      user.role === 'president' ||
      user.role === 'associate' ||
      user.role === 'coordinator' ||
      (user.email && SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()))
  );

  const handleCloudinaryUpload = async (file: File) => {
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const url = await uploadToCloudinary(file);
      setProfilePic(url);
    } catch (err: any) {
      console.error('Cloudinary photo upload error:', err);
      alert(err.message || 'Failed to upload photo to Cloudinary.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const seed = user.rollNumber || user.uid || 'notx';
  const craftworkUserpics = [
    { label: 'Craftwork Special', url: CRAFTWORK_SPECIAL_DATA_URL },
    { label: 'Notionist 1', url: `https://api.dicebear.com/9.x/notionists/svg?seed=${seed}` },
    { label: 'Notionist 2', url: `https://api.dicebear.com/9.x/notionists/svg?seed=${seed}-v2` },
    { label: 'Lorelei', url: `https://api.dicebear.com/9.x/lorelei/svg?seed=${seed}` },
    { label: 'Open Peeps', url: `https://api.dicebear.com/9.x/open-peeps/svg?seed=${seed}` },
    { label: 'Avataaars', url: `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}` },
    { label: 'Adventurer', url: `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}` },
    { label: 'Micah', url: `https://api.dicebear.com/9.x/micah/svg?seed=${seed}` },
    { label: 'Personas', url: `https://api.dicebear.com/9.x/personas/svg?seed=${seed}` },
    { label: 'Bottts', url: `https://api.dicebear.com/9.x/bottts/svg?seed=${seed}` },
    { label: 'Big Smile', url: `https://api.dicebear.com/9.x/big-smile/svg?seed=${seed}` },
    { label: 'Miniavs', url: `https://api.dicebear.com/9.x/miniavs/svg?seed=${seed}` },
  ];

  const [activeCertEvent, setActiveCertEvent] = useState<DepartmentEvent | null>(null);
  const [dbCertificates, setDbCertificates] = useState<IssuedCertificate[]>([]);
  const [showPeersModal, setShowPeersModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyInitialId, setVerifyInitialId] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<{
    event: DepartmentEvent;
    registration: EventRegistration;
  } | null>(null);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);

  const resolvedTenantId = activeTenantId || user.tenantId;

  useEffect(() => {
    const unsub = subscribeToCertificates((certs) => {
      setDbCertificates(certs);
    }, resolvedTenantId);
    return () => unsub();
  }, [resolvedTenantId]);

  const handleLinkGoogle = async () => {
    setIsLinkingGoogle(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const googleEmail = result.user.email;

      await updateUserProfile(user.uid, { googleEmail });
      setUser({ ...user, googleEmail: googleEmail || undefined });
      refreshUsers();
      alert('Successfully connected Google Account: ' + googleEmail);
    } catch (err: any) {
      if (err.code === 'auth/credential-already-in-use') {
        alert('This Google account is already linked to another user.');
      } else if (
        err.code !== 'auth/popup-closed-by-user' &&
        err.code !== 'auth/cancelled-popup-request'
      ) {
        alert('Failed to link Google account: ' + err.message);
      }
      console.error('Google link error:', err);
    } finally {
      setIsLinkingGoogle(false);
    }
  };

  const myRegs = registrations.filter((r) => {
    if (r.studentId === user.uid) return true;
    if (user.rollNumber && r.rollNumber?.toLowerCase() === user.rollNumber.toLowerCase()) {
      return true;
    }
    if (user.rollNumber && r.teamMembers) {
      return r.teamMembers.some(
        (m) =>
          m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase() &&
          m.status !== 'Declined'
      );
    }
    return false;
  });
  const attendedRegs = myRegs.filter((r) => r.status === 'Attended');
  const attendedEvents = events.filter((e) => attendedRegs.some((r) => r.eventId === e.eventId));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleanPersonal = personalEmail.trim();
      if (cleanPersonal) {
        const lowerPersonal = cleanPersonal.toLowerCase();
        if (
          SUPER_ADMIN_EMAILS.some((s) => s.toLowerCase() === lowerPersonal) ||
          (activeTenant?.adminEmail && activeTenant.adminEmail.toLowerCase() === lowerPersonal)
        ) {
          alert(
            'Security violation: Cannot use an administrative system email as personal contact address.'
          );
          return;
        }
      }

      const updates: Partial<UserProfile> = {
        name,
        personalEmail: cleanPersonal,
        phone,
        year,
        section,
        skills,
        linkedin,
        profile_pic: profilePic,
        ...(user.role !== 'student' ? { responsibilities } : {}),
      };

      if (newPassword.trim()) {
        const cleanPass = newPassword.trim();
        if (cleanPass.length < 6) {
          alert('New password must be at least 6 characters long.');
          return;
        }
        if (auth.currentUser) {
          try {
            await updatePassword(auth.currentUser, cleanPass);
          } catch (passErr: any) {
            if (passErr?.code === 'auth/requires-recent-login') {
              alert('Security requirement: Please sign in again before changing your password.');
              return;
            }
            console.error('Password update in Firebase Auth failed:', passErr);
            alert(
              'Failed to update password in authentication. Please re-authenticate and try again.'
            );
            return;
          }
        }
        const hashed = await hashPassword(cleanPass);
        updates.password = hashed;
        updates.isFirstLogin = false;
      }

      await updateUserProfile(user.uid, updates);
      setUser({ ...user, ...updates });
      setNewPassword('');
      setIsEditing(false);
      refreshUsers();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const defaultAvatar = `https://api.dicebear.com/9.x/notionists/svg?seed=${user.rollNumber || user.uid}`;
  const currentAvatar = isEditing
    ? profilePic || defaultAvatar
    : user.profile_pic || defaultAvatar;

  const certsWithStatus = attendedEvents.map((ev) => {
    const userCert = dbCertificates.find(
      (c) =>
        c.eventId === ev.eventId &&
        (c.studentId === user.uid ||
          (user.rollNumber && c.rollNumber.toUpperCase() === user.rollNumber.toUpperCase()))
    );
    const isUnlocked = Boolean(userCert && userCert.status !== 'Revoked');
    const certId = userCert?.certificateId || '';
    const peersCount = dbCertificates.filter((c) => c.eventId === ev.eventId).length;
    return { ev, userCert, isUnlocked, certId, peersCount };
  });

  const unlockedCerts = certsWithStatus.filter((c) => c.isUnlocked);
  const lockedCerts = certsWithStatus.filter((c) => !c.isUnlocked);

  return (
    <div className="flex-1 overflow-y-auto min-h-0 bg-[var(--bg)] text-[var(--text-primary)] scroll-smooth">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-12 space-y-6">
        {/* Identity Hero Card */}
        <Card padding="lg" className="relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left min-w-0">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="relative group cursor-pointer shrink-0"
                title="Click to edit profile & change avatar"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shadow-sm">
                  <img
                    src={currentAvatar}
                    alt={user.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shadow-sm border border-[var(--surface)]">
                  <Camera className="w-3.5 h-3.5" />
                </div>
              </button>

              <div className="min-w-0 space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--text-primary)] truncate">
                  {user.name}
                </h1>
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <Badge variant={getRoleBadgeVariant(user.role, user.isSuperAdmin)}>
                    {checkIsSuperAdmin(user) ? 'Super Admin' : user.role}
                  </Badge>
                  {user.rollNumber && <Badge variant="neutral">{user.rollNumber}</Badge>}
                </div>
                <p className="text-xs font-mono text-[var(--text-secondary)]">
                  {user.role === 'student'
                    ? `${user.branch || activeTenant?.shortCode || 'Department'} · ${user.year}`
                    : user.position || activeTenant?.name || 'Organization Member'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0 flex-wrap">
              {!isEditing ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Edit className="w-3.5 h-3.5" />}
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<X className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setIsEditing(false);
                      setName(user.name);
                      setPersonalEmail(user.personalEmail || '');
                      setPhone(user.phone || '');
                      setYear(user.year || '3rd Year');
                      setSection(user.section || 'A');
                      setNewPassword('');
                      setProfilePic(user.profile_pic || '');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={isSaving}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                    onClick={handleSave}
                  >
                    Save Changes
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>

        {/* Quick Links Bento Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {onOpenMembers && (
            <Card
              variant="interactive"
              padding="sm"
              onClick={onOpenMembers}
              className="flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--info-soft)] text-[var(--info)] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    Members Directory
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    Browse students & associates
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            </Card>
          )}

          {onOpenSupportBox && (
            <Card
              variant="interactive"
              padding="sm"
              onClick={onOpenSupportBox}
              className="flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    Support Desk
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    Contact faculty & coordinators
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            </Card>
          )}

          {user.role !== 'student' && onOpenAdminPanel && (
            <Card
              variant="interactive"
              padding="sm"
              onClick={onOpenAdminPanel}
              className="flex items-center justify-between gap-3 cursor-pointer sm:col-span-2 lg:col-span-1 border-[var(--accent)]/40 bg-[var(--accent-soft)]/30"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    Executive Desk
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    Roles, attendance & ops
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--accent)] shrink-0" />
            </Card>
          )}
        </div>

        {/* Main Bento Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column (7 cols): Profile Specs & Avatar Editor + Check-in Pass + E-Certificates */}
          <div className="lg:col-span-7 space-y-5 min-w-0">
            {/* Avatar Picker when Editing */}
            {isEditing && isElevatedRole && (
              <Card padding="md" className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Official Executive Portrait
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Uploaded to Cloudinary for event & ID credentials.
                    </p>
                  </div>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity shrink-0">
                    {isUploadingPhoto ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploadingPhoto}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCloudinaryUpload(file);
                      }}
                    />
                  </label>
                </div>
                <Input
                  label="Or paste custom photo URL"
                  value={profilePic}
                  onChange={(e) => setProfilePic(e.target.value)}
                  placeholder="https://res.cloudinary.com/…"
                />
              </Card>
            )}

            {isEditing && !isElevatedRole && (
              <Card padding="md" className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Choose Avatar
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Select a preset or browse the curated collection.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    leftIcon={<Grid className="w-3.5 h-3.5" />}
                    onClick={() => setIsGalleryOpen(true)}
                  >
                    Browse 120+
                  </Button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {craftworkUserpics.map((pic) => {
                    const isSelected =
                      profilePic === pic.url || (!profilePic && pic.url === defaultAvatar);
                    return (
                      <button
                        key={pic.label}
                        type="button"
                        onClick={() => setProfilePic(pic.url)}
                        className={`rounded-xl overflow-hidden aspect-square p-1 bg-[var(--surface-subtle)] border-2 transition-transform cursor-pointer ${
                          isSelected
                            ? 'border-[var(--accent)] scale-105'
                            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                        title={pic.label}
                      >
                        <img
                          src={pic.url}
                          alt={pic.label}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      </button>
                    );
                  })}
                </div>

                <Input
                  label="Custom Avatar URL"
                  value={profilePic}
                  onChange={(e) => setProfilePic(e.target.value)}
                  placeholder="https://…"
                />
              </Card>
            )}

            {/* Profile Specs Form / Read View */}
            <Card padding="md" className="space-y-4">
              <CardHeader className="pb-2 border-b border-[var(--border-subtle)]">
                <CardTitle>Contact & Academic Details</CardTitle>
                <CardDescription>Your identity and credentials across events.</CardDescription>
              </CardHeader>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <div className="sm:col-span-2">
                  {isEditing ? (
                    <Input
                      label="Full Name"
                      leftIcon={<User className="w-4 h-4" />}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <User className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          Full Name
                        </div>
                        <div className="font-semibold text-[var(--text-primary)]">{user.name}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Shield className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[var(--text-muted)]">
                        System Account ID (Immutable)
                      </div>
                      <div className="text-xs font-mono font-medium text-[var(--text-primary)] truncate">
                        {user.email}
                      </div>
                    </div>
                  </div>
                  <Badge variant="neutral" icon={<Lock className="w-3 h-3" />}>
                    Locked
                  </Badge>
                </div>

                <div className="sm:col-span-2">
                  {isEditing ? (
                    <Input
                      label="Personal Contact Email"
                      type="email"
                      leftIcon={<Mail className="w-4 h-4" />}
                      value={personalEmail}
                      onChange={(e) => setPersonalEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <Mail className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          Personal Contact Email
                        </div>
                        <div className="text-sm text-[var(--text-primary)] break-all">
                          {user.personalEmail || 'Not configured'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  {isEditing ? (
                    <Input
                      label="Phone Number"
                      type="tel"
                      leftIcon={<Phone className="w-4 h-4" />}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 …"
                    />
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <Phone className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">Phone</div>
                        <div className="text-sm text-[var(--text-primary)]">
                          {user.phone || 'Not provided'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  {isEditing ? (
                    <div className="grid grid-cols-2 gap-2">
                      <Select
                        label="Academic Year"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      >
                        {['1st Year', '2nd Year', '3rd Year', '4th Year', 'Faculty'].map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Section"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                      >
                        {['A', 'B', 'C', 'D'].map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          Year & Section
                        </div>
                        <div className="text-sm text-[var(--text-primary)]">
                          {user.year || 'N/A'} {user.section ? `· Sec ${user.section}` : ''}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  {isEditing ? (
                    <Input
                      label="Skills & Interests"
                      leftIcon={<Code className="w-4 h-4" />}
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="React, Python, Machine Learning…"
                    />
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <Code className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          Skills & Interests
                        </div>
                        <div className="text-sm text-[var(--text-primary)]">
                          {user.skills || 'Add skills in Edit Profile'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  {isEditing ? (
                    <Input
                      label="LinkedIn URL"
                      leftIcon={<Linkedin className="w-4 h-4" />}
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/…"
                    />
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <Linkedin className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          LinkedIn Profile
                        </div>
                        {user.linkedin ? (
                          <a
                            href={
                              user.linkedin.startsWith('http')
                                ? user.linkedin
                                : `https://${user.linkedin}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:underline break-all"
                          >
                            <span>{user.linkedin}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-sm text-[var(--text-muted)]">Not linked</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {user.role !== 'student' && (
                  <div className="sm:col-span-2">
                    {isEditing ? (
                      <Input
                        label="Association Responsibilities"
                        value={responsibilities}
                        onChange={(e) => setResponsibilities(e.target.value)}
                      />
                    ) : (
                      <div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          Responsibilities
                        </div>
                        <div className="text-sm text-[var(--text-primary)]">
                          {responsibilities}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isEditing && (
                  <div className="sm:col-span-2 pt-2 border-t border-[var(--border-subtle)]">
                    <Input
                      label="Change Password (optional)"
                      type="password"
                      leftIcon={<Lock className="w-4 h-4" />}
                      placeholder="Minimum 6 characters — leave blank to keep current"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </Card>

            {/* Digital Check-In Pass */}
            {user.role !== 'admin' && user.rollNumber && (
              <Card padding="none" className="overflow-hidden">
                <div
                  className="px-5 py-3.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]"
                  style={{
                    backgroundColor: 'var(--tenant-hero-bg, var(--surface-subtle))',
                    color: 'var(--tenant-hero-fg, var(--text-primary))',
                  }}
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider opacity-80 block truncate">
                      {activeTenant?.name || branding?.subtitle || 'Department Association'}
                    </span>
                    <h3 className="text-base font-display font-bold leading-tight">
                      Official Check-In Pass
                    </h3>
                  </div>
                  <Badge variant="success">Verified ID</Badge>
                </div>

                <div className="p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="p-2.5 bg-white rounded-2xl border border-[var(--border-subtle)] shadow-xs shrink-0">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&color=000000&bgcolor=ffffff&data=${encodeURIComponent(
                        user.rollNumber.toUpperCase()
                      )}`}
                      alt="Student Check-In QR"
                      className="w-28 h-28 select-none pointer-events-none"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
                    <h4 className="text-lg font-display font-bold text-[var(--text-primary)] truncate">
                      {user.name}
                    </h4>
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <Badge variant="accent">{user.rollNumber}</Badge>
                      <Badge variant="neutral">
                        {user.year} {user.section ? `(${user.section})` : ''}
                      </Badge>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)] pt-1">
                      NOTX-{(activeTenant?.shortCode || 'ORG').toUpperCase()}-PASS-
                      {(user.rollNumber || user.uid || 'STU').slice(-6).toUpperCase()}-
                      {new Date().getFullYear()}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-2.5 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Instant Venue Entry
                  </span>
                  <span>Admit One</span>
                </div>
              </Card>
            )}

            {/* Digital E-Certificates Log (Students) */}
            {user.role === 'student' && (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Award className="w-4 h-4 text-[var(--accent)]" />
                      <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                        Digital Certificates
                      </h3>
                      <Badge variant="success">{unlockedCerts.length} Issued</Badge>
                      {lockedCerts.length > 0 && (
                        <Badge variant="warning">{lockedCerts.length} Pending</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Verified attendance credentials and downloadable PDFs.
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setVerifyInitialId('');
                      setShowVerifyModal(true);
                    }}
                  >
                    Verify ID
                  </Button>
                </div>

                {!isCertificatesEnabled ? (
                  <EmptyState
                    icon={<FileBadge className="w-5 h-5" />}
                    title="E-Certificates Temporarily Paused"
                    description="Department administration has temporarily paused certificate viewing."
                  />
                ) : attendedEvents.length === 0 ? (
                  <EmptyState
                    icon={<FileBadge className="w-5 h-5" />}
                    title="No certificates yet"
                    description="Certificates unlock automatically after attending events and batch issuance."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {certsWithStatus.map(({ ev, isUnlocked, certId, peersCount }) =>
                      !isUnlocked ? (
                        <div
                          key={ev.eventId}
                          className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-dashed border-[var(--border-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center shrink-0">
                              <Lock className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                  {ev.title}
                                </h4>
                                <Badge variant="warning">Awaiting Batch</Badge>
                              </div>
                              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                Attendance verified on {ev.date}. Pending batch generation.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          key={ev.eventId}
                          className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                              <FileBadge className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                  {ev.title}
                                </h4>
                                <Badge variant="success">Official</Badge>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(certId);
                                    setCopiedId(certId);
                                    setTimeout(() => setCopiedId(null), 2000);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <ShieldCheck className="w-3 h-3 text-[var(--accent)]" />
                                  <span>{certId}</span>
                                  {copiedId === certId ? (
                                    <Check className="w-3 h-3 text-[var(--success)]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                  {ev.date}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              leftIcon={<Users className="w-3.5 h-3.5" />}
                              onClick={() => {
                                setActiveCertEvent(ev);
                                setShowPeersModal(true);
                              }}
                            >
                              Peers ({peersCount})
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              leftIcon={<Eye className="w-3.5 h-3.5" />}
                              onClick={() => setActiveCertEvent(ev)}
                            >
                              View
                            </Button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Right Column (5 cols): Theme Preferences, Registered Events, Support Box, Google Link, PWA Update, Logout */}
          <div className="lg:col-span-5 space-y-5 min-w-0">
            {/* Appearance / Theme Switcher */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Appearance & Theme
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Switch between Light, Dark, or System mode.
                  </p>
                </div>
              </div>
              <ThemeToggle variant="segmented" />
            </Card>

            {/* Registered Events */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  My Registered Events ({myRegs.length})
                </h3>
              </div>

              {myRegs.length === 0 ? (
                <EmptyState
                  title="No registrations yet"
                  description="Sign up for workshops or hackathons to view your passes here."
                  className="py-6"
                />
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {myRegs.map((reg) => {
                    const ev = events.find((e) => e.eventId === reg.eventId);
                    if (!ev) return null;
                    return (
                      <div
                        key={reg.registrationId}
                        onClick={() => setActiveTicket({ event: ev, registration: reg })}
                        className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {ev.title}
                          </h4>
                          <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5 truncate">
                            {ev.date} · {ev.venue.split(',')[0]}
                          </p>
                        </div>
                        <Badge
                          variant={
                            reg.status === 'Attended'
                              ? 'success'
                              : reg.status === 'Absent'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {reg.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Support Desk Info */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {currentSupportInfo.title || 'Help & Support Desk'}
                  </h3>
                </div>
                {user.role === 'admin' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditSupportModalOpen(true)}
                  >
                    Edit
                  </Button>
                )}
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {currentSupportInfo.subtitle}
              </p>

              <div className="space-y-1.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Email</span>
                  <span className="font-mono text-[var(--text-primary)] truncate">
                    {currentSupportInfo.email}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Phone</span>
                  <span className="font-mono text-[var(--text-primary)]">
                    {currentSupportInfo.phone}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Office Hours</span>
                  <span className="font-mono text-[var(--text-primary)]">
                    {currentSupportInfo.timing}
                  </span>
                </div>
              </div>

              {onOpenSupportBox && (
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  size="sm"
                  onClick={onOpenSupportBox}
                >
                  Open Support Ticket Form
                </Button>
              )}
            </Card>

            {/* Google Account Linking */}
            <Card padding="md" className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Connected Accounts
              </h3>
              {user.googleEmail ? (
                <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-[var(--border-subtle)] shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-[var(--success)] font-semibold">
                      Google Connected
                    </div>
                    <div className="text-xs font-mono text-[var(--text-primary)] truncate">
                      {user.googleEmail}
                    </div>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  loading={isLinkingGoogle}
                  onClick={handleLinkGoogle}
                >
                  Connect Google Account
                </Button>
              )}
              <p className="text-[11px] text-[var(--text-muted)] text-center">
                Link Google for one-tap sign-in across devices.
              </p>
            </Card>

            {/* PWA Auto-Sync Card */}
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        App Updates
                      </span>
                      <Badge variant="success">Active</Badge>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {isStandalone ? 'Standalone App Mode' : 'Web Browser Mode'}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={isCheckingUpdate}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={async () => {
                    setIsCheckingUpdate(true);
                    setUpdateMessage(null);
                    const res = await checkForAppUpdates();
                    setIsCheckingUpdate(false);
                    setUpdateMessage(res.message);
                  }}
                >
                  Check
                </Button>
              </div>

              {updateMessage && (
                <div className="p-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-center text-[var(--text-primary)]">
                  {updateMessage}
                </div>
              )}

              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>Installed PWA and mobile builds automatically sync new updates on launch.</span>
              </p>
            </Card>

            {/* Logout Button */}
            <Button
              type="button"
              variant="destructive"
              fullWidth
              leftIcon={<LogOut className="w-4 h-4" />}
              onClick={onLogout}
            >
              Sign Out Securely
            </Button>
          </div>
        </div>
      </div>

      {/* Digital Certificate Preview Dialog */}
      <Dialog
        isOpen={Boolean(activeCertEvent && !showPeersModal)}
        onClose={() => setActiveCertEvent(null)}
        title="Official Digital Certificate"
        size="lg"
        mode="adaptive"
      >
        {activeCertEvent &&
          (() => {
            const userCert = dbCertificates.find(
              (c) =>
                c.eventId === activeCertEvent.eventId &&
                (c.studentId === user.uid ||
                  (user.rollNumber &&
                    c.rollNumber.toUpperCase() === user.rollNumber.toUpperCase()))
            );
            const certId = userCert?.certificateId || 'PENDING';
            const peersCount = dbCertificates.filter(
              (c) => c.eventId === activeCertEvent.eventId
            ).length;

            return (
              <div className="space-y-4">
                <CertificateCard
                  template={certificateTemplate || DEFAULT_CERTIFICATE_TEMPLATE}
                  studentName={user.name}
                  rollNumber={user.rollNumber || ''}
                  event={activeCertEvent}
                  certificateId={certId}
                  issueDate={userCert?.issueDate || activeCertEvent.date}
                  onViewPeers={() => setShowPeersModal(true)}
                  peersCount={peersCount}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    leftIcon={<Users className="w-4 h-4" />}
                    onClick={() => setShowPeersModal(true)}
                  >
                    See Who Else Got This ({peersCount})
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    leftIcon={<ShieldCheck className="w-4 h-4" />}
                    onClick={() => {
                      setVerifyInitialId(certId);
                      setShowVerifyModal(true);
                    }}
                  >
                    Verify Credential ID
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  leftIcon={<Printer className="w-4 h-4" />}
                  onClick={() => window.print()}
                >
                  Download / Print PDF Certificate
                </Button>
              </div>
            );
          })()}
      </Dialog>

      {/* Certificate Recipients Modal */}
      {showPeersModal && activeCertEvent && (
        <CertificateRecipientsModal
          isOpen={showPeersModal}
          onClose={() => setShowPeersModal(false)}
          eventTitle={activeCertEvent.title}
          eventDate={activeCertEvent.date}
          eventVenue={activeCertEvent.venue}
          certificates={dbCertificates.filter((c) => c.eventId === activeCertEvent.eventId)}
          template={certificateTemplate || DEFAULT_CERTIFICATE_TEMPLATE}
        />
      )}

      {/* Certificate Verification Modal */}
      <CertificateVerificationModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        initialId={verifyInitialId}
        template={certificateTemplate || DEFAULT_CERTIFICATE_TEMPLATE}
        activeTenant={activeTenant}
      />

      {/* Avatar Gallery Modal */}
      <AvatarGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        onSelectAvatar={(url) => setProfilePic(url)}
        currentUrl={profilePic || defaultAvatar}
        userSeed={seed}
      />

      {/* Event Ticket Modal */}
      {activeTicket && (
        <EventTicketModal
          event={activeTicket.event}
          registration={
            registrations.find(
              (r) => r.registrationId === activeTicket.registration.registrationId
            ) || activeTicket.registration
          }
          user={user}
          onClose={() => setActiveTicket(null)}
          branding={branding}
        />
      )}

      {/* Edit Support Box Modal */}
      {user.role === 'admin' && (
        <EditSupportBoxModal
          isOpen={isEditSupportModalOpen}
          onClose={() => setIsEditSupportModalOpen(false)}
          currentInfo={currentSupportInfo}
          onSaved={(updated) => {
            setCurrentSupportInfo(updated);
            onSupportInfoUpdated?.(updated);
          }}
        />
      )}
    </div>
  );
}
