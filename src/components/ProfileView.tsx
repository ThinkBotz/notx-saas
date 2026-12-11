import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, Code, Award, Edit, Save, X, Eye, Lock, 
  FileBadge, Calendar, Settings, ArrowRight, QrCode, 
  MessageSquare, Camera, Sparkles, Grid, CheckCircle2, Clock, MapPin,
  PhoneCall, Edit3, ShieldCheck, Users, Smartphone, RefreshCw, Copy, ExternalLink,
  Upload, Shield, ChevronDown
} from 'lucide-react';
import { checkForAppUpdates } from '../pwaUpdateManager';
import { UserProfile, EventRegistration, DepartmentEvent, SupportInfo, DEFAULT_SUPPORT_INFO, CertificateTemplate, DEFAULT_CERTIFICATE_TEMPLATE, IssuedCertificate, AppBranding, DEFAULT_BRANDING, Tenant, SUPER_ADMIN_EMAILS } from '../types';
import CertificateCard from './CertificateCard';
import { 
  updateUserProfile,
  auth,
  subscribeToCertificates,
  generateCertificateId
} from '../firebase';
import { GoogleAuthProvider, signInWithPopup, updatePassword } from 'firebase/auth';
import { CRAFTWORK_SPECIAL_DATA_URL } from '../lib/craftworkAvatar';
import { uploadToCloudinary } from '../cloudinary';
import { AvatarGalleryModal } from './AvatarGalleryModal';
import EditSupportBoxModal from './EditSupportBoxModal';
import CertificateRecipientsModal from './CertificateRecipientsModal';
import CertificateVerificationModal from './CertificateVerificationModal';
import EventTicketModal from './EventTicketModal';
import { hashPassword } from '../utils/auth';
import { downloadElementAsPng, downloadElementAsPdf } from '../utils/exportElement';
import { notifyUser } from '../utils/notify';

interface ProfileViewProps {
  user: UserProfile;
  setUser: (user: UserProfile) => void;
  registrations: EventRegistration[];
  events: DepartmentEvent[];
  allUsers: UserProfile[];
  onLogout: () => void;
  refreshUsers: () => void;
  onOpenAdminPanel: () => void;
  setActiveTab?: (tab: string) => void;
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
  allUsers,
  onLogout,
  refreshUsers,
  onOpenAdminPanel,
  setActiveTab,
  supportInfo,
  onOpenSupportBox,
  onOpenMembers,
  onSupportInfoUpdated,
  isCertificatesEnabled = true,
  certificateTemplate,
  branding = DEFAULT_BRANDING,
  activeTenantId,
  activeTenant
}: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [openSections, setOpenSections] = useState<{
    details: boolean;
    pass: boolean;
    events: boolean;
    certs: boolean;
    more: boolean;
  }>({
    details: false,
    pass: false,
    events: false,
    certs: false,
    more: false,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const [isEditSupportModalOpen, setIsEditSupportModalOpen] = useState(false);
  const [currentSupportInfo, setCurrentSupportInfo] = useState<SupportInfo>(supportInfo || DEFAULT_SUPPORT_INFO);

  React.useEffect(() => {
    if (supportInfo) {
      setCurrentSupportInfo(supportInfo);
    }
  }, [supportInfo]);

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

  // Check if user is an associate, admin, or super admin (elevated roles get official Cloudinary photo upload)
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

  const isStandalone = typeof window !== 'undefined' && (
    window.matchMedia('(display-mode: standalone)').matches || 
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );

  // Craftwork / Userpic preset avatars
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
  
  // Certificate view state & DB subscriptions
  const [activeCertEvent, setActiveCertEvent] = useState<DepartmentEvent | null>(null);
  const [dbCertificates, setDbCertificates] = useState<IssuedCertificate[]>([]);
  const [showPeersModal, setShowPeersModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyInitialId, setVerifyInitialId] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resolvedTenantId = activeTenantId || user.tenantId;

  useEffect(() => {
    const unsub = subscribeToCertificates((certs) => {
      setDbCertificates(certs);
    }, resolvedTenantId);
    return () => unsub();
  }, [resolvedTenantId]);

  const [activeTicket, setActiveTicket] = useState<{event: DepartmentEvent, registration: EventRegistration} | null>(null);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  
  const handleLinkGoogle = async () => {
    setIsLinkingGoogle(true);
    try {
      
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const googleEmail = result.user.email;
      
      await updateUserProfile(user.uid, { googleEmail });
      setUser({ ...user, googleEmail: googleEmail || undefined });
      refreshUsers();
      
      alert("Successfully connected Google Account: " + googleEmail);
    } catch (err: any) {
      if (err.code === 'auth/credential-already-in-use') {
        alert("This Google account is already linked to another user.");
      } else if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        alert("Failed to link Google account: " + err.message);
      }
      console.error("Google link error:", err);
    } finally {
      setIsLinkingGoogle(false);
    }
  };


  function memberResponsibilities() {
    if (user.role === 'admin') return user.responsibilities || 'Strategic oversight';
    if (user.role === 'associate') return user.responsibilities || 'Coordination and management';
    if (user.role === 'coordinator') return user.responsibilities || 'Event execution and coordination';
    return '';
  }

  const myRegs = registrations.filter(r => {
    if (r.studentId === user.uid) return true;
    if (user.rollNumber && r.rollNumber?.toLowerCase() === user.rollNumber.toLowerCase()) return true;
    if (user.rollNumber && r.teamMembers) {
      return r.teamMembers.some(m => m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase() && m.status !== 'Declined');
    }
    return false;
  });
  const attendedRegs = myRegs.filter(r => r.status === 'Attended');

  // Find associated events for attended registrations
  const attendedEvents = events.filter(e => 
    attendedRegs.some(r => r.eventId === e.eventId)
  );

  const handleSave = async () => {
    try {
      // Validate personal contact email against privilege escalation attempts
      const cleanPersonal = personalEmail.trim();
      if (cleanPersonal) {
        const lowerPersonal = cleanPersonal.toLowerCase();
        if (
          SUPER_ADMIN_EMAILS.some(s => s.toLowerCase() === lowerPersonal) ||
          (activeTenant?.adminEmail && activeTenant.adminEmail.toLowerCase() === lowerPersonal)
        ) {
          alert('Security violation: Cannot use an administrative system email as personal contact address.');
          return;
        }
      }

      // NOTE: user.email (system login ID / synthetic email) is strictly excluded from self-updates
      // to prevent account hijacking or unauthorized role escalation!
      const updates: Partial<UserProfile> = {
        name,
        personalEmail: cleanPersonal,
        phone,
        year,
        section,
        skills,
        linkedin,
        profile_pic: profilePic,
        ...(user.role !== 'student' ? { responsibilities } : {})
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
            alert('Failed to update password in authentication. Please re-authenticate and try again.');
            return;
          }
        }
        // Securely hash and synchronize password to Firestore profile as well
        const hashed = await hashPassword(cleanPass);
        updates.password = hashed;
        updates.isFirstLogin = false;
      }

      await updateUserProfile(user.uid, updates);
      
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      setNewPassword('');
      setIsEditing(false);
      refreshUsers();
      void notifyUser({
        title: newPassword.trim() ? 'Password & Profile Updated' : 'Profile Updated',
        message: newPassword.trim()
          ? 'Your login password and account details were updated securely.'
          : 'Your account details and avatar have been saved.',
        tone: newPassword.trim() ? 'cobalt' : 'emerald',
        persist: Boolean(newPassword.trim()),
        userId: user.uid,
        tenantId: user.tenantId || 'cse-aiml',
        type: 'system',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const defaultAvatar = `https://api.dicebear.com/9.x/notionists/svg?seed=${user.rollNumber || user.uid}`;
  const currentAvatar = isEditing ? (profilePic || defaultAvatar) : (user.profile_pic || defaultAvatar);

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-4 pt-4 pb-36 sm:pb-32 space-y-3.5 bg-transparent">
      
      {/* Profile Core Header (CultVibe Curved Vibrant Hero) */}
      <div 
        className="rounded-[28px] p-6 text-center relative overflow-hidden nb-tenant-hero"
      >
        <div className="relative pt-1 flex flex-col items-center">
          <button 
            type="button"
            onClick={() => setIsEditing(true)}
            className="relative group cursor-pointer"
            title="Click to edit profile & change avatar"
          >
            <div 
              className="w-24 h-24 rounded-full overflow-hidden p-1 bg-white shadow-lg"
            >
              <img 
                src={currentAvatar} 
                alt={user.name} 
                className="w-full h-full rounded-full object-cover transition-transform group-hover:scale-105"
              />
            </div>
            <div 
              className="absolute bottom-0 right-0 bg-[#0B0B0D] text-[#DAFB71] p-2 rounded-full shadow-md"
            >
              <Camera className="w-3.5 h-3.5" />
            </div>
          </button>

          <h3 className="mx-display text-2xl sm:text-3xl mt-3.5" style={{ color: 'var(--tenant-hero-fg)' }}>{user.name}</h3>
          
          <div className="flex items-center gap-2 mt-1.5 flex-wrap justify-center">
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)] uppercase ${
              user.role === 'admin' ? 'nb-pill-coral' :
              user.role === 'president' || user.role === 'associate' ? 'nb-pill-purple' :
              user.role === 'coordinator' ? 'nb-pill-blue' : 'nb-pill-green'
            }`}>
              {user.role}
            </span>
            {user.rollNumber && (
              <span className="nb-pill-yellow text-[10px] font-mono font-bold shadow-[var(--shadow-hard-sm)]">
                {user.rollNumber}
              </span>
            )}
          </div>
          <p className="nb-label text-xs text-[var(--nb-secondary)] mt-1.5">
            {user.role === 'student' ? `${user.branch} • ${user.year}` : user.position}
          </p>
        </div>
      </div>

      {/* Quick Navigation Links */}
      <div className="grid grid-cols-2 gap-2.5">
        <button 
          onClick={onOpenMembers}
          className="nb-card-blue min-h-[48px] py-3 px-4 rounded-2xl text-xs font-sans font-bold justify-center flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
        >
          <Users className="w-4 h-4 text-white" />
          <span>Members</span>
        </button>
        <button 
          onClick={onOpenSupportBox}
          className="nb-card-pink min-h-[48px] py-3 px-4 rounded-2xl text-xs font-sans font-bold justify-center flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
        >
          <PhoneCall className="w-4 h-4 text-[#0B0B0D]" />
          <span>Support Box</span>
        </button>
      </div>

      {/* EXECUTIVE COMMAND CENTER QUICK LINK */}
      {user.role !== 'student' && (
        <button 
          onClick={onOpenAdminPanel}
          className="w-full rounded-[22px] bg-[#0B0B0D] text-white py-3.5 px-4 text-xs font-bold flex items-center justify-between gap-2 shadow-md active:scale-[0.99] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-9 h-9 rounded-full bg-[#DAFB71] text-[#0B0B0D] flex items-center justify-center flex-shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <span className="block font-bold text-sm text-white">Executive Control Desk</span>
              <span className="block text-[10px] text-white/70 font-normal">Manage Roles, Assignments & Attendance</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#DAFB71]" />
        </button>
      )}

      {/* ── DROPDOWN 1: PERSONAL & ACCOUNT DETAILS ── */}
      <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
        <div
          onClick={() => {
            if (!isEditing) toggleSection('details');
          }}
          className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer select-none"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#0047FF] flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-sans font-bold text-sm text-[var(--nb-content)]">Personal & Account Details</h4>
              <p className="text-[11px] text-[var(--nb-secondary)] truncate">
                {user.phone || user.personalEmail || `${user.year || 'Student'} • Sec ${user.section || 'A'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            {!isEditing ? (
              <button 
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setOpenSections((prev) => ({ ...prev, details: true }));
                }}
                className="min-h-[36px] px-3 py-1 rounded-full bg-[var(--nb-surface-accent)] text-[var(--nb-content)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Edit className="w-3 h-3 text-[#0047FF]" />
                Edit
              </button>
            ) : (
              <div className="flex gap-1.5">
                <button 
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="min-h-[36px] px-3 py-1 rounded-full bg-[var(--nb-surface-accent)] text-[var(--nb-content)] text-[11px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSave}
                  className="min-h-[36px] px-3 py-1 rounded-full bg-[#0B0B0D] text-[#DAFB71] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  Save
                </button>
              </div>
            )}
            {!isEditing && (
              <button
                type="button"
                onClick={() => toggleSection('details')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--nb-secondary)] hover:bg-[var(--nb-surface-accent)] cursor-pointer"
                aria-label="Toggle Personal Details"
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${openSections.details ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {(openSections.details || isEditing) && (
          <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[var(--nb-divider)]">
        {/* Avatar Section: Elevated roles (Associates / Admins) get Cloudinary Photo Upload; Students get Avatar Models */}
        {isEditing && isElevatedRole && (
          <div className="pb-3 border-b border-[var(--nb-ink)]/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="nb-label text-[10px] text-[var(--nb-accent)]">OFFICIAL PROFILE PHOTO (CLOUDINARY)</span>
              <span className="text-[10px] font-mono font-bold bg-amber-400 text-neutral-950 px-2 py-0.5 rounded border border-black shadow-[var(--shadow-hard-sm)]">
                {user.role?.toUpperCase() || 'ASSOCIATE'} PHOTO
              </span>
            </div>
            
            <div className="p-3 bg-[var(--nb-surface-accent)] rounded-lg border border-black/10 space-y-2.5">
              <label className="block cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleCloudinaryUpload(file);
                  }}
                  disabled={isUploadingPhoto}
                />
                <div className="nb-btn py-2.5 px-3 text-xs font-bold text-center flex items-center justify-center gap-2 cursor-pointer shadow-[var(--shadow-hard-sm)]">
                  {isUploadingPhoto ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[var(--nb-accent)]" />
                      <span>Uploading to Cloudinary...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Upload Official Photo from Device</span>
                    </>
                  )}
                </div>
              </label>

              <div>
                <label className="nb-label text-[9px] text-[var(--nb-secondary)] block mb-1">Or Photo URL (Cloudinary / Web)</label>
                <input
                  type="text"
                  value={profilePic}
                  onChange={(e) => setProfilePic(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="nb-input py-1 text-xs w-full font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* Craftwork / Userpic Avatar Picker when Editing (Students only) */}
        {isEditing && !isElevatedRole && (
          <div className="pb-3 border-b border-[var(--nb-ink)]/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="nb-label text-[10px] text-[var(--nb-accent)]">CHOOSE AVATAR MODEL</span>
              <button
                type="button"
                onClick={() => setIsGalleryOpen(true)}
                className="nb-btn px-2.5 py-1 text-[10px] font-bold cursor-pointer"
              >
                <Grid className="w-3 h-3" />
                Browse 120+ Models
              </button>
            </div>
            
            <div className="grid grid-cols-6 gap-2 pt-1">
              {craftworkUserpics.map((pic) => {
                const isSelected = profilePic === pic.url || (!profilePic && pic.url === defaultAvatar);
                return (
                  <button
                    key={pic.label}
                    type="button"
                    onClick={() => setProfilePic(pic.url)}
                    className="relative rounded-md overflow-hidden aspect-square transition-transform p-1 bg-[var(--nb-surface-accent)] cursor-pointer"
                    style={{ 
                      border: isSelected ? '2px solid var(--nb-accent)' : '1.5px solid var(--nb-ink)',
                      transform: isSelected ? 'scale(1.05)' : 'none'
                    }}
                    title={pic.label}
                  >
                    <img src={pic.url} alt={pic.label} className="w-full h-full object-cover rounded" />
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <div className="flex-1">
                <label className="nb-label text-[9px] text-[var(--nb-secondary)] block mb-1">Custom Photo / Avatar URL</label>
                <input
                  type="text"
                  value={profilePic}
                  onChange={(e) => setProfilePic(e.target.value)}
                  placeholder="https://..."
                  className="nb-input py-1 text-xs w-full font-mono"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsGalleryOpen(true)}
                className="mt-4 nb-btn-ghost py-1 px-2.5 text-xs font-semibold cursor-pointer"
                style={{ border: '1.5px solid var(--nb-ink)' }}
              >
                <Sparkles className="w-3 h-3 text-[var(--nb-accent)]" />
                Full Gallery
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs">
          <User className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
          <div className="flex-1">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">FULL NAME</div>
            {!isEditing ? (
              <div className="text-[var(--nb-content)] font-bold text-xs mt-0.5">{user.name}</div>
            ) : (
              <input 
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="nb-input py-1 text-xs mt-1 w-full"
              />
            )}
          </div>
        </div>

        {/* 1. Account System Login Email (Protected / Immutable in UI) */}
        <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
          <Shield className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="nb-label text-[9px] text-[var(--nb-secondary)]">SYSTEM ACCOUNT ID (LOGIN EMAIL)</span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-neutral-200 text-neutral-800 font-bold border border-neutral-300">
                LOCKED
              </span>
            </div>
            <div className="text-[var(--nb-secondary)] mt-0.5 font-mono text-xs truncate select-all">
              {user.email}
            </div>
            <p className="text-[10px] text-neutral-500 mt-0.5">
              Backend credential managed by platform authentication.
            </p>
          </div>
        </div>

        {/* 2. Personal / Contact Email of their wish */}
        <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
          <Mail className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">PERSONAL / CONTACT EMAIL (YOUR WISH)</div>
            {!isEditing ? (
              <div className="text-[var(--nb-content)] font-mono text-xs mt-0.5">
                {user.personalEmail || <span className="text-neutral-400 italic">Not added yet</span>}
              </div>
            ) : (
              <input 
                type="email"
                value={personalEmail}
                onChange={(e) => setPersonalEmail(e.target.value)}
                placeholder="e.g. personal@gmail.com (of your choice)"
                className="nb-input py-1 text-xs mt-1 w-full font-mono"
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
          <Lock className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
          <div className="flex-1">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">ACCESS PASSWORD</div>
            {!isEditing ? (
              <div className="text-[var(--nb-secondary)] mt-0.5 font-mono text-xs">•••••••• (Secured)</div>
            ) : (
              <input 
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="nb-input py-1 text-xs mt-1 w-full font-mono"
                placeholder="Leave blank to keep current, or enter new (min 6 chars)"
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
          <Phone className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
          <div className="flex-1">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">PHONE NUMBER</div>
            {!isEditing ? (
              <div className="text-[var(--nb-secondary)] mt-0.5 font-mono text-xs">{user.phone || 'Not added'}</div>
            ) : (
              <input 
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="nb-input py-1 text-xs mt-1 w-full font-mono"
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[var(--nb-ink)]/15 pt-2.5">
          <div className="text-xs">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">YEAR</div>
            {!isEditing ? (
              <div className="text-[var(--nb-content)] font-bold mt-0.5 text-xs font-mono">{user.year || '3rd Year'}</div>
            ) : (
              <select 
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="nb-input py-1 text-xs mt-1 w-full"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            )}
          </div>
          <div className="text-xs">
            <div className="nb-label text-[9px] text-[var(--nb-secondary)]">SECTION</div>
            {!isEditing ? (
              <div className="text-[var(--nb-content)] font-bold mt-0.5 text-xs font-mono">{user.section || 'A'}</div>
            ) : (
              <input 
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="nb-input py-1 text-xs mt-1 w-full font-mono"
              />
            )}
          </div>
        </div>

        {user.role === 'student' ? (
          <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
            <Code className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
            <div className="flex-1">
              <div className="nb-label text-[9px] text-[var(--nb-secondary)]">TECHNICAL SKILLS</div>
              {!isEditing ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {(user.skills || 'Add skills...').split(',').map((skill, i) => (
                    <span key={i} className="nb-tag text-[9px]">
                      {skill.trim()}
                    </span>
                  ))}
                </div>
              ) : (
                <input 
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. Python, ML, React"
                  className="nb-input py-1 text-xs mt-1 w-full"
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-xs border-t border-[var(--nb-ink)]/15 pt-2.5">
            <Award className="w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0" />
            <div className="flex-1">
              <div className="nb-label text-[9px] text-[var(--nb-secondary)]">EXECUTIVE ROLE & RESPONSIBILITIES</div>
              {!isEditing ? (
                <div className="text-[var(--nb-content)] mt-0.5 leading-relaxed text-xs">{user.responsibilities || 'Coordination'}</div>
              ) : (
                <textarea 
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  className="nb-input py-1 text-xs mt-1 w-full resize-none h-16"
                />
              )}
            </div>
          </div>
        )}
          </div>
        )}
      </div>

      {/* ── DROPDOWN 2: DIGITAL CHECK-IN PASS ── */}
      {user.role !== 'admin' && user.rollNumber && (
        <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('pass')}
            className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#0B0B0D] text-[#DAFB71] flex items-center justify-center flex-shrink-0">
                <QrCode className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-sans font-bold text-sm text-[var(--nb-content)]">Digital Student Pass</h4>
                <p className="text-[11px] text-[var(--nb-secondary)] truncate">
                  Verified ID • {user.rollNumber} • Tap to show QR
                </p>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0 transition-transform duration-200 ${openSections.pass ? 'rotate-180' : ''}`} />
          </button>

          {openSections.pass && (
            <div className="px-4 pb-4 pt-2 border-t border-[var(--nb-divider)]">
              <div className="rounded-2xl relative overflow-hidden border border-[var(--nb-divider)]">
                {/* Badge Top Header */}
                <div 
                  className="p-3.5 flex justify-between items-center bg-[#0047FF] text-white"
                >
                  <div>
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider block opacity-80">
                      {activeTenant?.name?.toUpperCase() || (branding?.subtitle ? `${branding.subtitle.toUpperCase()} DEPARTMENT` : 'DEPARTMENT ASSOCIATION')}
                    </span>
                    <span className="font-display font-bold text-base tracking-tight leading-none">
                      Official Student Pass
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] text-[9px] font-mono font-bold">
                    VERIFIED ID
                  </span>
                </div>
                
                {/* Badge Card Body */}
                <div className="p-4 flex flex-col sm:flex-row items-center gap-4 bg-white">
                  <div className="p-2.5 bg-white rounded-2xl border border-[var(--nb-divider)] shadow-sm flex items-center justify-center flex-shrink-0">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&color=000000&bgcolor=ffffff&data=${encodeURIComponent(user.rollNumber.toUpperCase())}`} 
                      alt="Student Registration QR Code" 
                      className="w-28 h-28 select-none pointer-events-none"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  
                  <div className="flex-1 text-center sm:text-left min-w-0">
                    <h5 className="nb-headline text-lg text-[#0B0B0D] truncate">{user.name}</h5>
                    
                    <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                      <span className="nb-pill-cyan text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold">
                        {user.rollNumber}
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-[#52525B]">
                        {user.year} ({user.section})
                      </span>
                    </div>

                    {/* Barcode Graphic */}
                    <div className="mt-3 pt-2 border-t border-black/10">
                      <div className="flex items-center justify-center sm:justify-start gap-[2px] h-6 py-0.5 opacity-80">
                        {[2, 4, 1, 3, 2, 5, 1, 4, 2, 3, 1, 5, 2, 4, 1, 3, 5, 2, 1, 4, 3, 2, 4].map((width, idx) => (
                          <div key={idx} className="h-full bg-[#0B0B0D]" style={{ width: `${width}px` }} />
                        ))}
                      </div>
                      <p className="font-mono text-[8px] text-[#71717A] tracking-widest mt-1">
                        NOTX-{(activeTenant?.shortCode || 'ORG').toUpperCase()}-PASS-{(user.rollNumber || user.uid || 'STU').slice(-6).toUpperCase()}-{new Date().getFullYear()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── DROPDOWN 3: REGISTERED EVENTS STATUS TRACKER ── */}
      <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('events')}
          className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#DAFB71] text-[#0B0B0D] flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-sans font-bold text-sm text-[var(--nb-content)]">My Registered Events</h4>
              <p className="text-[11px] text-[var(--nb-secondary)] truncate">
                {myRegs.length === 0 ? 'No registrations yet' : `${myRegs.length} active pass${myRegs.length === 1 ? '' : 'es'} • Tap to view`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--nb-surface-accent)] font-mono text-[10px] font-bold text-[var(--nb-content)]">
              {myRegs.length}
            </span>
            <ChevronDown className={`w-4 h-4 text-[var(--nb-secondary)] transition-transform duration-200 ${openSections.events ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {openSections.events && (
          <div className="px-4 pb-4 pt-2 border-t border-[var(--nb-divider)]">
            {myRegs.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--nb-secondary)] font-medium rounded-2xl bg-[var(--nb-surface-accent)]">
                You haven't registered for any departmental event yet.
              </div>
            ) : (
              <div className="space-y-2">
                {myRegs.map((reg) => {
                  const ev = events.find(e => e.eventId === reg.eventId);
                  if (!ev) return null;
                  return (
                    <div 
                      key={reg.registrationId} 
                      onClick={() => setActiveTicket({ event: ev, registration: reg })} 
                      className="bg-[var(--nb-surface-accent)]/60 p-3 rounded-2xl flex justify-between items-center gap-3 cursor-pointer hover:bg-[var(--nb-surface-accent)] transition-colors"
                    >
                      <div className="min-w-0">
                        <h5 className="font-sans font-bold text-sm text-[var(--nb-content)] truncate">{ev.title}</h5>
                        <p className="font-mono text-[10px] text-[var(--nb-secondary)] mt-0.5">{ev.date} • {ev.venue.split(',')[0]}</p>
                      </div>
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full uppercase flex-shrink-0 ${
                        reg.status === 'Attended' 
                          ? 'nb-pill-green' 
                          : reg.status === 'Absent' 
                          ? 'nb-pill-coral' 
                          : 'nb-pill-yellow'
                      }`}>
                        {reg.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── DROPDOWN 4: DIGITAL E-CERTIFICATES LOG ── */}
      {user.role === 'student' && (
        <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
          {(() => {
            const certsWithStatus = attendedEvents.map((ev) => {
              const userCert = dbCertificates.find(c => 
                c.eventId === ev.eventId && 
                (c.studentId === user.uid || (user.rollNumber && c.rollNumber.toUpperCase() === user.rollNumber.toUpperCase()))
              );
              const isUnlocked = Boolean(userCert && userCert.status !== 'Revoked');
              const certId = userCert?.certificateId || '';
              const peersCount = dbCertificates.filter(c => c.eventId === ev.eventId).length;
              return { ev, userCert, isUnlocked, certId, peersCount };
            });

            const unlockedCerts = certsWithStatus.filter(c => c.isUnlocked);
            const lockedCerts = certsWithStatus.filter(c => !c.isUnlocked);

            return (
              <>
                <button
                  type="button"
                  onClick={() => toggleSection('certs')}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center flex-shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-sans font-bold text-sm text-[var(--nb-content)]">Digital Certificates</h4>
                      <p className="text-[11px] text-[var(--nb-secondary)] truncate">
                        {unlockedCerts.length} issued{lockedCerts.length > 0 ? ` • ${lockedCerts.length} pending` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--nb-surface-accent)] font-mono text-[10px] font-bold text-[var(--nb-content)]">
                      {unlockedCerts.length}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-[var(--nb-secondary)] transition-transform duration-200 ${openSections.certs ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {openSections.certs && (
                  <div className="px-4 pb-4 pt-2 border-t border-[var(--nb-divider)] space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-bold">
                          {unlockedCerts.length} Unlocked
                        </span>
                        {lockedCerts.length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--nb-surface-accent)] text-[var(--nb-secondary)] font-bold">
                            {lockedCerts.length} Awaiting
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setVerifyInitialId('');
                          setShowVerifyModal(true);
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-full bg-[#0B0B0D] text-[#DAFB71] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verify ID</span>
                      </button>
                    </div>

                {!isCertificatesEnabled ? (
                  <div 
                    className="bg-[var(--nb-surface)] p-4 text-center rounded-lg space-y-1"
                    style={{ border: '2px solid var(--nb-ink)' }}
                  >
                    <FileBadge className="w-5 h-5 mx-auto text-[var(--nb-secondary)]" />
                    <span className="nb-headline text-sm block">E-Certificates Temporarily Paused</span>
                    <p className="text-[10px] text-[var(--nb-secondary)] max-w-xs mx-auto">
                      The department administration has temporarily paused certificate viewing. Please check back soon.
                    </p>
                  </div>
                ) : attendedEvents.length === 0 ? (
                  <div 
                    className="bg-[var(--nb-surface)] p-5 text-center text-xs text-[var(--nb-secondary)] font-medium rounded-lg flex flex-col items-center gap-1"
                    style={{ border: '1.5px dashed var(--nb-ink)' }}
                  >
                    <FileBadge className="w-5 h-5 mb-1" />
                    <span>Certificates are issued post attending events and admin authorization.</span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {certsWithStatus.map(({ ev, userCert, isUnlocked, certId, peersCount }) => {
                      if (!isUnlocked) {
                        // LOCKED STATE
                        return (
                          <div 
                            key={ev.eventId} 
                            className="bg-[var(--nb-surface)] p-3.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden"
                            style={{ border: '1.5px dashed var(--nb-ink)' }}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div 
                                className="w-8 h-8 rounded bg-[var(--nb-surface-accent)] flex items-center justify-center shrink-0 mt-0.5"
                                style={{ border: '1px solid var(--nb-ink)' }}
                              >
                                <Lock className="w-4 h-4 text-amber-500" />
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h5 className="nb-headline text-sm truncate">{ev.title}</h5>
                                  <span className="nb-tag text-[8.5px] bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                    Locked
                                  </span>
                                  <span className="nb-tag-accent text-[8.5px]">
                                    Attended
                                  </span>
                                </div>

                                <p className="text-[10px] text-[var(--nb-secondary)] leading-snug">
                                  Attendance verified. Waiting for department administration to generate the certificate batch.
                                </p>

                                <div className="nb-label text-[9px] text-[var(--nb-secondary)]">
                                  Event Date: {ev.date} • Venue: {ev.venue || 'Campus Auditorium'}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 self-end sm:self-center">
                              <span 
                                className="nb-btn-ghost px-3 py-1 text-[10px] opacity-60 cursor-not-allowed inline-flex items-center gap-1.5"
                                style={{ border: '1px solid var(--nb-ink)' }}
                              >
                                <Lock className="w-3 h-3 text-amber-500" />
                                <span>Awaiting Batch</span>
                              </span>
                            </div>
                          </div>
                        );
                      }

                      // UNLOCKED STATE
                      return (
                        <div 
                          key={ev.eventId} 
                          className="bg-[var(--nb-surface)] p-3.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden transition-transform hover:-translate-y-0.5"
                          style={{ border: '2px solid var(--nb-ink)', boxShadow: 'var(--shadow-hard-sm)' }}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div 
                              className="w-8 h-8 rounded bg-[var(--nb-accent)] text-black flex items-center justify-center shrink-0 mt-0.5"
                              style={{ border: '1.5px solid var(--nb-ink)' }}
                            >
                              <FileBadge className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h5 className="nb-headline text-sm truncate">{ev.title}</h5>
                                <span className="nb-tag-accent text-[8.5px]">
                                  Official
                                </span>
                              </div>
                              
                              {/* Certificate ID Pill */}
                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(certId);
                                    setCopiedId(certId);
                                    setTimeout(() => setCopiedId(null), 2000);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-[var(--nb-surface-accent)] text-[var(--nb-content)] cursor-pointer transition-all active:scale-95"
                                  style={{ border: '1px solid var(--nb-ink)' }}
                                  title="Click to copy Certificate ID"
                                >
                                  <ShieldCheck className="w-2.5 h-2.5 text-[var(--nb-accent)]" />
                                  <span>ID: {certId}</span>
                                  {copiedId === certId ? (
                                    <span className="text-[var(--nb-accent)] font-bold">Copied!</span>
                                  ) : (
                                    <Copy className="w-2 h-2 text-[var(--nb-secondary)]" />
                                  )}
                                </button>

                                <span className="nb-label text-[9px] text-[var(--nb-secondary)]">
                                  Date: {ev.date}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button 
                              onClick={() => {
                                setActiveCertEvent(ev);
                                setShowPeersModal(true);
                              }}
                              className="nb-btn-ghost px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                              style={{ border: '1.5px solid var(--nb-ink)' }}
                              title="See who else got this certificate"
                            >
                              <Users className="w-3 h-3 text-[var(--nb-accent)]" />
                              <span>Recipients</span>
                              {peersCount > 0 && (
                                <span className="px-1.5 py-0.2 rounded bg-[var(--nb-ink)] text-[var(--nb-bg)] font-mono text-[8px] font-bold">
                                  {peersCount}
                                </span>
                              )}
                            </button>

                            <button 
                              onClick={() => setActiveCertEvent(ev)}
                              className="nb-btn px-3 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* ── DROPDOWN 5: SUPPORT, CONNECTED ACCOUNTS & APP SYNC ── */}
      <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('more')}
          className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FCE7F3] text-[#0B0B0D] flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-sans font-bold text-sm text-[var(--nb-content)]">Support, Google & App Sync</h4>
              <p className="text-[11px] text-[var(--nb-secondary)] truncate">
                Help Desk • {user.googleEmail ? 'Google Linked' : 'Link Google'} • PWA Updates
              </p>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 text-[var(--nb-secondary)] flex-shrink-0 transition-transform duration-200 ${openSections.more ? 'rotate-180' : ''}`} />
        </button>

        {openSections.more && (
          <div className="px-4 pb-4 pt-3 border-t border-[var(--nb-divider)] space-y-4">
            {/* DYNAMIC DEPARTMENT SUPPORT BOX */}
            <div className="bg-[var(--nb-surface-accent)]/60 p-4 rounded-2xl space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--nb-ink)]/20 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div 
              className="w-8 h-8 rounded bg-[var(--nb-surface-accent)] flex items-center justify-center text-[var(--nb-accent)]"
              style={{ border: '1.5px solid var(--nb-ink)' }}
            >
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h4 className="nb-headline text-base text-[var(--nb-content)]">
                {currentSupportInfo.title || "Help & Support Desk"}
              </h4>
              <span className="nb-label text-[9px] text-[var(--nb-secondary)]">
                {currentSupportInfo.badge || "OFFICIAL CHANNELS"}
              </span>
            </div>
          </div>

          {user.role === 'admin' && (
            <button
              onClick={() => setIsEditSupportModalOpen(true)}
              className="nb-btn-ghost px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              style={{ border: '1.5px solid var(--nb-ink)' }}
              title="Admin: Edit dynamic Support Box details"
            >
              <Edit3 className="w-3 h-3 text-[var(--nb-accent)]" />
              <span>Edit Box</span>
            </button>
          )}
        </div>

        {currentSupportInfo.subtitle && (
          <p className="text-xs text-[var(--nb-secondary)] leading-relaxed">
            {currentSupportInfo.subtitle}
          </p>
        )}

        {/* Contact channels grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          <a 
            href={`mailto:${currentSupportInfo.email}`}
            className="bg-[var(--nb-surface-accent)] hover:bg-[var(--nb-surface)] p-2.5 rounded flex items-center gap-2.5 transition-colors cursor-pointer"
            style={{ border: '1.5px solid var(--nb-ink)' }}
          >
            <div 
              className="w-7 h-7 rounded bg-[var(--nb-surface)] flex items-center justify-center text-[var(--nb-accent)] shrink-0"
              style={{ border: '1px solid var(--nb-ink)' }}
            >
              <Mail className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="nb-label text-[9px] text-[var(--nb-secondary)]">EMAIL SUPPORT</div>
              <div className="text-xs text-[var(--nb-content)] font-mono font-medium truncate">
                {currentSupportInfo.email}
              </div>
            </div>
          </a>

          <a 
            href={`tel:${currentSupportInfo.phone.replace(/\s+/g, '')}`}
            className="bg-[var(--nb-surface-accent)] hover:bg-[var(--nb-surface)] p-2.5 rounded flex items-center gap-2.5 transition-colors cursor-pointer"
            style={{ border: '1.5px solid var(--nb-ink)' }}
          >
            <div 
              className="w-7 h-7 rounded bg-[var(--nb-surface)] flex items-center justify-center text-[var(--nb-accent)] shrink-0"
              style={{ border: '1px solid var(--nb-ink)' }}
            >
              <Phone className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="nb-label text-[9px] text-[var(--nb-secondary)]">HOTLINE</div>
              <div className="text-xs text-[var(--nb-content)] font-mono font-medium truncate">
                {currentSupportInfo.phone}
              </div>
            </div>
          </a>
        </div>

        {(currentSupportInfo.location || currentSupportInfo.timing) && (
          <div 
            className="p-2.5 rounded flex items-center gap-2 text-xs text-[var(--nb-secondary)] bg-[var(--nb-surface-accent)]"
            style={{ border: '1px solid var(--nb-ink)' }}
          >
            <MapPin className="w-3.5 h-3.5 text-[var(--nb-accent)] shrink-0" />
            <span className="truncate">
              {currentSupportInfo.location}
              {currentSupportInfo.timing ? ` • ${currentSupportInfo.timing}` : ''}
            </span>
          </div>
        )}

        {/* Button to open full query desk modal */}
        <button
          onClick={() => onOpenSupportBox ? onOpenSupportBox() : null}
          className="w-full nb-btn-ghost py-2.5 px-3 text-xs font-bold justify-center cursor-pointer"
          style={{ border: '1.5px solid var(--nb-ink)' }}
        >
          <MessageSquare className="w-3.5 h-3.5 text-[var(--nb-accent)]" />
          <span>Open Full Support Desk & Submit Ticket</span>
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </button>
      </div>

      {/* GOOGLE ACCOUNT LINKING */}
      {true && (
        <div 
          className="bg-[var(--nb-surface)] p-4 rounded-lg space-y-2.5"
          style={{ border: '2px solid var(--nb-ink)', boxShadow: 'var(--shadow-hard-sm)' }}
        >
          <div className="flex items-center justify-between border-b border-[var(--nb-ink)]/20 pb-2">
            <h4 className="nb-label text-[10px] text-[var(--nb-secondary)]">CONNECTED ACCOUNTS</h4>
          </div>
          <div className="pt-1">
            {user.googleEmail ? (
              <div 
                className="flex items-center gap-3 bg-[var(--nb-surface-accent)] p-3 rounded"
                style={{ border: '1.5px solid var(--nb-ink)' }}
              >
                <div className="w-6 h-6 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                </div>
                <div className="overflow-hidden">
                  <p className="nb-label text-[9px] text-[var(--nb-secondary)]">GOOGLE CONNECTED</p>
                  <p className="text-xs text-[var(--nb-content)] font-mono truncate">{user.googleEmail}</p>
                </div>
              </div>
            ) : (
              <button 
                onClick={handleLinkGoogle}
                disabled={isLinkingGoogle}
                className="w-full nb-btn-ghost flex items-center justify-center gap-2 text-xs font-bold !min-h-[44px] cursor-pointer"
              >
                {isLinkingGoogle ? (
                  <span className="w-4 h-4 rounded-full border-2 border-neutral-400 border-t-black animate-spin"></span>
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                    <span>Connect Google Account</span>
                  </>
                )}
              </button>
            )}
            <p className="nb-label text-[9px] text-[var(--nb-secondary)] mt-2 text-center">
              Link your Google account to enable easy sign-in.
            </p>
          </div>
        </div>
      )}

      {/* PWA & AUTO-UPDATE STATUS CARD */}
      <div 
        className="bg-[var(--nb-surface)] p-4 rounded-lg space-y-3"
        style={{ border: '2px solid var(--nb-ink)', boxShadow: 'var(--shadow-hard-sm)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div 
              className="w-8 h-8 rounded bg-[var(--nb-surface-accent)] flex items-center justify-center text-[var(--nb-accent)] shrink-0"
              style={{ border: '1.5px solid var(--nb-ink)' }}
            >
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="nb-headline text-sm text-[var(--nb-content)]">PWA & APK Auto-Sync</span>
                <span className="nb-tag-accent text-[9px] font-bold">
                  Active
                </span>
              </div>
              <p className="text-[10px] text-[var(--nb-secondary)] truncate mt-0.5">
                {isStandalone ? 'Installed as Standalone App (Home Screen / APK)' : 'Running in Web Browser'}
              </p>
            </div>
          </div>

          <button
            onClick={async () => {
              setIsCheckingUpdate(true);
              setUpdateMessage(null);
              const res = await checkForAppUpdates();
              setIsCheckingUpdate(false);
              setUpdateMessage(res.message);
            }}
            disabled={isCheckingUpdate}
            className="nb-btn-ghost px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
            style={{ border: '1.5px solid var(--nb-ink)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            Check
          </button>
        </div>

        {updateMessage && (
          <div 
            className="text-[10px] text-[var(--nb-content)] bg-[var(--nb-surface-accent)] p-2 rounded text-center"
            style={{ border: '1px solid var(--nb-ink)' }}
          >
            {updateMessage}
          </div>
        )}

        <div className="text-[10px] text-[var(--nb-secondary)] leading-relaxed border-t border-[var(--nb-ink)]/15 pt-2.5 flex items-start gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[var(--nb-accent)] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[var(--nb-content)] font-bold">Automatic Live Updates:</strong> When updates are published on the website, this installed app (iOS Home Screen & Android PWA APK) automatically syncs new changes upon opening.
          </span>
        </div>
      </div>
          </div>
        )}
      </div>

      {/* LOGOUT BUTTON */}
      <button 
        onClick={onLogout}
        className="w-full min-h-[48px] rounded-full bg-white text-[#EE3D5A] font-sans text-xs font-bold uppercase tracking-wider border border-[#EE3D5A]/25 hover:bg-[#EE3D5A]/10 shadow-sm cursor-pointer transition-colors"
      >
        Sign Out Securely
      </button>

      {/* DIGITAL CERTIFICATE FULL SCREEN LIGHTBOX */}
      {activeCertEvent && (
        <div className="fixed inset-0 bg-black/80 print:bg-transparent z-50 flex flex-col justify-center items-center p-4 print:p-0 select-none">
          <div className="w-full max-w-lg flex flex-col justify-between max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex justify-end print-hide print:hidden">
              <button 
                type="button"
                onClick={() => setActiveCertEvent(null)}
                className="w-8 h-8 rounded-md bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] flex items-center justify-center border border-black/10 shadow-[var(--shadow-hard-sm)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer transition-all shrink-0"
                title="Close"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Printable Digital Certificate */}
            <div className="w-full">
              {(() => {
                const userCert = dbCertificates.find(c => 
                  c.eventId === activeCertEvent.eventId && 
                  (c.studentId === user.uid || (user.rollNumber && c.rollNumber.toUpperCase() === user.rollNumber.toUpperCase()))
                );

                if (!userCert || userCert.status === 'Revoked') {
                  return (
                    <div 
                      className="bg-[var(--nb-surface)] p-6 text-center space-y-3 rounded-lg"
                      style={{ border: '2px solid var(--nb-ink)', boxShadow: 'var(--shadow-hard)' }}
                    >
                      <div 
                        className="w-12 h-12 rounded bg-[var(--nb-surface-accent)] text-amber-500 flex items-center justify-center mx-auto"
                        style={{ border: '1.5px solid var(--nb-ink)' }}
                      >
                        <Lock className="w-6 h-6" />
                      </div>
                      <h4 className="nb-headline text-lg text-[var(--nb-content)]">Certificate is Locked</h4>
                      <p className="text-xs text-[var(--nb-secondary)] max-w-sm mx-auto leading-relaxed">
                        The department administrator has not generated the batch certificates for <strong>{activeCertEvent.title}</strong> yet.
                        Certificates are authorized in batches by the administrator after verifying attendance.
                      </p>
                      <button
                        onClick={() => setActiveCertEvent(null)}
                        className="nb-btn px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  );
                }

                const certId = userCert.certificateId;
                const peersCount = dbCertificates.filter(c => c.eventId === activeCertEvent.eventId).length;

                return (
                  <div className="space-y-3">
                    <CertificateCard 
                      className="print-cert-only"
                      template={certificateTemplate || DEFAULT_CERTIFICATE_TEMPLATE}
                      studentName={user.name}
                      rollNumber={user.rollNumber || ''}
                      event={activeCertEvent}
                      certificateId={certId}
                      issueDate={userCert.issueDate || activeCertEvent.date}
                      onViewPeers={() => setShowPeersModal(true)}
                      peersCount={peersCount}
                    />

                    <div className="print-hide print:hidden grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <button 
                        onClick={() => setShowPeersModal(true)}
                        className="w-full nb-btn-ghost py-2.5 px-3 text-xs font-bold justify-center cursor-pointer"
                        style={{ border: '1.5px solid var(--nb-ink)' }}
                      >
                        <Users className="w-3.5 h-3.5 text-[var(--nb-accent)]" />
                        <span>See Who Else Got This</span>
                        {peersCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-[var(--nb-ink)] text-[var(--nb-bg)] font-mono text-[9px] font-bold">
                            {peersCount}
                          </span>
                        )}
                      </button>

                      <button 
                        onClick={() => {
                          setVerifyInitialId(certId);
                          setShowVerifyModal(true);
                        }}
                        className="w-full nb-btn-ghost py-2.5 px-3 text-xs font-bold justify-center cursor-pointer"
                        style={{ border: '1.5px solid var(--nb-ink)' }}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--nb-accent)]" />
                        <span>Verify Credential ID</span>
                      </button>
                    </div>

                    <div className="print-hide print:hidden grid grid-cols-2 gap-2">
                      <button 
                        type="button"
                        onClick={async () => {
                          const el = document.getElementById('digital-certificate-card');
                          const safeTitle = (activeCertEvent.title || 'certificate').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                          try {
                            await downloadElementAsPng(el, `${safeTitle}-certificate-${certId}.png`);
                          } catch (e) {
                            console.error('Cert PNG export error:', e);
                            void notifyUser({ title: 'Export Failed', message: 'Could not save certificate image.', tone: 'rose' });
                          }
                        }}
                        className="w-full nb-btn-ghost py-2.5 px-3 text-xs font-bold uppercase tracking-wider justify-center cursor-pointer"
                        style={{ border: '1.5px solid var(--nb-ink)' }}
                      >
                        Save as Image
                      </button>
                      <button 
                        type="button"
                        onClick={async () => {
                          const el = document.getElementById('digital-certificate-card');
                          const safeTitle = (activeCertEvent.title || 'certificate').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                          try {
                            await downloadElementAsPdf(el, `${safeTitle}-certificate-${certId}.pdf`);
                          } catch (e) {
                            console.error('Cert PDF export error:', e);
                            window.print();
                          }
                        }}
                        className="w-full nb-btn py-2.5 px-3 text-xs font-bold uppercase tracking-wider justify-center cursor-pointer"
                      >
                        Save as PDF
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Certificate Recipients (Who Else Got This) Modal */}
      {showPeersModal && activeCertEvent && (
        <CertificateRecipientsModal
          isOpen={showPeersModal}
          onClose={() => setShowPeersModal(false)}
          eventTitle={activeCertEvent.title}
          eventDate={activeCertEvent.date}
          eventVenue={activeCertEvent.venue}
          certificates={dbCertificates.filter(c => c.eventId === activeCertEvent.eventId)}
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

      {activeTicket && (
        <EventTicketModal
          event={activeTicket.event}
          registration={registrations.find(r => r.registrationId === activeTicket.registration.registrationId) || activeTicket.registration}
          user={user}
          onClose={() => setActiveTicket(null)}
          branding={branding}
        />
      )}

      {/* Edit Support Box Modal (Admin only) */}
      {user.role === 'admin' && (
        <EditSupportBoxModal
          isOpen={isEditSupportModalOpen}
          onClose={() => setIsEditSupportModalOpen(false)}
          currentInfo={currentSupportInfo}
          onSaved={(updated) => {
            setCurrentSupportInfo(updated);
            if (onSupportInfoUpdated) {
              onSupportInfoUpdated(updated);
            }
          }}
        />
      )}
    </div>
  );
}
