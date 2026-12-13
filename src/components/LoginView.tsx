/// <reference types="vite/client" />
import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  Lock,
  User,
  ShieldAlert,
  KeyRound,
  Eye,
  EyeOff,
  ChevronDown,
  Layers,
  Sparkles,
  School,
  Zap,
  Award,
  Bell,
  Calendar,
  MapPin,
  Trophy,
  Users,
  X,
  ArrowRight,
  ExternalLink,
  Mail,
  ShieldCheck,
  Check,
  Linkedin
} from 'lucide-react';
import { UserProfile, AssociateMember, AppBranding, DEFAULT_BRANDING, Tenant, SUPER_ADMIN_EMAILS, DepartmentEvent, EventWinner, SupportInfo, PublicStats, AdminAuthRecord, PublicLeadershipEntry } from '../types';
import BrandLogo from './BrandLogo';
import UserAvatar from './UserAvatar';
import WinnerDetailsModal from './WinnerDetailsModal';
import { CrowdCanvas } from './ui/skiper-ui/skiper39';
import {
  auth,
  subscribeToTenants,
  findTenantByAdminEmail,
  findUserForLogin,
  createUserProfile,
  updateUserProfile,
  deleteUserProfile,
  fetchEvents,
  fetchAssociates,
  fetchUsersPublicSafe,
  fetchStaffUsers,
  countUniqueTenantMembers,
  extractTenantAdminAssignedLeadership,
  subscribeToEventWinners,
  subscribeToPlatformBranding,
  DEFAULT_PLATFORM_BRANDING,
  fetchAdminAuthRecord,
  createOrUpdateAdminAuthRecord,
  getAppConfig
} from '../firebase';
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { hashPassword, verifyPassword, recordUserActivity } from '../utils/auth';
import { getLocalDayDiff } from '../utils/dateUtils';
import { notifyUser } from '../utils/notify';
import { resolveTenantTheme, applyTenantTheme, setThemeColorMeta } from '../utils/themePresets';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile) => void;
  allUsers: UserProfile[];
  refreshUsers: () => void;
  branding?: AppBranding;
  activeTenantId?: string;
  onSelectTenant?: (tenantId: string) => void;
}

export default function LoginView({
  onLoginSuccess,
  allUsers,
  refreshUsers,
  branding = DEFAULT_BRANDING,
  activeTenantId = '',
  onSelectTenant
}: LoginViewProps) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const fromUrl = urlParams?.get('tenant') || urlParams?.get('t');
    return fromUrl || localStorage.getItem('notx_active_tenant') || activeTenantId || '';
  });

  const [platformBranding, setPlatformBranding] = useState<AppBranding>(DEFAULT_PLATFORM_BRANDING);

  // Subscribe to real-time master NOTX platform branding (controlled by Super Admin)
  useEffect(() => {
    const unsub = subscribeToPlatformBranding((brand) => {
      setPlatformBranding(brand);
    });
    return () => unsub();
  }, []);

  const [loginMode, setLoginMode] = useState<'student' | 'admin'>(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    return (urlParams?.get('mode') === 'admin' || urlParams?.get('admin') === 'true' || (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'))) ? 'admin' : 'student';
  });
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Tenant Admin Google SSO secondary password prompt state
  const [pendingGoogleAdmin, setPendingGoogleAdmin] = useState<{
    userProfile: UserProfile;
    tenant: Tenant;
    passwordHash?: string;
    googleEmail: string;
  } | null>(null);
  const [googleAdminPasswordInput, setGoogleAdminPasswordInput] = useState('');
  const [showGoogleAdminPassword, setShowGoogleAdminPassword] = useState(false);
  const [googleAdminPasswordError, setGoogleAdminPasswordError] = useState('');
  const [googleAdminPasswordLoading, setGoogleAdminPasswordLoading] = useState(false);

  const [rollNumberInput, setRollNumberInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Showcase states
  const [events, setEvents] = useState<DepartmentEvent[]>([]);
  const [winners, setWinners] = useState<EventWinner[]>([]);
  const [associates, setAssociates] = useState<AssociateMember[]>([]);
  const [publicUsers, setPublicUsers] = useState<UserProfile[]>([]);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [selectedShowcaseEvent, setSelectedShowcaseEvent] = useState<DepartmentEvent | null>(null);
  const [selectedShowcaseWinner, setSelectedShowcaseWinner] = useState<EventWinner | null>(null);
  const [showMobileAssociates, setShowMobileAssociates] = useState(false);
  const [showMobileCoordinators, setShowMobileCoordinators] = useState(false);
  const [isDeptPickerOpen, setIsDeptPickerOpen] = useState(false);
  const [tenantSupportInfo, setTenantSupportInfo] = useState<SupportInfo | null>(null);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotRoll, setForgotRoll] = useState('');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotErr, setForgotErr] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // Subscribe to real-time events, winners, associates, members & public stats for selected tenant showcase
  useEffect(() => {
    let isMounted = true;
    const cleanTid = (selectedTenantId || '').trim().toLowerCase();

    if (cleanTid) {
      try {
        const cached = localStorage.getItem(`notx_public_stats_${cleanTid}`);
        if (cached) setPublicStats(JSON.parse(cached) as PublicStats);
        else setPublicStats(null);
      } catch {
        setPublicStats(null);
      }

      fetchEvents(cleanTid)
        .then((evList) => {
          if (isMounted) setEvents(evList || []);
        })
        .catch((err) => console.warn('Error fetching showcase events:', err));

      fetchAssociates(cleanTid)
        .then((assocList) => {
          if (isMounted) setAssociates(assocList || []);
        })
        .catch((err) => console.warn('Error fetching showcase associates:', err));

      fetchUsersPublicSafe(cleanTid)
        .then(async (usersList) => {
          if (usersList.length > 0) return usersList;
          return await fetchStaffUsers(cleanTid);
        })
        .then((usersList) => {
          if (isMounted) setPublicUsers(usersList || []);
        })
        .catch(() => {
          if (isMounted) setPublicUsers([]);
        });

      getAppConfig(cleanTid)
        .then((cfg) => {
          if (isMounted) {
            setTenantSupportInfo(cfg?.supportInfo || null);
            if (cfg?.publicStats) {
              setPublicStats(cfg.publicStats);
            }
          }
        })
        .catch(() => {
          if (isMounted) setTenantSupportInfo(null);
        });
    } else {
      setEvents([]);
      setAssociates([]);
      setPublicUsers([]);
      setPublicStats(null);
      setTenantSupportInfo(null);
    }

    const unsubWinners = subscribeToEventWinners((winList) => {
      if (isMounted) setWinners(winList || []);
    }, cleanTid);

    return () => {
      isMounted = false;
      unsubWinners();
    };
  }, [selectedTenantId]);

  const selectedTenantIdRef = useRef(selectedTenantId);
  selectedTenantIdRef.current = selectedTenantId;
  const onSelectTenantRef = useRef(onSelectTenant);
  onSelectTenantRef.current = onSelectTenant;

  // Subscribe to real-time tenants once; notify parent only when resolved tenant actually changes
  useEffect(() => {
    const unsub = subscribeToTenants((list) => {
      setTenants(list);
      const activeTenants = list.filter(t => t.status === 'active');
      if (activeTenants.length > 0) {
        const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const fromUrl = urlParams?.get('tenant') || urlParams?.get('t');

        let targetTenant: Tenant | undefined;
        if (fromUrl) {
          targetTenant = activeTenants.find(
            t => t.tenantId.toLowerCase() === fromUrl.toLowerCase() ||
              t.shortCode?.toLowerCase() === fromUrl.toLowerCase()
          );
        }

        const currentSelected = selectedTenantIdRef.current;
        if (!targetTenant && currentSelected) {
          targetTenant = activeTenants.find(t => t.tenantId === currentSelected);
        }

        const chosen = targetTenant || activeTenants[0];
        if (chosen.tenantId !== currentSelected) {
          setSelectedTenantId(chosen.tenantId);
        }
        onSelectTenantRef.current?.(chosen.tenantId);
      } else if (selectedTenantIdRef.current !== '') {
        setSelectedTenantId('');
      }
    });
    return () => unsub();
  }, []);

  const handleTenantChange = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    localStorage.setItem('notx_active_tenant', tenantId);
    if (onSelectTenant) {
      onSelectTenant(tenantId);
    }
  };

  const selectedTenant = tenants.find(t => t.tenantId === selectedTenantId) || tenants[0];
  const displayAppName = selectedTenant
    ? (selectedTenant.branding?.appName || selectedTenant.name || platformBranding.appName || 'NOTX')
    : (platformBranding.appName || 'NOTX');
  const activeTenantBranding: AppBranding = selectedTenant?.branding
    ? { ...selectedTenant.branding, appName: displayAppName }
    : { ...platformBranding, appName: displayAppName };
  const currentTheme = resolveTenantTheme(activeTenantBranding);

  // Apply tenant theme to root CSS variables and keep iOS status bar theme-color crisp
  useEffect(() => {
    if (currentTheme) {
      applyTenantTheme(currentTheme);
    }
    const syncTopColor = () => {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
      const heroHex = currentTheme?.heroBg?.startsWith('#') ? currentTheme.heroBg : '#0B0B0D';
      setThemeColorMeta(isDesktop ? '#FFFFFF' : heroHex);
    };
    syncTopColor();
    window.addEventListener('resize', syncTopColor);
    return () => {
      window.removeEventListener('resize', syncTopColor);
      setThemeColorMeta('#FFFFFF');
    };
  }, [currentTheme]);

  const verifyPersonalUserPassword = async (targetUser: UserProfile, rawPass: string): Promise<boolean> => {
    const cleanPass = rawPass.trim();
    const userRoll = (targetUser.rollNumber || '').trim();
    const validCodes = [
      userRoll.toUpperCase(),
      userRoll.toLowerCase(),
      'notx@123',
      'Welcome@123',
      'NOTX@123',
      'welcome@123',
      'Admin@123',
      'admin@123'
    ].filter(Boolean);

    if (targetUser.password) {
      const check = await verifyPassword(cleanPass, targetUser.password);
      if (check.isValid) return true;

      if (cleanPass.toUpperCase() !== cleanPass) {
        const checkUp = await verifyPassword(cleanPass.toUpperCase(), targetUser.password);
        if (checkUp.isValid) return true;
      }
      if (cleanPass.toLowerCase() !== cleanPass) {
        const checkLow = await verifyPassword(cleanPass.toLowerCase(), targetUser.password);
        if (checkLow.isValid) return true;
      }
    }

    if (targetUser.isFirstLogin || !targetUser.password) {
      if (
        validCodes.includes(cleanPass) ||
        validCodes.includes(cleanPass.toUpperCase()) ||
        (userRoll && cleanPass.toUpperCase() === userRoll.toUpperCase())
      ) {
        return true;
      }
    }

    return false;
  };

  const completeUserLogin = (targetUser: UserProfile) => {
    const safeUser = { ...targetUser };
    if (safeUser.password) {
      delete safeUser.password;
    }
    recordUserActivity();
    onLoginSuccess(safeUser);
  };

  const isSuperAdminAccount = (
    targetUser?: Partial<UserProfile> | null,
    emailInput?: string,
    authRecord?: AdminAuthRecord | null
  ): boolean => {
    const cleanEmail = (emailInput || targetUser?.email || '').trim().toLowerCase();
    return Boolean(
      targetUser?.isSuperAdmin ||
      authRecord?.role === 'superadmin' ||
      (cleanEmail && SUPER_ADMIN_EMAILS.some((e) => e.toLowerCase() === cleanEmail))
    );
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawInput = rollNumberInput.trim();
    if (!rawInput || !password) {
      setError('Please enter your Roll Number / Email and Password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Check if selected tenant is deactivated
      if (selectedTenant && selectedTenant.status === 'inactive') {
        setError(`The association "${selectedTenant.name}" has been deactivated. Please contact your administrator.`);
        setLoading(false);
        return;
      }

      const cleanUpper = rawInput.toUpperCase();
      const cleanLower = rawInput.toLowerCase();

      // Directly look up user profile in Firestore (first in selected tenant, then workspace-wide)
      let foundUser = await findUserForLogin(rawInput, selectedTenantId);
      if (!foundUser) {
        foundUser = await findUserForLogin(rawInput);
      }
      if (!foundUser) {
        foundUser = allUsers.find(u => {
          const matchRoll = u.rollNumber && u.rollNumber.toUpperCase() === cleanUpper;
          const matchEmail = u.email && u.email.toLowerCase() === cleanLower;
          return matchRoll || matchEmail;
        });
      }

      if (foundUser && foundUser.tenantId && (!selectedTenantId || foundUser.tenantId.toLowerCase() !== selectedTenantId.toLowerCase())) {
        setSelectedTenantId(foundUser.tenantId);
        localStorage.setItem('notx_active_tenant', foundUser.tenantId);
        if (onSelectTenant) onSelectTenant(foundUser.tenantId);
      }

      if (!foundUser) {
        setError(`No account found for "${rawInput}". Please check your Roll Number, Username or Department.`);
        setLoading(false);
        return;
      }

      const foundAuthRecord = foundUser.email ? await fetchAdminAuthRecord(foundUser.email.toLowerCase()) : null;
      if (isSuperAdminAccount(foundUser, foundUser.email, foundAuthRecord)) {
        setError('Super Admin accounts cannot sign in through the Student portal. Switch to Admin Portal and continue with Google Sign-In.');
        setLoading(false);
        return;
      }

      // Direct Username / Roll Number / Email + Password Authentication
      let isValidPassword = false;
      const cleanPass = password.trim();
      const cleanEmail = (foundUser.email || '').toLowerCase();
      const matchedTenant = (foundUser.tenantId ? tenants.find(t => t.tenantId === foundUser.tenantId) : null) || selectedTenant;
      const isTrueAdminAccount = Boolean(
        foundUser.role === 'admin' ||
        (matchedTenant?.adminEmail && cleanEmail && matchedTenant.adminEmail.toLowerCase() === cleanEmail)
      );

      // A. Department Administrators
      if (isTrueAdminAccount) {
        const authRecord = foundAuthRecord || await fetchAdminAuthRecord(cleanEmail);
        const tenant = (authRecord?.tenantId ? tenants.find(t => t.tenantId === authRecord.tenantId) : null) || matchedTenant;

        const targetHash = authRecord?.passwordHash || (tenant as any)?.adminPasswordHash || foundUser.password;
        if (targetHash) {
          const verifyRes = await verifyPassword(cleanPass, targetHash);
          if (verifyRes.isValid) isValidPassword = true;
        }
        if (!isValidPassword && foundUser.password && foundUser.password !== targetHash) {
          isValidPassword = await verifyPersonalUserPassword(foundUser, cleanPass);
        }

        const deptCode = ((tenant?.shortCode || foundUser.tenantId || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
        const adminDefaults = [
          `Admin@${deptCode}2026`,
          `Admin@${deptCode}`,
          'Admin@123',
          'admin@123',
          'notx@123',
          'Welcome@123'
        ];

        if (!isValidPassword && (adminDefaults.includes(cleanPass) || cleanPass === foundUser.password)) {
          isValidPassword = true;
          const hashed = await hashPassword(cleanPass);
          await updateUserProfile(foundUser.uid, { password: hashed }).catch(() => {});
          if (foundUser.tenantId && cleanEmail) {
            await createOrUpdateAdminAuthRecord({
              email: cleanEmail,
              role: 'admin',
              tenantId: foundUser.tenantId,
              passwordHash: hashed,
              updated_at: new Date().toISOString()
            }).catch(() => {});
          }
        }
      }

      // B. Students & Student-Promoted Roles (Coordinator, Associate, President)
      if (!isValidPassword && !isTrueAdminAccount) {
        isValidPassword = await verifyPersonalUserPassword(foundUser, cleanPass);

        if (!isValidPassword && (foundUser.role === 'associate' || foundUser.role === 'president') && cleanEmail) {
          const authRecord = await fetchAdminAuthRecord(cleanEmail);
          if (authRecord?.passwordHash) {
            const verifyRes = await verifyPassword(cleanPass, authRecord.passwordHash);
            isValidPassword = verifyRes.isValid;
          }
        }
      }

      if (!isValidPassword) {
        if (!foundUser.isFirstLogin && foundUser.password) {
          setError('Invalid password. Please enter the password you set during initial setup.');
        } else {
          setError('Invalid password. Default password is your Roll Number or Welcome@123.');
        }
        setLoading(false);
        return;
      }

      completeUserLogin(foundUser);
    } catch (err: any) {
      console.error('Login error:', err);
      setError('Login error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawInput = adminEmailInput.trim();
    const cleanEmail = rawInput.toLowerCase();
    const cleanPass = adminPasswordInput.trim();

    if (!rawInput || !cleanPass) {
      setError('Please enter your Identifier (Email / Roll / Username) and Password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Check admin_auth record or tenant / superadmin authorization
      let authRecord = await fetchAdminAuthRecord(cleanEmail);
      let signedInViaFirebasePwd = false;

      // If strict Firestore rules blocked unauthenticated read on admin_auth, authenticate first to read own admin_auth policy
      if (!authRecord && cleanEmail.includes('@')) {
        try {
          await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
          signedInViaFirebasePwd = true;
          authRecord = await fetchAdminAuthRecord(cleanEmail);
        } catch {
          // Proceed cleanly to standard checks
        }
      }

      let matchedUser = allUsers.find(u =>
        (u.email?.toLowerCase() === cleanEmail || u.rollNumber?.toUpperCase() === rawInput.toUpperCase())
      );
      if (!matchedUser) {
        matchedUser = await findUserForLogin(rawInput, selectedTenantId);
      }
      if (!matchedUser) {
        matchedUser = await findUserForLogin(rawInput);
      }

      const resolvedSuperEmail = (matchedUser?.email || cleanEmail).trim().toLowerCase();
      const resolvedSuperAuth = resolvedSuperEmail === cleanEmail
        ? authRecord
        : await fetchAdminAuthRecord(resolvedSuperEmail);
      const isSuper = isSuperAdminAccount(matchedUser, cleanEmail, authRecord) || isSuperAdminAccount(matchedUser, resolvedSuperEmail, resolvedSuperAuth);

      // Strict Super Admin Gateway: Never accept hardcoded fallback passwords.
      // Only allow password login when explicitly enabled & hashed via Super Admin Security Console; otherwise require Google Sign-In.
      if (isSuper) {
        const effectiveAuth = resolvedSuperAuth || authRecord;
        const effectiveEmail = effectiveAuth?.email?.toLowerCase() || resolvedSuperEmail || cleanEmail;

        if (effectiveAuth?.status === 'inactive') {
          if (signedInViaFirebasePwd) await signOut(auth).catch(() => {});
          setError('This Super Admin account has been suspended.');
          setLoading(false);
          return;
        }

        if (!effectiveAuth?.allowPasswordLogin || !effectiveAuth?.passwordHash) {
          if (signedInViaFirebasePwd) await signOut(auth).catch(() => {});
          setError('Super Admin login requires Google Sign-In ("Continue with Google"). Password sign-in is disabled unless enabled inside the Super Admin Console.');
          setLoading(false);
          return;
        }

        const verifySuperRes = await verifyPassword(cleanPass, effectiveAuth.passwordHash);
        if (!verifySuperRes.isValid) {
          if (signedInViaFirebasePwd) await signOut(auth).catch(() => {});
          setError('Invalid Super Admin password. Please check your credentials or continue with Google Sign-In.');
          setLoading(false);
          return;
        }

        // Ensure Firebase Auth session is active so Firestore rules authorize SuperAdmin console writes
        if (!signedInViaFirebasePwd && auth.currentUser?.email?.toLowerCase() !== effectiveEmail) {
          await signInWithEmailAndPassword(auth, effectiveEmail, cleanPass).catch(() => {});
        }

        let superAdmin = allUsers.find(u => u.email.toLowerCase() === effectiveEmail && u.isSuperAdmin)
          || (matchedUser?.isSuperAdmin ? matchedUser : null);

        if (!superAdmin) {
          superAdmin = {
            uid: `superadmin_${effectiveEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
            name: effectiveAuth?.name || "Super Admin",
            email: effectiveEmail,
            googleEmail: effectiveEmail,
            role: 'admin',
            isSuperAdmin: true,
            tenantId: '',
            position: "Super Administrator",
            department: "NotX Connect Administration",
            responsibilities: "Platform control and tenant oversight",
            created_at: new Date().toISOString()
          };
          await createUserProfile(superAdmin).catch(() => {});
          refreshUsers();
        } else if (superAdmin.tenantId) {
          superAdmin.tenantId = '';
          updateUserProfile(superAdmin.uid, { tenantId: '' }).catch(console.warn);
        }
        completeUserLogin({ ...superAdmin, isSuperAdmin: true });
        return;
      }

      let tenant = (authRecord?.tenantId ? tenants.find(t => t.tenantId === authRecord.tenantId) : null)
        || await findTenantByAdminEmail(cleanEmail);

      const isPersonalMemberAccount = Boolean(
        matchedUser &&
        !isSuper &&
        !authRecord &&
        (!tenant || tenant.adminEmail?.toLowerCase() !== cleanEmail) &&
        ['student', 'coordinator', 'associate', 'president'].includes(matchedUser.role)
      );

      // Personal accounts (Students, Coordinators, Associates, Presidents) entering credentials in Admin Portal
      if (matchedUser && isPersonalMemberAccount) {
        if (matchedUser.tenantId) {
          const memberTenant = tenants.find(t => t.tenantId.toLowerCase() === matchedUser!.tenantId.toLowerCase());
          if (memberTenant?.status === 'inactive') {
            setError(`The association "${memberTenant.name}" has been deactivated by Super Admin.`);
            setLoading(false);
            return;
          }
        }

        const isMemberPassValid = await verifyPersonalUserPassword(matchedUser, cleanPass);
        if (isMemberPassValid) {
          completeUserLogin(matchedUser);
          return;
        } else {
          if (matchedUser.isFirstLogin || !matchedUser.password) {
            setError(`Invalid password. Default password is your Roll Number (${matchedUser.rollNumber || 'assigned roll'}) or Welcome@123.`);
          } else {
            setError('Invalid password. Please enter the password you set during initial setup.');
          }
          setLoading(false);
          return;
        }
      }

      if (!isSuper && !tenant && !authRecord && (!matchedUser || (!['admin', 'president', 'associate', 'coordinator'].includes(matchedUser.role) && !matchedUser.isSuperAdmin))) {
        if (signedInViaFirebasePwd) await signOut(auth).catch(() => {});
        setError(`No administrative account found for "${rawInput}". If you are a student, please switch to the Student Portal.`);
        setLoading(false);
        return;
      }

      if (tenant && tenant.status === 'inactive') {
        setError(`The association "${tenant.name}" has been deactivated by Super Admin.`);
        setLoading(false);
        return;
      }

      // 2. Direct Password verification against admin_auth, tenant, or profile
      let isPasswordValid = false;
      const targetHash = authRecord?.passwordHash || (tenant as any)?.adminPasswordHash;

      if (targetHash) {
        const verifyRes = await verifyPassword(cleanPass, targetHash);
        isPasswordValid = verifyRes.isValid;
      }

      if (!isPasswordValid) {
        // Check admin or associate user profile in Firestore
        const adminUser = matchedUser || allUsers.find(u =>
          (u.email?.toLowerCase() === cleanEmail || u.rollNumber?.toUpperCase() === rawInput.toUpperCase()) &&
          (u.role === 'admin' || u.role === 'president' || u.role === 'associate' || u.role === 'coordinator' || u.isSuperAdmin)
        );
        if (adminUser) {
          isPasswordValid = await verifyPersonalUserPassword(adminUser, cleanPass);
        }
      }

      // Fallback check against Firebase Auth if present
      if (!isPasswordValid) {
        try {
          await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
          isPasswordValid = true;
        } catch {
          // ignore
        }
      }

      // Check default department admin passwords for this tenant
      if (!isPasswordValid && tenant) {
        const deptCode = ((tenant.shortCode || tenant.tenantId || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
        const adminDefaults = [
          `Admin@${deptCode}2026`,
          `Admin@${deptCode}`,
          'Admin@123',
          'admin@123',
          'notx@123',
          'Welcome@123'
        ];
        if (adminDefaults.includes(cleanPass)) {
          isPasswordValid = true;
          const hashed = await hashPassword(cleanPass);
          const adminUser = matchedUser || allUsers.find(u =>
            (u.email?.toLowerCase() === cleanEmail || u.rollNumber?.toUpperCase() === rawInput.toUpperCase()) &&
            (u.role === 'admin' || u.role === 'president' || u.role === 'associate' || u.role === 'coordinator' || u.isSuperAdmin)
          );
          if (adminUser) {
            await updateUserProfile(adminUser.uid, { password: hashed }).catch(() => {});
          }
          await createOrUpdateAdminAuthRecord({
            email: cleanEmail,
            role: 'admin',
            tenantId: tenant.tenantId,
            passwordHash: hashed,
            updated_at: new Date().toISOString()
          }).catch(() => {});
        }
      }

      if (!isPasswordValid) {
        setError('Invalid administrator password. Please check your credentials.');
        setLoading(false);
        return;
      }

      // 3. Log in as Super Admin immediately
      if (isSuper) {
        let superAdmin = allUsers.find(u => u.email.toLowerCase() === cleanEmail && u.isSuperAdmin);
        if (!superAdmin) {
          superAdmin = {
            uid: `superadmin_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
            name: authRecord?.name || "Super Admin",
            email: cleanEmail,
            role: 'admin',
            isSuperAdmin: true,
            tenantId: '',
            position: "Super Administrator",
            department: "NotX Connect Administration",
            responsibilities: "Platform control and tenant oversight",
            created_at: new Date().toISOString()
          };
          await createUserProfile(superAdmin);
          refreshUsers();
        } else if (superAdmin.tenantId) {
          superAdmin.tenantId = '';
          updateUserProfile(superAdmin.uid, { tenantId: '' }).catch(console.warn);
        }
        completeUserLogin(superAdmin);
        return;
      }

      // 4. Log in as Tenant Admin or fallback matched elevated user
      if (tenant) {
        const cleanTid = tenant.tenantId.trim().toLowerCase();
        let tenantAdmin = allUsers.find(u =>
          (u.email?.toLowerCase() === cleanEmail || u.googleEmail?.toLowerCase() === cleanEmail) &&
          u.tenantId && u.tenantId.trim().toLowerCase() === cleanTid
        );

        if (!tenantAdmin) {
          tenantAdmin = {
            uid: `admin_${cleanTid}`,
            name: authRecord?.name || `${tenant.shortCode} Admin`,
            email: cleanEmail,
            role: 'admin',
            tenantId: tenant.tenantId,
            position: "Department Administrator",
            department: tenant.name,
            responsibilities: `Administrative access for ${tenant.name}`,
            created_at: new Date().toISOString()
          };
          await createUserProfile(tenantAdmin);
          refreshUsers();
        } else if (tenantAdmin.role !== 'admin') {
          await updateUserProfile(tenantAdmin.uid, { role: 'admin' });
          tenantAdmin.role = 'admin';
          refreshUsers();
        }
        completeUserLogin(tenantAdmin);
        return;
      }

      if (matchedUser) {
        completeUserLogin(matchedUser);
        return;
      }
    } catch (err: any) {
      console.error('Admin login exception:', err);
      setError(err?.message || 'An error occurred during admin sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const googleEmail = result.user.email?.toLowerCase();

      if (!googleEmail) {
        setError('No email found in Google account.');
        setLoading(false);
        return;
      }

      // Look up admin_auth record if exists
      const authRecord = await fetchAdminAuthRecord(googleEmail);

      // 1. Check Super Admin
      const isSuper = (authRecord?.role === 'superadmin') || SUPER_ADMIN_EMAILS.some(e => e.toLowerCase() === googleEmail);
      if (isSuper) {
        if (authRecord?.status === 'inactive') {
          setError('This Super Admin account has been suspended.');
          setLoading(false);
          return;
        }
        let superAdmin = allUsers.find(u => u.email.toLowerCase() === googleEmail && u.isSuperAdmin)
          || await findUserForLogin(googleEmail);
        if (!superAdmin || !superAdmin.isSuperAdmin) {
          superAdmin = {
            uid: result.user.uid,
            name: authRecord?.name || result.user.displayName || "Super Admin",
            email: googleEmail,
            googleEmail: googleEmail,
            role: 'admin',
            isSuperAdmin: true,
            tenantId: '',
            profile_pic: result.user.photoURL || "",
            position: "Super Administrator",
            department: "NotX Connect Administration",
            responsibilities: "Platform control and tenant oversight",
            created_at: new Date().toISOString()
          };
          await createUserProfile(superAdmin).catch(() => {});
          refreshUsers();
        } else if (superAdmin.tenantId) {
          superAdmin.tenantId = '';
          updateUserProfile(superAdmin.uid, { tenantId: '' }).catch(console.warn);
        }
        recordUserActivity();
        onLoginSuccess({ ...superAdmin, isSuperAdmin: true });
        return;
      }

      // 2. Check if this is an authorized Tenant Admin for any department
      let tenant = (authRecord?.tenantId ? tenants.find(t => t.tenantId === authRecord.tenantId) : null)
        || await findTenantByAdminEmail(googleEmail);

      if (tenant) {
        if (tenant.status === 'inactive') {
          setError(`The association "${tenant.name}" has been deactivated by Super Admin.`);
          return;
        }

        const cleanTid = tenant.tenantId.trim().toLowerCase();

        // Check if placeholder admin profile exists for this tenant
        const placeholderAdmin = allUsers.find(u =>
          u.tenantId && u.tenantId.trim().toLowerCase() === cleanTid &&
          u.uid.startsWith(`admin_${cleanTid}`) &&
          (u.email?.trim().toLowerCase() === googleEmail.toLowerCase())
        );

        let tenantAdmin = allUsers.find(u => u.uid === result.user.uid && u.tenantId && u.tenantId.trim().toLowerCase() === cleanTid);
        if (!tenantAdmin) {
          if (placeholderAdmin && placeholderAdmin.uid !== result.user.uid) {
            try {
              await deleteUserProfile(placeholderAdmin.uid);
            } catch (e) {
              console.warn('Placeholder admin cleanup:', e);
            }
          }

          tenantAdmin = {
            uid: result.user.uid,
            name: result.user.displayName || authRecord?.name || placeholderAdmin?.name || `${tenant.shortCode} Admin`,
            email: googleEmail,
            googleEmail: googleEmail,
            role: 'admin',
            tenantId: tenant.tenantId,
            profile_pic: result.user.photoURL || placeholderAdmin?.profile_pic || "",
            position: "Department Administrator",
            department: tenant.name,
            responsibilities: `Administrative access for ${tenant.name}`,
            created_at: placeholderAdmin?.created_at || new Date().toISOString()
          };
          await createUserProfile(tenantAdmin);
          refreshUsers();
        } else {
          if (tenantAdmin.role !== 'admin' || tenantAdmin.email.toLowerCase() !== googleEmail) {
            await updateUserProfile(tenantAdmin.uid, {
              role: 'admin',
              email: googleEmail,
              googleEmail: googleEmail
            });
            refreshUsers();
          }
        }

        // TENANT ADMIN GOOGLE SSO: Prompt for Admin Password verification!
        const pwdHash = authRecord?.passwordHash || (tenant as any)?.adminPasswordHash || tenantAdmin.password || '';
        setPendingGoogleAdmin({
          userProfile: tenantAdmin,
          tenant,
          passwordHash: pwdHash,
          googleEmail
        });
        setGoogleAdminPasswordInput('');
        setGoogleAdminPasswordError('');
        setLoading(false);
        return;
      }

      // 3. Check if user already manually linked their Google email in their profile (tenant-scoped)
      if (selectedTenant && selectedTenant.status === 'inactive') {
        setError(`The association "${selectedTenant.name}" has been deactivated.`);
        return;
      }
      const linkedStudent = allUsers.find(u =>
        u.googleEmail?.toLowerCase() === googleEmail &&
        u.tenantId === selectedTenantId
      );
      if (linkedStudent) {
        recordUserActivity();
        onLoginSuccess(linkedStudent);
        return;
      }

      // 4. If no linked account exists for this student in the selected tenant
      setError(`No account is linked to this Google email (${googleEmail}) in "${selectedTenant?.name || 'this department'}". Students must sign in using their Roll Number first and connect Google in Profile Settings.`);
    } catch (err: any) {
      console.error(err);
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        setError('Google sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyGoogleAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleAdmin) return;
    setGoogleAdminPasswordError('');
    const inputPwd = googleAdminPasswordInput.trim();
    if (!inputPwd) {
      setGoogleAdminPasswordError('Please enter your administrator password.');
      return;
    }

    setGoogleAdminPasswordLoading(true);
    try {
      // 1. Fetch latest admin auth record if available
      let targetHash = pendingGoogleAdmin.passwordHash;
      if (!targetHash) {
        const authRecord = await fetchAdminAuthRecord(pendingGoogleAdmin.googleEmail);
        targetHash = authRecord?.passwordHash || (pendingGoogleAdmin.tenant as any)?.adminPasswordHash || pendingGoogleAdmin.userProfile.password;
      }

      let isValid = false;
      if (targetHash) {
        const check = await verifyPassword(inputPwd, targetHash);
        isValid = check.isValid || (inputPwd === targetHash);
      } else {
        // Fallback: compare against plaintext if configured
        isValid = inputPwd === (pendingGoogleAdmin.tenant as any)?.adminPassword || inputPwd === pendingGoogleAdmin.userProfile.password;
      }
      if (!isValid && pendingGoogleAdmin.userProfile.password && pendingGoogleAdmin.userProfile.password !== targetHash) {
        const checkProfile = await verifyPassword(inputPwd, pendingGoogleAdmin.userProfile.password);
        isValid = checkProfile.isValid || (inputPwd === pendingGoogleAdmin.userProfile.password);
      }

      if (!isValid && pendingGoogleAdmin.tenant) {
        const deptCode = ((pendingGoogleAdmin.tenant.shortCode || pendingGoogleAdmin.tenant.tenantId || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
        const adminDefaults = [
          `Admin@${deptCode}2026`,
          `Admin@${deptCode}`,
          'Admin@123',
          'admin@123',
          'notx@123',
          'Welcome@123'
        ];
        if (adminDefaults.includes(inputPwd)) {
          isValid = true;
        }
      }

      if (!isValid) {
        setGoogleAdminPasswordError('Incorrect administrator password. Please check your credentials or contact Super Admin.');
        setGoogleAdminPasswordLoading(false);
        return;
      }

      // Password verified! If user had no passwordHash in admin_auth yet, backfill it now
      if (!pendingGoogleAdmin.passwordHash) {
        const newHash = await hashPassword(inputPwd);
        await createOrUpdateAdminAuthRecord({
          email: pendingGoogleAdmin.googleEmail.toLowerCase(),
          role: 'admin',
          tenantId: pendingGoogleAdmin.tenant.tenantId,
          passwordHash: newHash,
          updated_at: new Date().toISOString()
        });
      }

      recordUserActivity();
      onLoginSuccess(pendingGoogleAdmin.userProfile);
      setPendingGoogleAdmin(null);
    } catch (err: any) {
      console.error('Google admin verification error:', err);
      setGoogleAdminPasswordError('Failed to verify password. Please try again.');
    } finally {
      setGoogleAdminPasswordLoading(false);
    }
  };

  const handleSelfServiceReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg('');
    setForgotErr('');
    const cleanR = forgotRoll.trim().toUpperCase();
    if (!cleanR) {
      setForgotErr('Please enter your Roll Number.');
      return;
    }

    setForgotLoading(true);
    try {
      const found = await findUserForLogin(cleanR, selectedTenantId);
      if (!found) {
        setForgotErr(`No user found with Roll Number "${cleanR}" in ${selectedTenant?.name || 'this department'}.`);
        setForgotLoading(false);
        return;
      }

      const foundAuthRecord = found.email ? await fetchAdminAuthRecord(found.email.toLowerCase()) : null;
      if (isSuperAdminAccount(found, found.email, foundAuthRecord)) {
        setForgotErr('Super Admin credentials cannot be reset via public self-service. Use Google Sign-In and manage access inside the Super Admin Console.');
        setForgotLoading(false);
        return;
      }

      // Verification check: require at least 4 phone digits or matching registered/personal email
      const verifyCheck = forgotIdentifier.trim().toLowerCase();
      if (found.phone || found.personalEmail || found.email) {
        if (!verifyCheck) {
          setForgotErr('Please enter your registered phone number (last 4+ digits) or email to verify your identity.');
          setForgotLoading(false);
          return;
        }
        const cleanPhone = (found.phone || '').replace(/[^0-9]/g, '');
        const inputCleanPhone = verifyCheck.replace(/[^0-9]/g, '');
        const isEmailInput = verifyCheck.includes('@');
        const emailMatches = Boolean(
          (found.email && found.email.toLowerCase() === verifyCheck) ||
          (found.personalEmail && found.personalEmail.toLowerCase() === verifyCheck) ||
          (found.googleEmail && found.googleEmail.toLowerCase() === verifyCheck)
        );
        if (!isEmailInput && cleanPhone && inputCleanPhone.length < 4) {
          setForgotErr('Please enter at least the last 4 digits of your registered phone number.');
          setForgotLoading(false);
          return;
        }
        const phoneMatches = Boolean(
          !isEmailInput &&
          cleanPhone &&
          inputCleanPhone.length >= 4 &&
          cleanPhone.endsWith(inputCleanPhone)
        );

        if (!emailMatches && !phoneMatches) {
          setForgotErr('Verification details do not match the registered phone or email for this Roll Number.');
          setForgotLoading(false);
          return;
        }
      }

      // Reset password to default: student's roll number or department default
      const defaultPwd = cleanR;
      const hashedDefault = await hashPassword(defaultPwd);
      await updateUserProfile(found.uid, {
        password: hashedDefault,
        isFirstLogin: true
      });

      setForgotMsg(`Password reset successfully! Your new temporary password is your Roll Number: ${cleanR}. You will be prompted to choose a new password upon login.`);
      void notifyUser({
        title: 'Password Reset Complete',
        message: `Temporary password set to ${cleanR}. Sign in to choose a new password.`,
        tone: 'emerald',
        browserPush: true,
      });
      setForgotRoll('');
      setForgotIdentifier('');
    } catch (err: any) {
      console.error('Password reset failed:', err);
      setForgotErr('Failed to reset password. Please reach out to your department coordinator or admin.');
    } finally {
      setForgotLoading(false);
    }
  };

  const cleanSelectedTid = selectedTenantId ? selectedTenantId.trim().toLowerCase() : '';

  // Deduplicate public directory users + App.tsx users strictly within selected tenant
  const effectiveTenantUsers = (() => {
    const merged = new Map<string, UserProfile>();
    for (const u of [...(allUsers || []), ...(publicUsers || [])]) {
      if (u.isSuperAdmin || u.uid === 'admin_master') continue;
      if (cleanSelectedTid && (!u.tenantId || u.tenantId.trim().toLowerCase() !== cleanSelectedTid)) continue;
      const key = u.uid || (u.email || '').toLowerCase();
      if (key) merged.set(key, u);
    }
    return Array.from(merged.values());
  })();

  const tenantAssociates = associates.filter(
    a => cleanSelectedTid ? (a.tenantId && a.tenantId.trim().toLowerCase() === cleanSelectedTid) : true
  );

  const liveMemberCount = countUniqueTenantMembers(effectiveTenantUsers, tenantAssociates, cleanSelectedTid);
  const tenantMembersCount = Math.max(liveMemberCount, publicStats?.memberCount || 0);

  const tenantEvents = events.filter(
    e => cleanSelectedTid ? (e.tenantId && e.tenantId.trim().toLowerCase() === cleanSelectedTid) : true
  );

  const upcomingLiveEventsCount = tenantEvents.filter(e => {
    if (e.isRegistrationClosed) return false;
    const diff = getLocalDayDiff(e.date);
    return diff === null || diff >= 0;
  }).length;

  const tenantWinners = winners.filter(
    w => cleanSelectedTid ? (w.tenantId && w.tenantId.trim().toLowerCase() === cleanSelectedTid) : true
  );

  // Only show active Associates & Coordinators assigned in the Admin Console of the selected tenant
  const { assignedAssociates, assignedCoordinators } = effectiveTenantUsers.length > 0
    ? extractTenantAdminAssignedLeadership(effectiveTenantUsers, tenantAssociates, cleanSelectedTid)
    : {
        assignedAssociates: publicStats?.publicAssociates || ([] as PublicLeadershipEntry[]),
        assignedCoordinators: publicStats?.publicCoordinators || ([] as PublicLeadershipEntry[]),
      };

  const showcaseAssociates = assignedAssociates;

  const showcaseCoordinators = assignedCoordinators.map((coord) => {
    const cleanName = (coord.name || '').replace(/\s*\([^)]*\)\s*/g, '').trim() || coord.name;
    const matchedEvents = tenantEvents.filter(
      (ev) => Array.isArray(coord.assignedEvents) && coord.assignedEvents.includes(ev.eventId)
    );
    return {
      ...coord,
      name: cleanName,
      roleLabel: coord.position || 'Student Event Coordinator',
      department: coord.department || coord.branch || selectedTenant?.shortCode,
      events: matchedEvents,
    };
  });

  // Shared showcase renderer for Associate Member Badges & Coordinators (mobile collapsible dropdowns + desktop grid)
  const renderAssociateBadgeCards = (isMobile: boolean) => (
    showcaseAssociates.length === 0 ? (
      <div className="p-4 rounded-[18px] bg-[var(--nb-surface-accent)]/60 text-xs text-[var(--nb-secondary)] text-center">
        No associate members assigned in Admin Console for {selectedTenant?.shortCode || 'this department'} yet.
      </div>
    ) : (
      <div className={isMobile ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
        {showcaseAssociates.map((assoc) => {
          const cleanName = (assoc.name || '').replace(/\s*\([^)]*\)\s*/g, '').trim() || assoc.rollNumber || 'Associate';
          return (
            <div
              key={assoc.uid}
              className="bg-[var(--nb-surface)] border border-[var(--nb-divider)] rounded-[20px] p-3.5 sm:p-4 shadow-[var(--shadow-hard-sm)] flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--nb-divider)]">
                  <span className="font-mono text-[9px] font-black uppercase text-[var(--nb-secondary)] truncate">
                    {selectedTenant?.shortCode || 'NOTX'} • ID BADGE
                  </span>
                  {assoc.rollNumber && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0B0B0D] text-[#DAFB71] font-mono text-[9px] font-black shrink-0">
                      {assoc.rollNumber}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden bg-[var(--nb-surface-accent)] border border-[var(--nb-divider)] shrink-0">
                    <UserAvatar
                      src={assoc.profile_pic}
                      name={cleanName}
                      alt={cleanName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-sans font-extrabold text-sm text-[var(--nb-content)] truncate">
                      {cleanName}
                    </h4>
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[9px] font-black uppercase truncate max-w-full">
                      {assoc.position || 'Associate Member'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--nb-secondary)] leading-relaxed line-clamp-2">
                  {assoc.responsibilities?.trim() || (assoc.skills ? `Focus: ${assoc.skills}` : 'Active student association representative.')}
                </p>
              </div>

              <div className="pt-2 border-t border-[var(--nb-divider)] flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--nb-secondary)]">
                <span className="truncate">
                  {assoc.year || assoc.department || assoc.branch || selectedTenant?.shortCode}
                  {assoc.section ? ` · Sec ${assoc.section}` : ''}
                </span>
                {assoc.linkedin && (
                  <a
                    href={assoc.linkedin.startsWith('http') ? assoc.linkedin : `https://${assoc.linkedin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0047FF] text-white font-bold text-[9px] shrink-0"
                  >
                    <Linkedin className="w-2.5 h-2.5" />
                    Profile
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    )
  );

  const renderCoordinatorGridCards = (isMobile: boolean) => (
    showcaseCoordinators.length === 0 ? (
      <div className="p-4 rounded-[18px] bg-[var(--nb-surface-accent)]/60 text-xs text-[var(--nb-secondary)] text-center">
        No event coordinators assigned in Admin Console for {selectedTenant?.shortCode || 'this department'} yet.
      </div>
    ) : (
      <div className={isMobile ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'}>
        {showcaseCoordinators.map((coord) => (
          <div
            key={coord.uid}
            className="bg-[var(--nb-surface)] border border-[var(--nb-divider)] rounded-[20px] p-3.5 sm:p-4 shadow-[var(--shadow-hard-sm)] flex flex-col items-center text-center justify-between gap-2.5 min-w-0"
          >
            <div className="w-full flex flex-col items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#0047FF] font-mono text-[8.5px] font-black uppercase truncate max-w-full">
                {coord.roleLabel}
              </span>

              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-[var(--nb-surface-accent)] border border-[var(--nb-divider)] shrink-0">
                <UserAvatar
                  src={coord.profile_pic}
                  name={coord.name}
                  alt={coord.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="w-full min-w-0">
                <h4 className="font-sans font-extrabold text-xs sm:text-sm text-[var(--nb-content)] truncate">
                  {coord.name}
                </h4>
                <p className="font-mono text-[9.5px] font-bold text-[var(--nb-secondary)] truncate mt-0.5">
                  {coord.rollNumber || coord.department || selectedTenant?.shortCode}
                </p>
              </div>
            </div>

            {coord.events.length > 0 ? (
              <div className="w-full flex flex-wrap items-center justify-center gap-1 pt-2 border-t border-[var(--nb-divider)]">
                {coord.events.slice(0, 2).map((ev) => (
                  <button
                    key={ev.eventId}
                    type="button"
                    onClick={() => setSelectedShowcaseEvent(ev)}
                    className="px-2 py-0.5 rounded-full bg-[var(--nb-surface-accent)] hover:bg-[#DAFB71] text-[var(--nb-content)] font-mono text-[8.5px] font-bold truncate max-w-full cursor-pointer transition-colors"
                    title={`View ${ev.title}`}
                  >
                    {ev.title}
                  </button>
                ))}
                {coord.events.length > 2 && (
                  <span className="font-mono text-[8.5px] font-bold text-[var(--nb-secondary)]">
                    +{coord.events.length - 2}
                  </span>
                )}
              </div>
            ) : (
              <p className="w-full font-mono text-[9px] text-[var(--nb-secondary)] pt-2 border-t border-[var(--nb-divider)] truncate">
                {coord.department || selectedTenant?.shortCode}
                {coord.year ? ` · ${coord.year}` : ''}
                {coord.section ? ` · Sec ${coord.section}` : ''}
              </p>
            )}
          </div>
        ))}
      </div>
    )
  );

  const renderLeadershipAndCoordinatorsSection = (isMobile: boolean) => {
    if (isMobile) {
      return (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <div>
              <h2 className="mx-display text-lg text-[var(--nb-content)] leading-none">
                Associates &amp; Coordinators
              </h2>
              <p className="font-mono text-[10px] text-[var(--nb-secondary)] mt-0.5">
                Tap to view {selectedTenant?.shortCode || 'department'} team
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#0B0B0D] text-[#DAFB71] font-mono text-[9.5px] font-black shrink-0">
              {showcaseAssociates.length + showcaseCoordinators.length} ACTIVE
            </span>
          </div>

          {/* Dropdown 1: Associate Member Badges */}
          <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMobileAssociates((prev) => !prev)}
              aria-expanded={showMobileAssociates}
              className="w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#DAFB71] text-[#0B0B0D] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-sans font-extrabold text-sm text-[var(--nb-content)] truncate">
                    Associate Member Badges
                  </h3>
                  <p className="font-mono text-[10px] text-[var(--nb-secondary)] truncate">
                    {showcaseAssociates.length > 0
                      ? `${showcaseAssociates.length} active badge${showcaseAssociates.length === 1 ? '' : 's'} assigned`
                      : 'No associates assigned yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-[var(--nb-surface-accent)] font-mono text-[10px] font-black text-[var(--nb-content)]">
                  {showcaseAssociates.length}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--nb-secondary)] transition-transform duration-200 ${
                    showMobileAssociates ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>
            {showMobileAssociates && (
              <div className="px-3 pb-3 pt-1 border-t border-[var(--nb-divider)]">
                {renderAssociateBadgeCards(true)}
              </div>
            )}
          </div>

          {/* Dropdown 2: Department & Event Coordinators (2-column Grid) */}
          <div className="bg-[var(--nb-surface)] rounded-[22px] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMobileCoordinators((prev) => !prev)}
              aria-expanded={showMobileCoordinators}
              className="w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#EEF2FF] text-[#0047FF] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-sans font-extrabold text-sm text-[var(--nb-content)] truncate">
                    Department &amp; Event Coordinators
                  </h3>
                  <p className="font-mono text-[10px] text-[var(--nb-secondary)] truncate">
                    {showcaseCoordinators.length > 0
                      ? `${showcaseCoordinators.length} active coordinator${showcaseCoordinators.length === 1 ? '' : 's'}`
                      : 'No coordinators assigned yet'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-[var(--nb-surface-accent)] font-mono text-[10px] font-black text-[var(--nb-content)]">
                  {showcaseCoordinators.length}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--nb-secondary)] transition-transform duration-200 ${
                    showMobileCoordinators ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>
            {showMobileCoordinators && (
              <div className="px-3 pb-3 pt-2 border-t border-[var(--nb-divider)]">
                {renderCoordinatorGridCards(true)}
              </div>
            )}
          </div>
        </section>
      );
    }

    return (
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="mx-display text-2xl lg:text-3xl text-[var(--nb-content)] leading-none">
              Associates &amp; Coordinators
            </h2>
            <p className="font-mono text-xs font-semibold text-[var(--nb-secondary)] mt-1">
              {selectedTenant?.shortCode || 'Department'} leadership badges &amp; active event coordinators
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0B0B0D] text-[#DAFB71] font-mono text-[10px] font-black shrink-0">
            {showcaseAssociates.length} BADGES · {showcaseCoordinators.length} COORDS
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[var(--nb-secondary)] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#0047FF]" />
              Associate Member Badges
            </span>
            <span className="font-mono text-[10px] font-bold text-[var(--nb-secondary)]">
              {showcaseAssociates.length} Total
            </span>
          </div>
          {renderAssociateBadgeCards(false)}
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[var(--nb-secondary)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#0047FF]" />
              Department &amp; Event Coordinators
            </span>
            <span className="font-mono text-[10px] font-bold text-[var(--nb-secondary)]">
              {showcaseCoordinators.length} Active
            </span>
          </div>
          {renderCoordinatorGridCards(false)}
        </div>
      </section>
    );
  };

  // Reusable Login Form renderer (flat inside modal to prevent double padding/clipping)
  const renderLoginForm = (inModal: boolean = false) => (
    <div className={`w-full ${inModal ? 'p-0' : 'max-w-md mx-panel-layered p-5 sm:p-7'} relative transition-all`}>
      {/* Form Header */}
      <div className={`pb-3 border-b border-[var(--nb-divider)] ${inModal ? 'pr-10' : ''}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="mx-display text-xl sm:text-2xl tracking-tight text-[var(--nb-content)]">
            {loginMode === 'admin' ? 'Admin Portal' : 'Welcome Back'}
          </h2>
          <span
            className="font-mono font-bold text-[10px] uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1.5 flex-shrink-0"
            style={{
              background: loginMode === 'admin' ? '#DAFB71' : currentTheme.accent,
              color: loginMode === 'admin' ? '#0B0B0D' : currentTheme.accentFg
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
            {loginMode === 'admin' ? 'Admin' : (selectedTenant?.shortCode || 'NOTX')}
          </span>
        </div>
        <p className="text-xs font-medium text-[var(--nb-secondary)] mt-1">
          {loginMode === 'admin'
            ? 'Dual-auth gateway for department & super administrators'
            : 'Select your department and sign in to your workspace'}
        </p>
      </div>

      {/* Portal Mode Toggle: Student vs Admin */}
      <div className="grid grid-cols-2 gap-1.5 p-1 mt-3 bg-[var(--nb-surface-accent)] rounded-full">
        <button
          type="button"
          onClick={() => { setLoginMode('student'); setError(''); }}
          className={`min-h-[40px] py-1.5 px-3 rounded-full font-sans text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            loginMode === 'student'
              ? 'bg-[#0B0B0D] text-[#DAFB71] shadow-sm'
              : 'text-[var(--nb-secondary)] hover:text-[var(--nb-content)]'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Student
        </button>
        <button
          type="button"
          onClick={() => { setLoginMode('admin'); setError(''); }}
          className={`min-h-[40px] py-1.5 px-3 rounded-full font-sans text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            loginMode === 'admin'
              ? 'bg-[#0B0B0D] text-[#DAFB71] shadow-sm'
              : 'text-[var(--nb-secondary)] hover:text-[var(--nb-content)]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Admin
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mt-3 flex items-start gap-2.5 p-3 border border-black/10 rounded-lg bg-[var(--nb-coral)] text-white font-bold shadow-[var(--shadow-hard-sm)] w-full">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="text-xs sm:text-sm leading-snug">{error}</span>
        </div>
      )}

      {loginMode === 'admin' ? (
        /* Dedicated Admin Portal Dual-Auth Form */
        <form onSubmit={handleAdminLogin} className="space-y-3 mt-3">
          {/* 1. Admin Email / Roll Number / Username */}
          <div>
            <label htmlFor="notx-admin-identifier" className="mb-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--nb-content)]">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 shrink-0" />
                EMAIL / ROLL / USERNAME
              </span>
              <span className="text-[9px] font-mono font-bold text-[var(--nb-secondary)] tracking-wider shrink-0">
                ADMIN OR MEMBER ID
              </span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-content)] pointer-events-none" />
              <input
                id="notx-admin-identifier"
                name="adminIdentifier"
                type="text"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder="admin@college.edu or Roll No."
                className="w-full min-h-[44px] pl-10 pr-4 font-mono font-bold text-base sm:text-xs md:text-sm rounded-lg border-[2px] border-[var(--nb-ink)] bg-[var(--nb-surface)] text-[var(--nb-content)] shadow-[var(--shadow-hard-sm)] focus:shadow-[var(--shadow-hard-sm)] focus:translate-x-[-1px] focus:translate-y-[-1px] focus:outline-none transition-all placeholder:font-sans placeholder:text-neutral-400"
                autoComplete="username"
                required
              />
            </div>
          </div>

          {/* 2. Admin Password */}
          <div>
            <label htmlFor="notx-admin-password" className="mb-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--nb-content)]">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                PORTAL PASSWORD
              </span>
              <span className="text-[9px] font-mono font-bold text-[var(--nb-secondary)] tracking-wider shrink-0">
                ASSIGNED PASSWORD
              </span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-content)] pointer-events-none" />
              <input
                id="notx-admin-password"
                name="adminPassword"
                type={showAdminPassword ? 'text' : 'password'}
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] pl-10 pr-12 text-base sm:text-xs md:text-sm rounded-lg border-[2px] border-[var(--nb-ink)] bg-[var(--nb-surface)] text-[var(--nb-content)] shadow-[var(--shadow-hard-sm)] focus:shadow-[var(--shadow-hard-sm)] focus:translate-x-[-1px] focus:translate-y-[-1px] focus:outline-none transition-all placeholder:text-neutral-400"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowAdminPassword(!showAdminPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 cursor-pointer text-[var(--nb-content)] hover:text-[var(--nb-ink)]"
                aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
              >
                {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Admin Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-lg font-mono font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-black/10 shadow-[var(--shadow-hard-sm)] hover:shadow-[var(--shadow-hard-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 bg-amber-400 text-neutral-950"
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>SIGN IN AS ADMINISTRATOR</span>
              </>
            )}
          </button>

          {/* Admin Info Card */}
          <div
            className="p-2.5 sm:p-3 rounded-lg border-[2px] border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)] text-xs font-semibold leading-relaxed flex items-center gap-2.5 bg-amber-500/10 text-[var(--nb-content)]"
          >
            <ShieldCheck className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <p className="flex-1 text-[11px] leading-snug">
              Protected credential verification. Superadmins manage access in the Super Admin Console.
            </p>
          </div>

          {/* Neo-Brutalist Divider */}
          <div className="flex items-center gap-3 my-2.5">
            <div className="flex-1 h-[2px] bg-[var(--nb-ink)] opacity-25" />
            <span className="font-mono font-bold text-[10px] uppercase px-2.5 py-0.5 bg-[var(--nb-surface-accent)] text-[var(--nb-content)] rounded border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)]">
              OR GOOGLE ADMIN SSO
            </span>
            <div className="flex-1 h-[2px] bg-[var(--nb-ink)] opacity-25" />
          </div>

          {/* Google SSO Button for Admins */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-mono font-bold text-[11px] sm:text-xs uppercase tracking-wider bg-[var(--nb-surface)] text-[var(--nb-content)] border border-black/10 shadow-[var(--shadow-hard-sm)] hover:shadow-[var(--shadow-hard-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all cursor-pointer whitespace-nowrap"
          >
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>CONTINUE WITH GOOGLE</span>
          </button>
        </form>
      ) : (
        /* Student Login form */
        <form onSubmit={handleLogin} className="space-y-3 mt-3">
          {/* 1. Tenant Selector */}
          <div>
            <label htmlFor="notx-student-tenant" className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--nb-content)]">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                SELECT ASSOCIATION / TENANT
              </span>
            </label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-content)] pointer-events-none" />
              <select
                id="notx-student-tenant"
                name="tenantId"
                value={selectedTenantId}
                onChange={(e) => handleTenantChange(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-10 font-bold font-sans text-xs sm:text-sm rounded-lg border-[2px] border-[var(--nb-ink)] bg-[var(--nb-surface)] text-[var(--nb-content)] shadow-[var(--shadow-hard-sm)] focus:shadow-[var(--shadow-hard-sm)] focus:translate-x-[-1px] focus:translate-y-[-1px] focus:outline-none transition-all cursor-pointer appearance-none"
              >
                {tenants.filter(t => t.status === 'active').length === 0 ? (
                  <option value="">NOTX</option>
                ) : (
                  tenants.filter(t => t.status === 'active').map(t => (
                    <option key={t.tenantId} value={t.tenantId}>
                      {t.name} ({t.shortCode || t.tenantId})
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-[var(--nb-content)]" />
            </div>
          </div>

          {/* 2. Roll Number / Email / Username */}
          <div>
            <label htmlFor="notx-student-roll" className="mb-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--nb-content)]">
              <span>ROLL NUMBER / EMAIL</span>
              <span className="text-[9px] font-mono font-bold text-[var(--nb-secondary)] tracking-wider shrink-0">
                E.G. 23HM1A3354
              </span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-content)] pointer-events-none" />
              <input
                id="notx-student-roll"
                name="rollNumber"
                type="text"
                value={rollNumberInput}
                onChange={(e) => setRollNumberInput(e.target.value)}
                placeholder="23HM1A3354 or email"
                className="w-full min-h-[44px] pl-10 pr-4 font-mono font-bold text-base sm:text-xs md:text-sm rounded-lg border-[2px] border-[var(--nb-ink)] bg-[var(--nb-surface)] text-[var(--nb-content)] shadow-[var(--shadow-hard-sm)] focus:shadow-[var(--shadow-hard-sm)] focus:translate-x-[-1px] focus:translate-y-[-1px] focus:outline-none transition-all placeholder:normal-case placeholder:font-sans placeholder:text-neutral-400"
                autoComplete="username"
              />
            </div>
          </div>

          {/* 3. Password */}
          <div>
            <label htmlFor="notx-student-password" className="mb-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--nb-content)]">
              <span>PASSWORD</span>
              <span className="text-[9px] font-mono font-bold text-[var(--nb-secondary)] tracking-wider shrink-0">
                ROLL NO. OR CUSTOM
              </span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nb-content)] pointer-events-none" />
              <input
                id="notx-student-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] pl-10 pr-12 text-base sm:text-xs md:text-sm rounded-lg border-[2px] border-[var(--nb-ink)] bg-[var(--nb-surface)] text-[var(--nb-content)] shadow-[var(--shadow-hard-sm)] focus:shadow-[var(--shadow-hard-sm)] focus:translate-x-[-1px] focus:translate-y-[-1px] focus:outline-none transition-all placeholder:text-neutral-400"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 cursor-pointer text-[var(--nb-content)] hover:text-[var(--nb-ink)]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex justify-end mt-1">
              <button
                type="button"
                onClick={() => {
                  setForgotRoll(rollNumberInput);
                  setForgotMsg('');
                  setForgotErr('');
                  setShowForgotModal(true);
                }}
                className="text-[11px] font-mono font-bold text-[var(--nb-secondary)] hover:text-[var(--nb-content)] hover:underline cursor-pointer"
              >
                Forgot / Reset Password?
              </button>
            </div>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-lg font-mono font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-black/10 shadow-[var(--shadow-hard-sm)] hover:shadow-[var(--shadow-hard-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            style={{
              background: currentTheme.accent,
              color: currentTheme.accentFg
            }}
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                SIGN IN TO {selectedTenant?.shortCode || 'PORTAL'}
              </>
            )}
          </button>

          {/* Info Sticker Note */}
          <div
            className="p-2.5 sm:p-3 rounded-lg border-[2px] border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)] text-[11px] font-semibold leading-snug flex items-center gap-2.5"
            style={{
              background: currentTheme.subtleBg,
              color: 'var(--nb-content)'
            }}
          >
            <div className="w-2.5 h-2.5 rounded-full border border-[var(--nb-ink)] bg-amber-400 flex-shrink-0" />
            <p className="flex-1">
              Default password is your <strong>Roll Number</strong> or temporary password <strong>notx@123</strong>.
            </p>
          </div>

          {/* Neo-Brutalist Divider */}
          <div className="flex items-center gap-3 my-2.5">
            <div className="flex-1 h-[2px] bg-[var(--nb-ink)] opacity-25" />
            <span className="font-mono font-bold text-[10px] uppercase px-2.5 py-0.5 bg-[var(--nb-surface-accent)] text-[var(--nb-content)] rounded border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)]">
              LINKED GOOGLE SIGN-IN
            </span>
            <div className="flex-1 h-[2px] bg-[var(--nb-ink)] opacity-25" />
          </div>

          {/* Google Sign-in */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg font-mono font-bold text-xs uppercase tracking-wider bg-[var(--nb-surface)] text-[var(--nb-content)] border border-black/10 shadow-[var(--shadow-hard-sm)] hover:shadow-[var(--shadow-hard-sm)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all cursor-pointer whitespace-nowrap"
          >
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>CONTINUE WITH GOOGLE</span>
          </button>

          <p className="text-[10px] text-center font-mono font-medium text-[var(--nb-secondary)] leading-relaxed pt-0.5">
            Students must link Google in Profile settings before using Google SSO.
          </p>
        </form>
      )}

      {/* Forgot / Reset Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md bg-[var(--nb-surface)] rounded-xl p-5 sm:p-6 relative text-[var(--nb-content)]"
            style={{ border: '2.5px solid var(--nb-ink)', boxShadow: 'var(--shadow-hard-lg)' }}
          >
            <button
              type="button"
              onClick={() => {
                setShowForgotModal(false);
                setForgotMsg('');
                setForgotErr('');
              }}
              aria-label="Close password reset dialog"
              title="Close"
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-[var(--nb-ink)] bg-[var(--nb-surface-accent)] hover:bg-[var(--nb-ink)] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3 pr-8">
              <div className="p-2 rounded-lg bg-amber-400 text-neutral-900 border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)]">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="nb-headline text-base">Reset Account Password</h3>
                <p className="text-[11px] font-mono text-[var(--nb-secondary)] font-bold">
                  {selectedTenant?.name || 'Department Portal'}
                </p>
              </div>
            </div>

            {forgotMsg ? (
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-emerald-500/10 border-2 border-emerald-600 rounded-lg text-xs font-bold text-emerald-700 leading-relaxed">
                  {forgotMsg}
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full py-2.5 rounded-lg font-mono font-bold text-xs uppercase bg-[var(--nb-ink)] text-[var(--nb-surface)] border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)] cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleSelfServiceReset} className="space-y-3 pt-1">
                {forgotErr && (
                  <div className="p-2.5 bg-rose-500/10 border-2 border-rose-600 rounded-lg text-xs font-bold text-rose-600 leading-snug">
                    {forgotErr}
                  </div>
                )}

                <div>
                  <label htmlFor="notx-forgot-roll" className="block text-[11px] font-mono font-bold uppercase mb-1">
                    Student Roll Number *
                  </label>
                  <input
                    id="notx-forgot-roll"
                    name="forgotRoll"
                    type="text"
                    value={forgotRoll}
                    onChange={(e) => setForgotRoll(e.target.value.toUpperCase())}
                    placeholder="e.g. 23HM1A3354"
                    className="w-full py-2 px-3 text-xs font-mono font-bold rounded-lg border border-black/10 bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] focus:outline-none uppercase"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="notx-forgot-verify" className="block text-[11px] font-mono font-bold uppercase mb-1">
                    Registered Phone (Last 4+ digits) or Email *
                  </label>
                  <input
                    id="notx-forgot-verify"
                    name="forgotVerify"
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="e.g. 9876 or student@email.com"
                    className="w-full py-2 px-3 text-xs font-mono rounded-lg border border-black/10 bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] focus:outline-none"
                    required
                  />
                  <p className="text-[10px] text-[var(--nb-secondary)] mt-1 font-mono">
                    Verifies ownership to prevent unauthorized password resets.
                  </p>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="flex-1 py-2.5 rounded-lg font-mono font-bold text-xs uppercase bg-[var(--nb-surface-accent)] border border-black/10 shadow-[var(--shadow-hard-sm)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex-1 py-2.5 rounded-lg font-mono font-bold text-xs uppercase bg-amber-400 text-neutral-900 border border-black/10 shadow-[var(--shadow-hard-sm)] hover:bg-amber-300 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {forgotLoading ? (
                      <span className="w-4 h-4 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Reset to Default'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // Reusable Neo-Brutalist Footer for Mobile & Desktop
  const renderFooter = () => (
    <footer className="w-full border-t border-[var(--nb-divider)] bg-[var(--nb-surface)] text-[var(--nb-content)] mt-auto flex-shrink-0 transition-colors">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Column 1: Active Workspace / System Identity (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <h4 className="font-mono text-xs font-black uppercase tracking-wider text-[var(--nb-content)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 border border-[var(--nb-ink)]" />
              Platform Instance
            </h4>
            <div className="space-y-2 font-sans text-xs text-[var(--nb-secondary)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--nb-content)]">
                <School className="w-3.5 h-3.5 shrink-0 text-[var(--nb-secondary)]" />
                {selectedTenant?.institution || selectedTenant?.branding?.institution || 'NOTX Platform'}
              </p>
              <p className="font-mono text-[11px] text-[var(--nb-content)]">
                {selectedTenant ? `Current Tenant: ${selectedTenant.name} (${selectedTenant.shortCode})` : 'NOTX Platform'}
              </p>
              <p className="font-mono text-[10px] text-[var(--nb-secondary)] leading-normal pt-1">
                Unified single-page portal with tenant auto-routing and authenticated sessions.
              </p>
            </div>
          </div>

          {/* Column 2: Contact & Direct Support (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <h4 className="font-mono text-xs font-black uppercase tracking-wider text-[var(--nb-content)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 border border-[var(--nb-ink)]" />
              Contact & Support
            </h4>
            <p className="font-sans text-xs text-[var(--nb-secondary)]">
              Questions, onboarding assistance, or department tenant inquiries? Connect with platform administration directly:
            </p>

            {(() => {
              const associationEmail =
                tenantSupportInfo?.email ||
                selectedTenant?.supportInfo?.email ||
                selectedTenant?.adminEmail ||
                '';
              const platformSupportEmail = SUPER_ADMIN_EMAILS[0] || '';
              const showPlatformSupport =
                Boolean(platformSupportEmail) &&
                platformSupportEmail.toLowerCase() !== associationEmail.toLowerCase();

              return (
                <div className="flex flex-col gap-2.5 pt-1">
                  {/* Dynamic Tenant / Association Contact Email */}
                  {associationEmail && (
                    <a
                      href={`mailto:${associationEmail}`}
                      className="inline-flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border border-[var(--nb-divider)] bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] font-mono text-xs font-bold shadow-[var(--shadow-hard-sm)] transition-all cursor-pointer"
                      title={`Email ${selectedTenant?.name || 'Association'}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Mail className="w-4 h-4 shrink-0 text-[#0047FF]" />
                        <span className="truncate">{associationEmail}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--nb-surface-accent)] text-[9px] font-black uppercase text-[var(--nb-secondary)] shrink-0">
                        {selectedTenant?.shortCode || 'TENANT'}
                      </span>
                    </a>
                  )}

                  {/* Platform Support Mail Link */}
                  {showPlatformSupport && (
                    <a
                      href={`mailto:${platformSupportEmail}`}
                      className="inline-flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border border-[var(--nb-divider)] bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] font-mono text-xs font-bold shadow-[var(--shadow-hard-sm)] transition-all cursor-pointer"
                      title="Send Email to NOTX Support"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Mail className="w-4 h-4 shrink-0 text-red-500" />
                        <span className="truncate">{platformSupportEmail}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--nb-surface-accent)] text-[9px] font-black uppercase text-[var(--nb-secondary)] shrink-0">
                        SUPPORT
                      </span>
                    </a>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Bottom Bar: Unified Association Management & Attribution */}
        <div className="mt-8 pt-5 border-t border-[var(--nb-divider)] flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-[var(--nb-secondary)] text-center sm:text-left">
          <p className="flex items-center gap-1.5 font-semibold text-[var(--nb-content)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Unified Association Management
          </p>
          <p>Powered by ThinkBotz &amp; Galat Family</p>
        </div>
      </div>
    </footer>
  );

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────
          1. MOBILE VIEW (< 1024px)
          Preserved 100% identically with unified continuous scroll
         ───────────────────────────────────────────────────────────── */}
      <div className="lg:hidden h-full min-h-[100dvh] w-full flex flex-col overflow-y-auto overflow-x-hidden no-scrollbar overscroll-y-contain bg-[var(--nb-bg)] text-[var(--nb-content)] select-none [-webkit-overflow-scrolling:touch]">

        {/* ── MOBILE FULL-VIEW EDITORIAL HERO (CultVibe × Hyperactive) ── */}
        <div
          className="flex-shrink-0 flex flex-col justify-between min-h-[100dvh] px-5 pb-0 transition-colors duration-300 relative rounded-b-[38px] shadow-[0_20px_44px_-10px_rgba(11,11,13,0.25)] overflow-hidden"
          style={{
            background: currentTheme.heroBg,
            color: currentTheme.heroFg,
            paddingTop: 'max(24px, calc(env(safe-area-inset-top, 0px) + 12px))'
          }}
        >
          {/* Subtle Dot Matrix Texture */}
          <div
            className="absolute inset-0 pointer-events-none opacity-10"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1.5px, transparent 1.5px)',
              backgroundSize: '20px 20px'
            }}
          />

          {/* Evenly Distributed Full-Viewport Hero Content */}
          <div className="relative z-10 flex-1 flex flex-col justify-evenly gap-3 py-2 w-full">
            {/* Top Row: Selected Department Logo + Status + Primary Sign In Button */}
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-2xl bg-white shadow-md flex-shrink-0">
                  <BrandLogo branding={activeTenantBranding} size="md" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs font-mono text-[9px] font-bold uppercase tracking-wider">
                      {selectedTenant?.shortCode || 'NOTX'}
                    </span>
                    {selectedTenant?.status === 'active' && (
                      <span className="px-2 py-0.5 rounded-full bg-[#0B0B0D]/80 text-[#DAFB71] font-mono text-[8.5px] font-bold uppercase inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#DAFB71] animate-pulse" />
                        LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[10.5px] font-semibold opacity-75 truncate mt-0.5">
                    {selectedTenant?.branding?.subtitle ? `${selectedTenant.branding.subtitle} Portal` : 'Official Association Portal'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => { setLoginMode('student'); setIsLoginModalOpen(true); }}
                className="min-h-[42px] px-4 py-2 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-sans text-xs font-extrabold flex items-center gap-1.5 flex-shrink-0 shadow-md active:scale-95 transition-transform cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            </div>

            {/* Title & Feature Pills */}
            <div className="space-y-2.5">
              <h1
                className="mx-display leading-[0.95] tracking-tight break-words text-4xl xs:text-[44px]"
                style={{ color: currentTheme.heroFg }}
              >
                {selectedTenant?.name || 'NOTX'}
              </h1>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-1 rounded-full bg-[#F472B6] text-[#0B0B0D] font-mono text-[8.5px] font-black uppercase inline-flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5" />
                  Digital Passes
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#0047FF] text-white font-mono text-[8.5px] font-black uppercase inline-flex items-center gap-1">
                  <Bell className="w-2.5 h-2.5" />
                  Live Notices
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[8.5px] font-black uppercase inline-flex items-center gap-1">
                  <Award className="w-2.5 h-2.5" />
                  Wall of Fame
                </span>
              </div>
            </div>

            {/* Department Selector Card (Placed in Hero for Instant Access) */}
            <button
              type="button"
              onClick={() => setIsDeptPickerOpen(true)}
              className="w-full text-left rounded-[22px] bg-white/95 text-[#0B0B0D] p-3 shadow-md flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#0047FF] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#52525B]">
                      Switch Department
                    </span>
                    {selectedTenant?.shortCode && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[8px] font-black uppercase">
                        {selectedTenant.shortCode}
                      </span>
                    )}
                  </div>
                  <p className="font-sans font-extrabold text-xs sm:text-sm text-[#0B0B0D] truncate mt-0.5">
                    {selectedTenant?.name || 'NOTX'}
                  </p>
                </div>
              </div>
              <span className="w-8 h-8 rounded-full bg-[#0B0B0D]/10 text-[#0B0B0D] flex items-center justify-center shrink-0">
                <ChevronDown className="w-4 h-4" />
              </span>
            </button>

            {/* Association Notice Card */}
            <div className="rounded-[24px] bg-white/95 text-[#0B0B0D] p-4 shadow-md space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#52525B] inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#0047FF]" />
                  Association Notice
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[8.5px] font-black uppercase">
                  Latest
                </span>
              </div>
              <p className="font-sans text-xs font-semibold text-[#0B0B0D] leading-relaxed">
                {selectedTenant?.branding?.loginHeroText || 'Universal department pass verification, live notifications, and digital credentials.'}
              </p>
            </div>

            {/* Expressive 3 Department Stat Cards */}
            <div className="grid grid-cols-3 gap-2.5 w-full">
              <div className="py-3.5 px-2 rounded-[22px] bg-white/95 text-[#0B0B0D] shadow-md flex flex-col items-center justify-center text-center">
                <span className="w-2 h-2 rounded-full bg-[#0047FF] mb-1" />
                <span className="mx-metric text-xl font-black leading-none">{tenantMembersCount}</span>
                <span className="font-mono text-[8.5px] font-bold text-[#52525B] uppercase tracking-wider mt-1">Members</span>
              </div>
              <div className="py-3.5 px-2 rounded-[22px] bg-[#DAFB71] text-[#0B0B0D] shadow-md flex flex-col items-center justify-center text-center">
                <span className="w-2 h-2 rounded-full bg-[#0B0B0D] mb-1" />
                <span className="mx-metric text-xl font-black leading-none">{tenantEvents.length}</span>
                <span className="font-mono text-[8.5px] font-bold text-[#0B0B0D]/80 uppercase tracking-wider mt-1">Events</span>
              </div>
              <div className="py-3.5 px-2 rounded-[22px] bg-white/95 text-[#0B0B0D] shadow-md flex flex-col items-center justify-center text-center">
                <span className="w-2 h-2 rounded-full bg-[#F472B6] mb-1" />
                <span className="mx-metric text-xl font-black leading-none">{tenantWinners.length}</span>
                <span className="font-mono text-[8.5px] font-bold text-[#52525B] uppercase tracking-wider mt-1">Honorees</span>
              </div>
            </div>

            {/* Affiliated Institution Card */}
            {(selectedTenant?.institution || selectedTenant?.branding?.institution) && (
              <div className="rounded-[22px] bg-white/95 text-[#0B0B0D] p-3.5 shadow-md flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#0047FF] text-white flex items-center justify-center shrink-0">
                  <School className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#52525B] block">
                    Affiliated Institution
                  </span>
                  <p className="font-sans font-extrabold text-xs text-[#0B0B0D] truncate">
                    {selectedTenant?.institution || selectedTenant?.branding?.institution}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Zone 3: Mobile Animated Crowd Canvas */}
          <div className="relative w-[calc(100%+2.5rem)] -mx-5 mt-2 h-[165px] sm:h-[190px] pointer-events-none overflow-hidden">
            <CrowdCanvas
              src="/images/peeps/all-peeps.png"
              rows={15}
              cols={7}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* ── MOBILE SHOWCASE (Events & Wall of Fame; Dept Switcher & Sign-In in Hero) ── */}
        <div className="relative z-20 flex-1 flex flex-col px-4 pt-5 pb-8 space-y-5">

          {/* Mobile Events Showcase Carousel */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="mx-display text-lg text-[var(--nb-content)] leading-none">Department Events</h2>
                <p className="font-mono text-[10px] text-[var(--nb-secondary)] mt-0.5">
                  Active workshops, hackathons &amp; fests
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black">
                {upcomingLiveEventsCount > 0 ? `${upcomingLiveEventsCount} LIVE` : `${tenantEvents.length} EVENTS`}
              </span>
            </div>

            {tenantEvents.length === 0 ? (
              <div className="p-6 rounded-[24px] bg-[var(--nb-surface)] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] text-center space-y-2">
                <Calendar className="w-7 h-7 text-[#0047FF] mx-auto" />
                <h4 className="font-sans font-extrabold text-sm text-[var(--nb-content)]">No Active Events Yet</h4>
                <p className="text-xs text-[var(--nb-secondary)] leading-relaxed">
                  Upcoming department events will appear here. Tap <span className="font-bold text-[var(--nb-content)]">Sign In</span> above to access your portal.
                </p>
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {tenantEvents.slice(0, 6).map((ev) => (
                  <div
                    key={ev.eventId}
                    onClick={() => setSelectedShowcaseEvent(ev)}
                    className="snap-start shrink-0 w-[260px] bg-[var(--nb-surface)] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] rounded-[24px] overflow-hidden flex flex-col cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <div className="h-32 w-full bg-[var(--nb-surface-accent)] relative overflow-hidden">
                      {ev.posterImage ? (
                        <img src={ev.posterImage} alt={ev.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Calendar className="w-7 h-7 text-[var(--nb-secondary)]" />
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0B0B0D]/85 text-[#DAFB71] font-mono text-[9px] font-bold uppercase backdrop-blur-xs">
                        {ev.category}
                      </span>
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                      <h3 className="font-sans font-extrabold text-sm text-[var(--nb-content)] leading-snug line-clamp-2">
                        {ev.title}
                      </h3>
                      <div className="space-y-1 text-[10px] font-mono text-[var(--nb-secondary)]">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-[#0047FF] shrink-0" />
                          <span className="truncate">{ev.date}{ev.startTime ? ` · ${ev.startTime}` : ''}</span>
                        </div>
                        {ev.venue && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-[#0047FF] shrink-0" />
                            <span className="truncate">{ev.venue}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Mobile Wall of Fame Carousel */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="mx-display text-lg text-[var(--nb-content)] leading-none">Wall of Fame</h2>
                <p className="font-mono text-[10px] text-[var(--nb-secondary)] mt-0.5">
                  Merit honorees &amp; winners
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#0B0B0D] text-white font-mono text-[10px] font-bold flex items-center gap-1">
                <Trophy className="w-3 h-3 text-[#DAFB71]" />
                {tenantWinners.length}
              </span>
            </div>

            {tenantWinners.length === 0 ? (
              <div className="p-5 rounded-[24px] bg-[var(--nb-surface)] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#DAFB71] text-[#0B0B0D] flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-sans font-extrabold text-sm text-[var(--nb-content)]">Achievers Being Verified</h4>
                  <p className="text-[11px] text-[var(--nb-secondary)] leading-snug">
                    Departmental hackathon &amp; fest winners will appear here.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {tenantWinners.slice(0, 8).map((w) => (
                  <button
                    type="button"
                    key={w.winnerId}
                    onClick={() => setSelectedShowcaseWinner(w)}
                    className="snap-start shrink-0 w-[195px] p-3.5 rounded-[22px] bg-[var(--nb-surface)] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] flex flex-col items-center text-center space-y-2 cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <span className="px-2 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[9px] font-black uppercase">
                      {w.position || 'Honoree'}
                    </span>
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--nb-surface-accent)] border border-[var(--nb-divider)] shrink-0">
                      <UserAvatar src={w.studentPhoto} name={w.studentName} alt={w.studentName} className="w-full h-full object-cover" />
                    </div>
                    <div className="w-full min-w-0">
                      <h4 className="font-sans font-extrabold text-xs text-[var(--nb-content)] truncate">{w.studentName}</h4>
                      {w.rollNumber && (
                        <p className="font-mono text-[9px] font-bold text-[var(--nb-secondary)] truncate">{w.rollNumber}</p>
                      )}
                      <p className="font-mono text-[9px] font-bold text-[#0047FF] truncate mt-0.5">{w.prizeTitle || 'Merit'}</p>
                      {w.eventTitle && (
                        <p className="font-mono text-[8.5px] text-[var(--nb-secondary)] truncate">{w.eventTitle}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Mobile Associate Member Badges & Coordinators */}
          {renderLeadershipAndCoordinatorsSection(true)}

        </div>

        {/* ── MOBILE FOOTER ── */}
        {renderFooter()}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. DESKTOP VIEW (≥ 1024px)
          High-Octane Department Showcase: Events, Wall of Fame, Live Stats
         ───────────────────────────────────────────────────────────── */}
      <div className="hidden lg:flex flex-col h-full min-h-0 flex-1 w-full bg-[var(--nb-bg)] text-[var(--nb-content)] select-none overflow-y-auto overflow-x-hidden">

        {/* ── DESKTOP STICKY TOP NAVBAR ── */}
        <header className="sticky top-0 z-40 bg-[var(--nb-surface)] border-b border-[var(--nb-divider)] px-8 py-3.5 flex items-center justify-between gap-4 flex-shrink-0">

          {/* Left: Selected Department Brand + Identity */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-1.5 rounded-2xl bg-white border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] flex-shrink-0">
              <BrandLogo branding={activeTenantBranding} size="sm" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="mx-display text-lg tracking-tight text-[var(--nb-content)] truncate">
                  {selectedTenant?.name || platformBranding.appName || 'NOTX'}
                </span>
                <span className="font-mono font-black text-[9.5px] uppercase px-2.5 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] shrink-0">
                  {selectedTenant?.shortCode || 'NOTX'}
                </span>
                {selectedTenant?.status === 'active' && (
                  <span className="font-mono font-bold text-[9px] uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 inline-flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE
                  </span>
                )}
              </div>
              <p className="font-mono text-[10px] text-[var(--nb-secondary)] font-semibold truncate max-w-xs">
                {selectedTenant?.institution || selectedTenant?.branding?.institution || platformBranding.institution || 'NotX Connect'}
              </p>
            </div>
          </div>

          {/* Center: Department Switcher Pill (Custom Picker Trigger) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDeptPickerOpen(true)}
              className="flex items-center gap-2.5 pl-3 pr-3.5 py-2 rounded-full border border-[var(--nb-divider)] bg-[var(--nb-surface)] hover:bg-[var(--nb-surface-accent)] shadow-[var(--shadow-hard-sm)] cursor-pointer transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-[#0047FF] shrink-0" />
              <span className="font-mono text-[10px] font-bold uppercase text-[var(--nb-secondary)] shrink-0">DEPT:</span>
              <span className="font-sans font-extrabold text-xs text-[var(--nb-content)] max-w-[220px] truncate">
                {selectedTenant ? `${selectedTenant.name}${selectedTenant.shortCode && selectedTenant.shortCode !== selectedTenant.name ? ` (${selectedTenant.shortCode})` : ''}` : 'NOTX'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--nb-secondary)] shrink-0" />
            </button>
          </div>

          {/* Right: Clean Sign In & Admin Pill Buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => { setLoginMode('admin'); setIsLoginModalOpen(true); }}
              className="min-h-[40px] px-4 py-2 rounded-full font-mono font-bold text-[11px] uppercase tracking-wider border border-[var(--nb-divider)] bg-[var(--nb-surface-accent)] text-[var(--nb-content)] hover:bg-[var(--nb-divider)]/60 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Administrator Portal"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0047FF]" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => { setLoginMode('student'); setIsLoginModalOpen(true); }}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#0B0B0D] text-[#DAFB71] font-sans font-extrabold text-xs tracking-wide shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        </header>

        {/* ── DESKTOP HERO BANNER & LIVE STATS STRIP (CultVibe Curved Editorial Hero) ── */}
        <section
          className="relative px-8 lg:px-14 pt-14 lg:pt-20 pb-36 lg:pb-44 min-h-[560px] lg:min-h-[620px] rounded-b-[44px] shadow-[0_20px_50px_-12px_rgba(11,11,13,0.22)] flex-shrink-0 overflow-hidden flex items-start"
          style={{ background: currentTheme.heroBg, color: currentTheme.heroFg }}
        >
          {/* Dot Matrix Pattern (Placed behind crowd so dots do not speckle through characters) */}
          <div
            className="absolute inset-0 pointer-events-none opacity-10 z-0"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1.5px, transparent 1.5px)',
              backgroundSize: '22px 22px'
            }}
          />

          {/* Animated Skiper-UI Crowd Canvas */}
          <div className="absolute bottom-0 left-0 right-0 h-[230px] lg:h-[280px] xl:h-[310px] pointer-events-none z-10 overflow-hidden">
            <CrowdCanvas
              src="/images/peeps/all-peeps.png"
              rows={15}
              cols={7}
              className="w-full h-full opacity-100"
            />
          </div>

          <div className="relative z-20 max-w-7xl w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-10 pt-2 pb-12 lg:pb-16">

            {/* Left: Department Logo, Titles & Highlights */}
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-2xl bg-white shadow-md flex-shrink-0">
                  <BrandLogo branding={activeTenantBranding} size="md" />
                </div>
                <div>
                  <span className="px-3 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black uppercase tracking-wider inline-block">
                    {selectedTenant?.shortCode || 'NOTX'} ASSOCIATION
                  </span>
                  <p className="text-xs font-semibold opacity-80 mt-1">
                    {selectedTenant?.institution || selectedTenant?.branding?.institution || 'NOTX Platform'}
                  </p>
                </div>
              </div>

              <h1
                className="mx-display leading-[0.95] tracking-tight text-5xl lg:text-6xl"
                style={{ color: currentTheme.heroFg }}
              >
                {selectedTenant?.name || 'NOTX'}
              </h1>

              <p className="text-sm lg:text-base font-medium opacity-85 max-w-xl leading-relaxed">
                {selectedTenant?.branding?.loginHeroText || (selectedTenant?.branding?.subtitle ? `${selectedTenant.branding.subtitle} Official Student & Faculty Ecosystem` : 'Universal department pass verification, live notifications, and digital credentials.')}
              </p>
            </div>

            {/* Right: 3 Expressive Department Stat Cards */}
            <div className="grid grid-cols-3 gap-4 w-full md:w-auto flex-shrink-0">
              <div className="p-5 rounded-[24px] bg-white/95 text-[#0B0B0D] shadow-lg flex flex-col items-center justify-center text-center min-w-[130px]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0047FF] mb-2" />
                <span className="mx-metric text-3xl font-black leading-none">{tenantMembersCount}</span>
                <span className="font-mono text-[9.5px] font-bold text-[#52525B] uppercase tracking-wider mt-1.5">MEMBERS</span>
              </div>

              <div className="p-5 rounded-[24px] bg-[#DAFB71] text-[#0B0B0D] shadow-lg flex flex-col items-center justify-center text-center min-w-[130px]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0B0B0D] mb-2" />
                <span className="mx-metric text-3xl font-black leading-none">{tenantEvents.length}</span>
                <span className="font-mono text-[9.5px] font-bold text-[#0B0B0D]/80 uppercase tracking-wider mt-1.5">EVENTS</span>
              </div>

              <div className="p-5 rounded-[24px] bg-white/95 text-[#0B0B0D] shadow-lg flex flex-col items-center justify-center text-center min-w-[130px]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F472B6] mb-2" />
                <span className="mx-metric text-3xl font-black leading-none">{tenantWinners.length}</span>
                <span className="font-mono text-[9.5px] font-bold text-[#52525B] uppercase tracking-wider mt-1.5">HONOREES</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── DESKTOP MAIN CONTENT CONTAINER ── */}
        <main className="max-w-7xl mx-auto w-full px-8 lg:px-12 py-10 space-y-12 flex-shrink-0">

          {/* 1. UPCOMING & ACTIVE EVENTS SHOWCASE (READ-ONLY) */}
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="mx-display text-2xl lg:text-3xl text-[var(--nb-content)] leading-none">
                  Department Events
                </h2>
                <p className="font-mono text-xs font-semibold text-[var(--nb-secondary)] mt-1">
                  Explore active hackathons, workshops, and symposiums for {selectedTenant?.shortCode || 'this department'}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black uppercase shrink-0">
                {upcomingLiveEventsCount > 0 ? `${upcomingLiveEventsCount} LIVE` : `${tenantEvents.length} EVENTS`}
              </span>
            </div>

            {/* Event Cards Grid */}
            {tenantEvents.length === 0 ? (
              <div className="p-8 rounded-[24px] border border-[var(--nb-divider)] bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] text-center space-y-2">
                <Calendar className="w-8 h-8 text-[#0047FF] mx-auto" />
                <h4 className="mx-display text-lg">No Active Events Announced</h4>
                <p className="text-xs text-[var(--nb-secondary)] max-w-md mx-auto">
                  New workshops and hackathons will be published here. Use the Sign In button above to sign in.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tenantEvents.slice(0, 6).map((ev) => (
                  <div
                    key={ev.eventId}
                    onClick={() => setSelectedShowcaseEvent(ev)}
                    className="flex flex-col bg-[var(--nb-surface)] border border-[var(--nb-divider)] shadow-[var(--shadow-hard-sm)] rounded-[24px] overflow-hidden group hover:-translate-y-1 transition-all cursor-pointer"
                  >
                    {/* Poster thumbnail */}
                    <div className="w-full h-44 bg-[var(--nb-surface-accent)] relative overflow-hidden">
                      {ev.posterImage ? (
                        <img
                          src={ev.posterImage}
                          alt={ev.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[var(--nb-surface-accent)]">
                          <Calendar className="w-8 h-8 text-[var(--nb-secondary)]" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        <span className="px-2.5 py-1 rounded-full bg-[#0B0B0D]/85 text-[#DAFB71] font-mono text-[9.5px] font-bold uppercase backdrop-blur-xs">
                          {ev.category}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-sans font-extrabold text-base leading-snug line-clamp-2 text-[var(--nb-content)]">
                          {ev.title}
                        </h3>
                        <div className="mt-2.5 space-y-1 text-xs font-semibold text-[var(--nb-secondary)] font-mono">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#0047FF]" />
                            <span>{ev.date} {ev.startTime ? `· ${ev.startTime}` : ''}</span>
                          </div>
                          {ev.venue && (
                            <div className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#0047FF] flex-shrink-0" />
                              <span className="truncate">{ev.venue}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Clean Read-Only Status Bar */}
                      <div className="pt-2.5 border-t border-[var(--nb-divider)] flex items-center justify-between text-[10px] font-mono font-bold">
                        <span className="text-[var(--nb-secondary)] uppercase">
                          View Details
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          ● Official Pass
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. WALL OF FAME & HONOREES SHOWCASE (READ-ONLY) */}
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="mx-display text-2xl lg:text-3xl text-[var(--nb-content)] leading-none">
                  Wall of Fame
                </h2>
                <p className="font-mono text-xs font-semibold text-[var(--nb-secondary)] mt-1">
                  Celebrating students who excelled in hackathons, academic competitions, and departmental tech-fests
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#0B0B0D] text-white font-mono text-[10px] font-bold flex items-center gap-1.5 shrink-0">
                <Trophy className="w-3 h-3 text-[#DAFB71]" />
                {tenantWinners.length}
              </span>
            </div>

            {/* Winner Cards Grid */}
            {tenantWinners.length === 0 ? (
              <div className="p-8 rounded-[24px] border border-[var(--nb-divider)] bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] text-center space-y-2">
                <Trophy className="w-8 h-8 text-amber-500 mx-auto" />
                <h4 className="mx-display text-lg">Achievers Being Verified</h4>
                <p className="text-xs text-[var(--nb-secondary)] max-w-md mx-auto">
                  Winners and recognized students from recent departmental hackathons will be showcased on this Wall of Fame.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {tenantWinners.slice(0, 8).map((w) => (
                  <button
                    type="button"
                    key={w.winnerId}
                    onClick={() => setSelectedShowcaseWinner(w)}
                    className="p-5 rounded-[24px] border border-[var(--nb-divider)] bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] flex flex-col items-center text-center space-y-3 relative group hover:-translate-y-1 transition-transform cursor-pointer"
                  >
                    {/* Position Pill */}
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[9px] font-black uppercase">
                      {w.position || 'Honoree'}
                    </span>

                    {/* Student Photo */}
                    <div className="w-16 h-16 rounded-full border border-[var(--nb-divider)] overflow-hidden bg-[var(--nb-surface-accent)] flex-shrink-0">
                      <UserAvatar src={w.studentPhoto} name={w.studentName} alt={w.studentName} className="w-full h-full object-cover" />
                    </div>

                    {/* Details */}
                    <div className="w-full min-w-0">
                      <h4 className="font-sans font-extrabold text-sm text-[var(--nb-content)] leading-tight truncate">
                        {w.studentName}
                      </h4>
                      <p className="font-mono text-[10px] font-bold text-[var(--nb-secondary)] mt-0.5">
                        {w.rollNumber}
                      </p>
                    </div>

                    {/* Prize & Event */}
                    <div className="w-full pt-2.5 border-t border-[var(--nb-divider)] text-left">
                      <p className="font-sans font-bold text-xs text-[#0047FF] line-clamp-1">
                        {w.prizeTitle || 'Certificate of Merit'}
                      </p>
                      <p className="font-mono text-[9.5px] text-[var(--nb-secondary)] line-clamp-1 mt-0.5">
                        {w.eventTitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 3. ASSOCIATE MEMBER BADGES & COORDINATORS SHOWCASE */}
          {renderLeadershipAndCoordinatorsSection(false)}
        </main>

        {/* ── DESKTOP FOOTER ── */}
        {renderFooter()}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. SIGN-IN MODAL / MOBILE SHEET (Triggered when user clicks Sign In)
         ───────────────────────────────────────────────────────────── */}
      {isLoginModalOpen && (
        <div
          className="flex fixed inset-0 z-50 items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsLoginModalOpen(false)}
        >
          <div
            className="relative w-full sm:max-w-[460px] bg-[var(--nb-surface)] border border-black/10 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--nb-divider)] mx-auto mb-3" />

            {/* Close button */}
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(false)}
              className="w-9 h-9 rounded-full bg-[var(--nb-surface-accent)] text-[var(--nb-content)] hover:bg-[var(--nb-divider)] flex items-center justify-center cursor-pointer transition-colors absolute top-4 right-4 z-20 shrink-0"
              title="Close"
              aria-label="Close login dialog"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            {renderLoginForm(true)}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3C. CUSTOM DEPARTMENT PICKER SHEET / MODAL
         ───────────────────────────────────────────────────────────── */}
      {isDeptPickerOpen && (
        <div
          className="flex fixed inset-0 z-50 items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsDeptPickerOpen(false)}
        >
          <div
            className="relative w-full sm:max-w-md bg-[var(--nb-surface)] border border-black/10 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 max-h-[80dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--nb-divider)] mx-auto mb-3 shrink-0" />

            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--nb-divider)] shrink-0">
              <div>
                <h3 className="mx-display text-xl text-[var(--nb-content)] leading-none">
                  Select Department
                </h3>
                <p className="font-mono text-[10px] text-[var(--nb-secondary)] mt-1">
                  Switch active association workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDeptPickerOpen(false)}
                className="w-9 h-9 rounded-full bg-[var(--nb-surface-accent)] text-[var(--nb-content)] hover:bg-[var(--nb-divider)] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                aria-label="Close department picker"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            <div className="mt-3 space-y-2 overflow-y-auto pr-0.5">
              {tenants.filter(t => t.status === 'active').length === 0 ? (
                <div className="p-4 rounded-2xl bg-[var(--nb-surface-accent)] text-center text-xs text-[var(--nb-secondary)]">
                  No active departments found.
                </div>
              ) : (
                tenants.filter(t => t.status === 'active').map((t) => {
                  const isActive = t.tenantId === selectedTenantId;
                  return (
                    <button
                      key={t.tenantId}
                      type="button"
                      onClick={() => {
                        handleTenantChange(t.tenantId);
                        setIsDeptPickerOpen(false);
                      }}
                      className={`w-full text-left p-3.5 rounded-[20px] flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0B0B0D] text-white shadow-md'
                          : 'bg-[var(--nb-surface-accent)] text-[var(--nb-content)] hover:bg-[var(--nb-divider)]/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`px-2.5 py-1 rounded-full font-mono text-[9.5px] font-black uppercase shrink-0 ${
                            isActive ? 'bg-[#DAFB71] text-[#0B0B0D]' : 'bg-[var(--nb-surface)] text-[var(--nb-content)]'
                          }`}
                        >
                          {t.shortCode || 'NOTX'}
                        </span>
                        <div className="min-w-0">
                          <p className="font-sans font-extrabold text-sm truncate">
                            {t.name}
                          </p>
                          {(t.institution || t.branding?.institution) && (
                            <p className={`text-[10.5px] truncate ${isActive ? 'text-white/70' : 'text-[var(--nb-secondary)]'}`}>
                              {t.institution || t.branding?.institution}
                            </p>
                          )}
                        </div>
                      </div>
                      {isActive && (
                        <span className="w-7 h-7 rounded-full bg-[#DAFB71] text-[#0B0B0D] flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3B. READ-ONLY EVENT DETAILS MODAL (No registration allowed)
         ───────────────────────────────────────────────────────────── */}
      {selectedShowcaseEvent && (
        <div
          className="flex fixed inset-0 z-50 items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setSelectedShowcaseEvent(null)}
        >
          <div
            className="relative w-full sm:max-w-lg bg-[var(--nb-surface)] border border-black/10 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] rounded-t-[28px] sm:rounded-[28px] overflow-hidden max-h-[90dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Poster Header */}
            <div className="relative h-48 sm:h-56 bg-[var(--nb-surface-accent)] shrink-0">
              {selectedShowcaseEvent.posterImage ? (
                <img
                  src={selectedShowcaseEvent.posterImage}
                  alt={selectedShowcaseEvent.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Calendar className="w-10 h-10 text-[var(--nb-secondary)]" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

              <button
                type="button"
                onClick={() => setSelectedShowcaseEvent(null)}
                className="w-9 h-9 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer transition-colors absolute top-4 right-4 z-20"
                aria-label="Close event details"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black uppercase">
                  {selectedShowcaseEvent.category || 'Event'}
                </span>
                {selectedShowcaseEvent.isRegistrationClosed && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold uppercase">
                    Reg Closed
                  </span>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div>
                <h3 className="mx-display text-2xl text-[var(--nb-content)] leading-tight">
                  {selectedShowcaseEvent.title}
                </h3>
                {selectedShowcaseEvent.description && (
                  <p className="text-xs sm:text-sm text-[var(--nb-secondary)] leading-relaxed mt-2 whitespace-pre-line">
                    {selectedShowcaseEvent.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[var(--nb-surface-accent)]">
                  <span className="font-mono text-[9px] font-bold uppercase text-[var(--nb-secondary)] flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#0047FF]" /> Date &amp; Time
                  </span>
                  <span className="font-bold text-[var(--nb-content)] block mt-1">
                    {selectedShowcaseEvent.date}
                  </span>
                  {selectedShowcaseEvent.startTime && (
                    <span className="font-mono text-[10px] text-[var(--nb-secondary)] block">
                      {selectedShowcaseEvent.startTime}{selectedShowcaseEvent.endTime ? ` – ${selectedShowcaseEvent.endTime}` : ''}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-2xl bg-[var(--nb-surface-accent)]">
                  <span className="font-mono text-[9px] font-bold uppercase text-[var(--nb-secondary)] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#0047FF]" /> Venue
                  </span>
                  <span className="font-bold text-[var(--nb-content)] block mt-1">
                    {selectedShowcaseEvent.venue || 'Campus Venue'}
                  </span>
                </div>
              </div>

              {(selectedShowcaseEvent.registrationDeadline || (selectedShowcaseEvent.maxTeamSize && selectedShowcaseEvent.maxTeamSize > 1)) && (
                <div className="p-3 rounded-2xl bg-[var(--nb-surface-accent)] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--nb-secondary)]">
                  {selectedShowcaseEvent.registrationDeadline && (
                    <span>Deadline: <strong className="text-[var(--nb-content)]">{selectedShowcaseEvent.registrationDeadline}</strong></span>
                  )}
                  {selectedShowcaseEvent.maxTeamSize && selectedShowcaseEvent.maxTeamSize > 1 && (
                    <span>Team Size: <strong className="text-[var(--nb-content)]">Up to {selectedShowcaseEvent.maxTeamSize}</strong></span>
                  )}
                </div>
              )}

              <div className="pt-1 flex items-center justify-between gap-3 border-t border-[var(--nb-divider)]">
                <span className="font-mono text-[10px] text-[var(--nb-secondary)]">
                  Read-only event preview
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedShowcaseEvent(null)}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#0B0B0D] text-white font-sans text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Read-Only Honoree / Winner Details Modal */}
      <WinnerDetailsModal
        winner={selectedShowcaseWinner}
        isOpen={Boolean(selectedShowcaseWinner)}
        onClose={() => setSelectedShowcaseWinner(null)}
        canManageWinners={false}
        activeTenant={selectedTenant}
      />

      {/* ─────────────────────────────────────────────────────────────
          4. TENANT ADMIN GOOGLE SSO: ADMIN PASSWORD VERIFICATION PROMPT
         ───────────────────────────────────────────────────────────── */}
      {pendingGoogleAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-xs"
          onClick={() => {
            if (!googleAdminPasswordLoading) setPendingGoogleAdmin(null);
          }}
        >
          <div
            className="relative w-full max-w-md bg-[var(--nb-surface)] border border-black/10 shadow-[var(--shadow-hard-sm)] rounded-2xl p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              disabled={googleAdminPasswordLoading}
              onClick={() => setPendingGoogleAdmin(null)}
              className="w-8 h-8 rounded-md bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] flex items-center justify-center border border-black/10 shadow-[var(--shadow-hard-sm)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer transition-all absolute top-4 right-4 z-20 shrink-0"
              title="Cancel"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Header */}
            <div className="pb-3 border-b-2 border-[var(--nb-ink)]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-400 border border-black/10 shadow-[var(--shadow-hard-sm)] flex items-center justify-center text-black">
                  <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="nb-headline text-lg sm:text-xl text-[var(--nb-content)]">
                    Admin Verification
                  </h3>
                  <p className="font-mono text-[10px] sm:text-[11px] text-[var(--nb-secondary)] font-bold uppercase">
                    {pendingGoogleAdmin.tenant?.name || 'Department Admin'} • Security Gate
                  </p>
                </div>
              </div>
            </div>

            {/* Explanatory banner */}
            <div className="p-3 bg-amber-500/10 border-2 border-amber-500/50 rounded-xl space-y-1">
              <p className="font-mono text-xs font-bold text-[var(--nb-content)]">
                Logged in via Google: <span className="underline">{pendingGoogleAdmin.googleEmail}</span>
              </p>
              <p className="text-[11px] text-[var(--nb-secondary)] leading-snug">
                To protect association administrative privileges, please enter your Tenant Administrator password to complete sign-in.
              </p>
            </div>

            {/* Error message */}
            {googleAdminPasswordError && (
              <div className="p-3 bg-rose-500/10 border-2 border-rose-600 rounded-lg text-xs font-bold text-rose-600 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{googleAdminPasswordError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleVerifyGoogleAdminPassword} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase mb-1.5 text-[var(--nb-content)]">
                  Tenant Admin Password *
                </label>
                <div className="relative">
                  <input
                    type={showGoogleAdminPassword ? 'text' : 'password'}
                    value={googleAdminPasswordInput}
                    onChange={(e) => setGoogleAdminPasswordInput(e.target.value)}
                    placeholder="Enter your administrator password"
                    className="w-full py-2.5 pl-3 pr-10 text-xs sm:text-sm font-mono rounded-lg border border-black/10 bg-[var(--nb-surface)] shadow-[var(--shadow-hard-sm)] focus:outline-none"
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowGoogleAdminPassword(!showGoogleAdminPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--nb-secondary)] hover:text-[var(--nb-content)] cursor-pointer"
                  >
                    {showGoogleAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={googleAdminPasswordLoading}
                  onClick={() => setPendingGoogleAdmin(null)}
                  className="flex-1 py-2.5 rounded-lg font-mono font-bold text-xs uppercase bg-[var(--nb-surface-accent)] border border-black/10 shadow-[var(--shadow-hard-sm)] cursor-pointer hover:bg-[var(--nb-surface)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={googleAdminPasswordLoading}
                  className="flex-1 py-2.5 rounded-lg font-mono font-bold text-xs uppercase bg-amber-400 text-neutral-900 border border-black/10 shadow-[var(--shadow-hard-sm)] hover:bg-amber-300 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {googleAdminPasswordLoading ? (
                    <span className="w-4 h-4 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Verify & Enter</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
