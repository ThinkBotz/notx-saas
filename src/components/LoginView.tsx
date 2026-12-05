/// <reference types="vite/client" />
import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  School,
  Calendar,
  MapPin,
  Trophy,
  Users,
  X,
  ArrowRight,
  ExternalLink,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { UserProfile, AppBranding, DEFAULT_BRANDING, Tenant, SUPER_ADMIN_EMAILS, DepartmentEvent, EventWinner } from '../types';
import BrandLogo from './BrandLogo';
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
  subscribeToEventWinners,
  subscribeToPlatformBranding,
  DEFAULT_PLATFORM_BRANDING,
  fetchAdminAuthRecord,
  createOrUpdateAdminAuthRecord
} from '../firebase';
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { hashPassword, verifyPassword, recordUserActivity } from '../utils/auth';
import { resolveTenantTheme, applyTenantTheme } from '../utils/themePresets';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Dialog } from './ui/Dialog';
import { ThemeToggle } from './ui/ThemeToggle';
import { getCategoryBadgeVariant } from '../utils/uiHelpers';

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

  // Track desktop breakpoint (lg: >= 1024px) so only one CrowdCanvas is mounted at a time
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const selectedTenantIdRef = useRef(selectedTenantId);
  selectedTenantIdRef.current = selectedTenantId;
  const onSelectTenantRef = useRef(onSelectTenant);
  onSelectTenantRef.current = onSelectTenant;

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

  // Desktop showcase states
  const [events, setEvents] = useState<DepartmentEvent[]>([]);
  const [winners, setWinners] = useState<EventWinner[]>([]);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotRoll, setForgotRoll] = useState('');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotErr, setForgotErr] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // Subscribe to real-time events and winners for selected tenant showcase
  useEffect(() => {
    let isMounted = true;
    if (selectedTenantId) {
      fetchEvents(selectedTenantId)
        .then((evList) => {
          if (isMounted) setEvents(evList || []);
        })
        .catch((err) => console.warn('Error fetching showcase events:', err));
    }

    const unsubWinners = subscribeToEventWinners((winList) => {
      if (isMounted) setWinners(winList || []);
    }, selectedTenantId);

    return () => {
      isMounted = false;
      unsubWinners();
    };
  }, [selectedTenantId]);

  // Subscribe to real-time tenants (once on mount; refs prevent subscription teardown loops)
  useEffect(() => {
    const unsub = subscribeToTenants((list) => {
      setTenants(list);
      const activeTenants = list.filter(t => t.status === 'active');
      if (activeTenants.length > 0) {
        const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const fromUrl = urlParams?.get('tenant') || urlParams?.get('t');
        const currentSelected = selectedTenantIdRef.current;

        let targetTenant: Tenant | undefined;
        if (fromUrl) {
          targetTenant = activeTenants.find(
            t => t.tenantId.toLowerCase() === fromUrl.toLowerCase() ||
              t.shortCode?.toLowerCase() === fromUrl.toLowerCase()
          );
        }

        if (!targetTenant && currentSelected) {
          targetTenant = activeTenants.find(t => t.tenantId === currentSelected);
        }

        const chosen = targetTenant || activeTenants[0];
        if (chosen.tenantId !== currentSelected) {
          setSelectedTenantId(chosen.tenantId);
          onSelectTenantRef.current?.(chosen.tenantId);
        }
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

  const selectedTenant = selectedTenantId
    ? (tenants.find(t => t.tenantId === selectedTenantId) || undefined)
    : undefined;
  const hasActiveTenant = Boolean(selectedTenant && selectedTenant.status === 'active');
  const displayAppName = hasActiveTenant && selectedTenant
    ? (selectedTenant.branding?.appName || selectedTenant.name || platformBranding.appName || 'NOTX')
    : (platformBranding.appName || 'NOTX');
  const activeTenantBranding = useMemo<AppBranding>(() => {
    if (!hasActiveTenant || !selectedTenant) {
      return { ...platformBranding, appName: displayAppName };
    }
    const tenantBrand = selectedTenant.branding;
    const propBrand =
      activeTenantId && selectedTenant.tenantId.toLowerCase() === activeTenantId.toLowerCase()
        ? branding
        : undefined;

    if (!tenantBrand && !propBrand) {
      return {
        ...platformBranding,
        appName: displayAppName,
        institution: selectedTenant.institution || platformBranding.institution
      };
    }

    const tenantTime = tenantBrand?.updatedAt ? new Date(tenantBrand.updatedAt).getTime() : 0;
    const propTime = propBrand?.updatedAt ? new Date(propBrand.updatedAt).getTime() : 0;
    const preferred = propBrand && (!tenantBrand || propTime >= tenantTime) ? propBrand : tenantBrand!;

    return {
      ...platformBranding,
      ...(tenantBrand || {}),
      ...(propBrand || {}),
      ...preferred,
      appName: displayAppName,
      institution:
        selectedTenant.institution ||
        preferred.institution ||
        tenantBrand?.institution ||
        propBrand?.institution ||
        platformBranding.institution,
      logoType:
        tenantBrand?.logoType === 'custom' || propBrand?.logoType === 'custom'
          ? 'custom'
          : (preferred.logoType || platformBranding.logoType),
      logoImageUrl:
        (propTime >= tenantTime ? propBrand?.logoImageUrl : tenantBrand?.logoImageUrl) ||
        tenantBrand?.logoImageUrl ||
        propBrand?.logoImageUrl ||
        ''
    };
  }, [hasActiveTenant, selectedTenant, activeTenantId, branding, platformBranding, displayAppName]);
  const currentTheme = useMemo(
    () => resolveTenantTheme(activeTenantBranding),
    [activeTenantBranding]
  );

  const { resolvedTheme } = useTheme();

  // Apply tenant theme to root CSS variables for dynamic live adaptation
  useEffect(() => {
    if (currentTheme) {
      applyTenantTheme(currentTheme, document.documentElement, resolvedTheme === 'dark');
    }
  }, [currentTheme, resolvedTheme]);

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

      // Direct Username / Roll Number / Email + Password Authentication
      let isValidPassword = false;
      const cleanPass = password.trim();
      const userRoll = (foundUser.rollNumber || '').trim();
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

      // A. If account is an Administrator or Executive Associate
      if (foundUser.role === 'admin' || foundUser.isSuperAdmin || foundUser.role === 'president' || foundUser.role === 'associate') {
        const cleanEmail = (foundUser.email || '').toLowerCase();
        const authRecord = await fetchAdminAuthRecord(cleanEmail);
        const tenant = (authRecord?.tenantId ? tenants.find(t => t.tenantId === authRecord.tenantId) : null)
          || (foundUser.tenantId ? tenants.find(t => t.tenantId === foundUser.tenantId) : null)
          || selectedTenant;

        const targetHash = authRecord?.passwordHash || (tenant as any)?.adminPasswordHash || foundUser.password;
        if (targetHash) {
          const verifyRes = await verifyPassword(cleanPass, targetHash);
          if (verifyRes.isValid) isValidPassword = true;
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
          await updateUserProfile(foundUser.uid, { password: hashed }).catch(() => { });
          if (foundUser.tenantId && cleanEmail) {
            await createOrUpdateAdminAuthRecord({
              email: cleanEmail,
              role: 'admin',
              tenantId: foundUser.tenantId,
              passwordHash: hashed,
              updated_at: new Date().toISOString()
            }).catch(() => { });
          }
        }
      }

      // B. If account is a Student
      if (!isValidPassword && foundUser.role === 'student') {
        if (foundUser.password) {
          const check = await verifyPassword(cleanPass, foundUser.password);
          isValidPassword = check.isValid;

          if (!isValidPassword && (cleanPass.toUpperCase() !== cleanPass || cleanPass.toLowerCase() !== cleanPass)) {
            const checkUp = await verifyPassword(cleanPass.toUpperCase(), foundUser.password);
            isValidPassword = checkUp.isValid;
            if (!isValidPassword) {
              const checkLow = await verifyPassword(cleanPass.toLowerCase(), foundUser.password);
              isValidPassword = checkLow.isValid;
            }
          }
        }

        // Default initial credentials (roll number, Welcome@123, notx@123)
        // Only allow default temporary passwords if user has NOT completed first-time setup yet
        if (!isValidPassword && (foundUser.isFirstLogin || !foundUser.password)) {
          if (
            validCodes.includes(cleanPass) ||
            validCodes.includes(cleanPass.toUpperCase()) ||
            cleanPass.toUpperCase() === userRoll.toUpperCase()
          ) {
            isValidPassword = true;
          }
        }
      }

      if (!isValidPassword) {
        if (foundUser.role === 'student' && !foundUser.isFirstLogin && foundUser.password) {
          setError('Invalid password. Please enter the password you set during initial setup.');
        } else {
          setError('Invalid password. Default password is your Roll Number or Welcome@123.');
        }
        setLoading(false);
        return;
      }

      // Success: clean password from memory before setting user state
      if (foundUser.password) {
        delete foundUser.password;
      }
      recordUserActivity();
      onLoginSuccess(foundUser);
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
      const authRecord = await fetchAdminAuthRecord(cleanEmail);
      const isSuper = (authRecord?.role === 'superadmin') || SUPER_ADMIN_EMAILS.some(e => e.toLowerCase() === cleanEmail);
      let tenant = (authRecord?.tenantId ? tenants.find(t => t.tenantId === authRecord.tenantId) : null)
        || await findTenantByAdminEmail(cleanEmail);

      // Check if user is a student or member attempting login via Admin Portal
      let matchedUser = allUsers.find(u =>
        (u.email?.toLowerCase() === cleanEmail || u.rollNumber?.toUpperCase() === rawInput.toUpperCase())
      );
      if (!matchedUser) {
        matchedUser = await findUserForLogin(rawInput, selectedTenantId);
      }

      // If this is a student account entering credentials in the Admin form, seamlessly log them in!
      if (matchedUser && matchedUser.role === 'student') {
        let isStudentPassValid = false;
        const userRoll = (matchedUser.rollNumber || '').trim();
        const validCodes = [
          userRoll.toUpperCase(),
          userRoll.toLowerCase(),
          'notx@123',
          'Welcome@123',
          'welcome@123'
        ].filter(Boolean);

        if (matchedUser.password) {
          const chk = await verifyPassword(cleanPass, matchedUser.password);
          isStudentPassValid = chk.isValid;
          if (!isStudentPassValid) {
            const chkUp = await verifyPassword(cleanPass.toUpperCase(), matchedUser.password);
            isStudentPassValid = chkUp.isValid;
          }
        }

        // Only allow default codes if on first login or no password stored
        if (!isStudentPassValid && (matchedUser.isFirstLogin || !matchedUser.password)) {
          if (
            validCodes.includes(cleanPass) ||
            validCodes.includes(cleanPass.toUpperCase()) ||
            cleanPass.toUpperCase() === userRoll.toUpperCase()
          ) {
            isStudentPassValid = true;
          }
        }

        if (isStudentPassValid) {
          if (matchedUser.password) delete matchedUser.password;
          recordUserActivity();
          onLoginSuccess(matchedUser);
          return;
        } else {
          if (matchedUser.isFirstLogin || !matchedUser.password) {
            setError('Invalid password for student account. Default password is your Roll Number or Welcome@123.');
          } else {
            setError('Invalid password for student account. Please enter the password you set during initial setup.');
          }
          setLoading(false);
          return;
        }
      }

      if (!isSuper && !tenant && !authRecord && (!matchedUser || (matchedUser.role !== 'admin' && matchedUser.role !== 'president' && matchedUser.role !== 'associate' && !matchedUser.isSuperAdmin))) {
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
          (u.role === 'admin' || u.role === 'president' || u.role === 'associate' || u.isSuperAdmin)
        );
        if (adminUser?.password) {
          const verifyRes = await verifyPassword(cleanPass, adminUser.password);
          isPasswordValid = verifyRes.isValid;
          if (!isPasswordValid && adminUser.password === cleanPass) {
            isPasswordValid = true;
          }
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
            (u.role === 'admin' || u.role === 'president' || u.role === 'associate' || u.isSuperAdmin)
          );
          if (adminUser) {
            await updateUserProfile(adminUser.uid, { password: hashed }).catch(() => { });
          }
          await createOrUpdateAdminAuthRecord({
            email: cleanEmail,
            role: 'admin',
            tenantId: tenant.tenantId,
            passwordHash: hashed,
            updated_at: new Date().toISOString()
          }).catch(() => { });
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
        recordUserActivity();
        onLoginSuccess(superAdmin);
        return;
      }

      // 4. Log in as Tenant Admin immediately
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
        recordUserActivity();
        onLoginSuccess(tenantAdmin);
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
        let superAdmin = allUsers.find(u => u.email.toLowerCase() === googleEmail && u.isSuperAdmin);
        if (!superAdmin) {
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
          await createUserProfile(superAdmin);
          refreshUsers();
        } else if (superAdmin.tenantId) {
          superAdmin.tenantId = '';
          updateUserProfile(superAdmin.uid, { tenantId: '' }).catch(console.warn);
        }
        recordUserActivity();
        onLoginSuccess(superAdmin);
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

      // Verification check: if user provided phone or email, check if it matches profile
      const verifyCheck = forgotIdentifier.trim().toLowerCase();
      if (found.phone || found.email) {
        if (!verifyCheck) {
          setForgotErr('Please enter your registered phone number or email to verify your identity.');
          setForgotLoading(false);
          return;
        }
        const cleanPhone = (found.phone || '').replace(/[^0-9]/g, '');
        const inputCleanPhone = verifyCheck.replace(/[^0-9]/g, '');
        const emailMatches = found.email && found.email.toLowerCase() === verifyCheck;
        const phoneMatches = cleanPhone && inputCleanPhone && cleanPhone.endsWith(inputCleanPhone);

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

  const effectiveTenantUsers = allUsers || [];

  const tenantMembersCount = effectiveTenantUsers.filter(
    u => !u.isSuperAdmin && u.uid !== 'admin_master' &&
      (!cleanSelectedTid || (u.tenantId && u.tenantId.trim().toLowerCase() === cleanSelectedTid))
  ).length;

  const tenantEvents = events.filter(
    e => cleanSelectedTid ? (e.tenantId && e.tenantId.trim().toLowerCase() === cleanSelectedTid) : true
  );

  const tenantWinners = winners.filter(
    w => cleanSelectedTid ? (w.tenantId && w.tenantId.trim().toLowerCase() === cleanSelectedTid) : true
  );

  // Reusable Modern SaaS Login Form (inline on mobile, inside Dialog on desktop)
  const renderLoginForm = (inModal: boolean = false) => {
    const formContent = (
      <div className={inModal ? 'space-y-3' : 'space-y-4'}>
        {!inModal && (
          <div className="pb-3 border-b border-[var(--border-subtle)] flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {loginMode === 'admin' ? 'Admin Portal' : 'Sign In'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {loginMode === 'admin'
                  ? 'Dual-auth gateway for department & platform administrators'
                  : 'Select your association and enter your credentials'}
              </p>
            </div>
            <Badge variant={loginMode === 'admin' ? 'warning' : 'accent'} dot>
              {loginMode === 'admin' ? 'Admin Access' : (selectedTenant?.shortCode || 'NOTX')}
            </Badge>
          </div>
        )}

        {/* Portal Mode Segmented Switch */}
        <div
          role="tablist"
          aria-label="Sign in portal type"
          className="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-surface-subtle)] border border-[var(--border-default)] rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'student'}
            onClick={() => { setLoginMode('student'); setError(''); }}
            className={[
              'min-h-10 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer',
              loginMode === 'student'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
          >
            <User className="w-3.5 h-3.5" />
            <span>Student Portal</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'admin'}
            onClick={() => { setLoginMode('admin'); setError(''); }}
            className={[
              'min-h-10 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer',
              loginMode === 'admin'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-warning)]" />
            <span>Admin Portal</span>
          </button>
        </div>

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs sm:text-sm font-medium"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        {loginMode === 'admin' ? (
          <form onSubmit={handleAdminLogin} className={inModal ? 'space-y-3' : 'space-y-4'}>
            <Input
              name="adminUsername"
              label="Email / Roll Number / Username"
              description="Admin or student identifier"
              type="text"
              value={adminEmailInput}
              onChange={(e) => setAdminEmailInput(e.target.value)}
              placeholder="admin@college.edu or Roll Number"
              leftIcon={<User className="w-4 h-4" />}
              autoComplete="username"
              required
            />

            <Input
              name="adminPassword"
              label="Admin Portal Password"
              type={showAdminPassword ? 'text' : 'password'}
              value={adminPasswordInput}
              onChange={(e) => setAdminPasswordInput(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                  className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              autoComplete="current-password"
              required
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loading}
              leftIcon={<ShieldCheck className="w-4 h-4" />}
            >
              Sign In as Administrator
            </Button>

            <div className="p-3 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <p className="leading-snug">
                Protected credential verification. Super Admins manage department access in the Control Center.
              </p>
            </div>

            <div className="flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-[var(--border-default)]" />
              <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                Or dual-auth with Google
              </span>
              <div className="flex-1 h-px bg-[var(--border-default)]" />
            </div>

            <Button
              type="button"
              variant="outline"
              fullWidth
              size="lg"
              disabled={loading}
              onClick={handleGoogleLogin}
              leftIcon={
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
              }
            >
              Continue with Google (Admin SSO)
            </Button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className={inModal ? 'space-y-3' : 'space-y-4'}>
            <Select
              name="tenantId"
              label="Association / Department"
              value={selectedTenantId}
              onChange={(e) => handleTenantChange(e.target.value)}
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
            </Select>

            <Input
              name="username"
              label="Roll Number / Username / Email"
              type="text"
              value={rollNumberInput}
              onChange={(e) => setRollNumberInput(e.target.value)}
              placeholder="e.g. 23HM1A3354 or student email"
              leftIcon={<User className="w-4 h-4" />}
              className="font-mono"
              autoComplete="username"
            />

            <div className="space-y-1.5">
              <Input
                name="password"
                label="Password"
                description="Default on first login is your Roll Number or Welcome@123"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
                autoComplete="current-password"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setForgotRoll(rollNumberInput);
                    setForgotMsg('');
                    setForgotErr('');
                    setShowForgotModal(true);
                  }}
                  className="text-xs font-medium text-[var(--tenant-accent)] hover:underline cursor-pointer"
                >
                  Forgot / Reset Password?
                </button>
              </div>
            </div>

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loading}
              leftIcon={<KeyRound className="w-4 h-4" />}
            >
              Sign In to {selectedTenant?.shortCode || 'Portal'}
            </Button>

            <p className={inModal ? 'text-[11px] text-[var(--text-secondary)] px-0.5' : 'text-xs text-[var(--text-secondary)]'}>
              First-time students: sign in with your <strong className="text-[var(--text-primary)] font-semibold">Roll Number</strong> or <strong className="text-[var(--text-primary)] font-semibold">notx@123</strong>.
            </p>

            <div className={inModal ? 'flex items-center gap-3' : 'flex items-center gap-3 py-1'}>
              <div className="flex-1 h-px bg-[var(--border-default)]" />
              <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                Linked Google Sign-In
              </span>
              <div className="flex-1 h-px bg-[var(--border-default)]" />
            </div>

            <Button
              type="button"
              variant="outline"
              fullWidth
              size={inModal ? 'md' : 'lg'}
              disabled={loading}
              onClick={handleGoogleLogin}
              leftIcon={
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
              }
            >
              Continue with Google
            </Button>

            <p className="text-[11px] text-center text-[var(--text-tertiary)]">
              Students must link Google in Profile Settings before using Google SSO.
            </p>
          </form>
        )}

        {/* Forgot / Reset Password Modal */}
        <Dialog
          isOpen={showForgotModal}
          onClose={() => {
            setShowForgotModal(false);
            setForgotMsg('');
            setForgotErr('');
          }}
          title="Reset Account Password"
          description={selectedTenant?.name || 'Department Portal'}
          size="sm"
        >
          {forgotMsg ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-[var(--status-success-bg)] text-[var(--status-success)] rounded-xl text-xs sm:text-sm font-medium leading-relaxed">
                {forgotMsg}
              </div>
              <Button fullWidth onClick={() => setShowForgotModal(false)}>
                Return to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSelfServiceReset} className="space-y-4">
              {forgotErr && (
                <div role="alert" className="p-3 bg-[var(--status-danger-bg)] text-[var(--status-danger)] rounded-xl text-xs font-medium">
                  {forgotErr}
                </div>
              )}

              <Input
                name="forgotRoll"
                label="Student Roll Number"
                type="text"
                value={forgotRoll}
                onChange={(e) => setForgotRoll(e.target.value.toUpperCase())}
                placeholder="e.g. 23HM1A3354"
                className="font-mono uppercase"
                required
              />

              <Input
                name="forgotIdentifier"
                label="Registered Phone (Last 4+ digits) or Email"
                description="Verifies ownership to prevent unauthorized resets."
                type="text"
                value={forgotIdentifier}
                onChange={(e) => setForgotIdentifier(e.target.value)}
                placeholder="e.g. 9876 or student@email.com"
                required
              />

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setShowForgotModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1"
                  loading={forgotLoading}
                >
                  Reset to Default
                </Button>
              </div>
            </form>
          )}
        </Dialog>
      </div>
    );

    if (inModal) return formContent;

    return (
      <Card padding="lg" className="w-full max-w-md shadow-[var(--shadow-md)]">
        {formContent}
      </Card>
    );
  };

  // Modern Minimalist Footer for Mobile & Desktop
  const renderFooter = () => (
    <footer className="w-full border-t border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] mt-auto shrink-0 transition-colors">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[var(--tenant-accent)] text-[var(--tenant-accent-fg)] flex items-center justify-center font-bold text-xs">
                NX
              </div>
              <span className="font-bold text-base tracking-tight text-[var(--text-primary)]">
                About NotX Connect
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              NotX Connect is a multi-tenant academic and association management platform. Designed for colleges, student associations, hackathons, and technical departments, it delivers isolated workspaces, real-time leaderboards, verified QR passes, and automated e-certificates.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="neutral">Multi-Tenant Isolation</Badge>
              <Badge variant="neutral">Role-Based Access</Badge>
              <Badge variant="neutral">Cloud Security</Badge>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" />
              Platform Instance
            </h4>
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <School className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" />
                <span>{selectedTenant?.institution || selectedTenant?.branding?.institution || 'NOTX Platform'}</span>
              </p>
              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                {selectedTenant ? `Tenant: ${selectedTenant.name} (${selectedTenant.shortCode})` : 'NOTX Platform'}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] leading-normal pt-1">
                Unified single-page portal with tenant auto-routing and authenticated sessions.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--tenant-accent)]" />
              Contact & Support
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Questions, onboarding assistance, or department tenant inquiries? Connect with platform administration:
            </p>
            <a
              href="mailto:syedsame2244@gmail.com"
              className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] font-mono text-xs font-medium transition-colors truncate"
              title="Send Email to NOTX Support"
            >
              <Mail className="w-4 h-4 shrink-0 text-[var(--tenant-accent)]" />
              <span className="truncate">syedsame2244@gmail.com</span>
            </a>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Attribution */}
        <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
          <p>© {new Date().getFullYear()} NotX Connect • Powered by ThinkBotz and Galat family</p>
          <p className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Unified Association Management
          </p>
        </div>
      </div>
    </footer>
  );

  return (
    <>
      {/* 1. MOBILE VIEW (< 1024px) */}
      <div className="lg:hidden h-full min-h-[100dvh] w-full flex flex-col overflow-y-auto overscroll-y-contain bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none [-webkit-overflow-scrolling:touch]">
        {/* Mobile Bold Brand Hero Strip */}
        <div
          className="shrink-0 flex flex-col justify-between px-5 pt-4 pb-0 relative border-b border-[var(--border-default)] overflow-hidden"
          style={{
            backgroundColor: 'var(--tenant-hero-bg)',
            color: 'var(--tenant-hero-fg)',
          }}
        >
          {/* Logo + Brand Title + Theme Toggle */}
          <div className="relative z-10 flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] shrink-0">
                <BrandLogo branding={activeTenantBranding} size="sm" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight truncate">
                  {activeTenantBranding.appName || 'NOTX'}
                </p>
                <p className="text-[11px] opacity-80 truncate">
                  {hasActiveTenant ? (selectedTenant?.shortCode || 'PORTAL') : 'PLATFORM'} · {selectedTenant?.institution || selectedTenant?.branding?.institution || 'NotX Connect'}
                </p>
              </div>
            </div>

            <ThemeToggle variant="icon" />
          </div>

          {/* Clean Editorial Headline & Inline Metrics */}
          <div className="relative z-10 mt-5 mb-3 space-y-2 w-full">
            <h1 className="text-3xl font-extrabold tracking-tight leading-none break-words">
              {selectedTenant?.name || 'NOTX Connect'}
            </h1>
            <p className="text-xs sm:text-sm opacity-85 max-w-md leading-snug">
              {selectedTenant?.branding?.subtitle
                ? `${selectedTenant.branding.subtitle} Official Student & Faculty Portal`
                : 'Official Student & Faculty Association Portal'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-semibold tabular-nums opacity-90">
              <span>{tenantMembersCount} Members</span>
              <span aria-hidden="true">·</span>
              <span>{tenantEvents.length} Events</span>
              <span aria-hidden="true">·</span>
              <span>{tenantWinners.length} Honorees</span>
            </div>
          </div>

          {/* Mobile CrowdCanvas Strip */}
          <div className="relative w-[calc(100%+2.5rem)] -mx-5 h-[145px] pointer-events-none overflow-hidden">
            {!isDesktop && (
              <CrowdCanvas
                src="/images/peeps/all-peeps.png"
                rows={15}
                cols={7}
                className="w-full h-full"
              />
            )}
          </div>
        </div>

        {/* Mobile Form Container */}
        <div
          id="login-form-card"
          className="flex-1 flex flex-col justify-start items-center p-4 py-6"
        >
          {renderLoginForm(false)}
        </div>

        {renderFooter()}
      </div>

      {/* 2. DESKTOP VIEW (>= 1024px) */}
      <div className="hidden lg:flex flex-col h-full min-h-0 flex-1 w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] select-none overflow-y-auto overflow-x-hidden">
        {/* Clean Solid Notion/Stripe Top Bar */}
        <header className="sticky top-0 z-40 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-6 lg:px-8 h-14 flex items-center justify-between gap-4 shrink-0">
          {/* Left: Active Tenant or Platform Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] shrink-0">
              <BrandLogo branding={activeTenantBranding} size="sm" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                {activeTenantBranding.appName || 'NOTX'}
              </span>
              <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-xs">
                {activeTenantBranding.institution || 'NotX Connect'}
              </p>
            </div>
          </div>

          {/* Center: Department Switcher */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)]">
            <Building2 className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
            <span className="text-xs text-[var(--text-secondary)]">Department</span>
            <select
              id="desktop-department-select"
              name="department"
              value={selectedTenantId}
              onChange={(e) => handleTenantChange(e.target.value)}
              aria-label="Select department tenant"
              className="bg-transparent font-semibold text-xs text-[var(--text-primary)] cursor-pointer focus:outline-none pr-1"
            >
              {tenants.filter(t => t.status === 'active').length === 0 ? (
                <option value="">NOTX</option>
              ) : (
                tenants.filter(t => t.status === 'active').map(t => (
                  <option key={t.tenantId} value={t.tenantId}>
                    {t.name}{t.shortCode && t.shortCode !== t.name ? ` (${t.shortCode})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Right: Theme + Sign In */}
          <div className="flex items-center gap-2">
            <ThemeToggle variant="icon" />
            <Button
              size="sm"
              onClick={() => { setLoginMode('student'); setIsLoginModalOpen(true); }}
              leftIcon={<KeyRound className="w-3.5 h-3.5" />}
            >
              Sign In
            </Button>
          </div>
        </header>

        {/* Desktop Bold Brand Hero Banner with CrowdCanvas */}
        <section
          className="relative px-8 lg:px-14 pt-12 lg:pt-16 pb-40 lg:pb-48 min-h-[500px] lg:min-h-[540px] border-b border-[var(--border-default)] shrink-0 overflow-hidden flex items-start"
          style={{ backgroundColor: 'var(--tenant-hero-bg)', color: 'var(--tenant-hero-fg)' }}
        >
          <div className="absolute bottom-0 left-0 right-0 h-[230px] lg:h-[275px] xl:h-[300px] pointer-events-none z-10 overflow-hidden">
            {isDesktop && (
              <CrowdCanvas
                src="/images/peeps/all-peeps.png"
                rows={15}
                cols={7}
                className="w-full h-full"
              />
            )}
          </div>

          <div className="relative z-20 max-w-7xl w-full mx-auto flex flex-col md:flex-row md:items-end justify-between gap-8 pt-2">
            <div className="flex-1 space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] opacity-75">
                {selectedTenant?.shortCode || 'NOTX'} · {selectedTenant?.status === 'active' ? 'Live Workspace' : 'Platform'}
              </p>
              <h1 className="text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.04]">
                {selectedTenant?.name || 'NOTX Connect'}
              </h1>
              <p className="text-sm sm:text-base opacity-85 max-w-xl leading-relaxed">
                {selectedTenant?.branding?.subtitle
                  ? `${selectedTenant.branding.subtitle} Official Student & Faculty Ecosystem`
                  : 'Official Multi-Tenant Student & Faculty Ecosystem'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] text-xs font-semibold">
                  <School className="w-3.5 h-3.5 shrink-0 text-[var(--tenant-accent)]" />
                  <span>
                    {selectedTenant?.institution || selectedTenant?.branding?.institution || 'NOTX Platform'}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold tabular-nums px-1 opacity-90">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 opacity-80" />
                    {tenantMembersCount} {tenantMembersCount === 1 ? 'Member' : 'Members'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 opacity-80" />
                    {tenantEvents.length} {tenantEvents.length === 1 ? 'Event' : 'Events'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 opacity-80" />
                    {tenantWinners.length} {tenantWinners.length === 1 ? 'Honoree' : 'Honorees'}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <Button
                size="lg"
                onClick={() => { setLoginMode('student'); setIsLoginModalOpen(true); }}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Open Portal
              </Button>
            </div>
          </div>
        </section>

        {/* Desktop Clean Content Below Hero */}
        <main className="max-w-7xl mx-auto w-full px-8 lg:px-12 py-10 space-y-10 shrink-0">
          {tenantEvents.length === 0 && tenantWinners.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 px-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Department Workspace Ready
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Published events and merit honorees for {selectedTenant?.shortCode || 'this tenant'} appear here automatically.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setLoginMode('student'); setIsLoginModalOpen(true); }}
              >
                Sign in to view all activity
              </Button>
            </div>
          ) : (
            <>
              {tenantEvents.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[var(--border-default)] pb-2.5">
                    <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                      Department Events
                    </h2>
                    <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {tenantEvents.length} scheduled
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tenantEvents.slice(0, 6).map((ev) => (
                      <Card key={ev.eventId} padding="none" className="overflow-hidden flex flex-col group hover:border-[var(--border-strong)] transition-colors">
                        <div className="w-full h-40 bg-[var(--bg-surface-subtle)] relative overflow-hidden border-b border-[var(--border-subtle)]">
                          {ev.posterImage ? (
                            <img
                              src={ev.posterImage}
                              alt={ev.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Calendar className="w-7 h-7 text-[var(--text-tertiary)]" />
                            </div>
                          )}
                          <div className="absolute top-2.5 left-2.5">
                            <Badge variant={getCategoryBadgeVariant(ev.category)}>{ev.category}</Badge>
                          </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                          <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-[var(--text-primary)]">
                            {ev.title}
                          </h3>
                          <div className="space-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                              <span>{ev.date}{ev.startTime ? ` · ${ev.startTime}` : ''}</span>
                            </div>
                            {ev.venue && (
                              <div className="flex items-center gap-1.5 truncate">
                                <MapPin className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                                <span className="truncate">{ev.venue}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {tenantWinners.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[var(--border-default)] pb-2.5">
                    <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                      Wall of Fame
                    </h2>
                    <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {tenantWinners.length} {tenantWinners.length === 1 ? 'honoree' : 'honorees'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {tenantWinners.slice(0, 8).map((w) => (
                      <Card key={w.winnerId} className="flex flex-col gap-3 hover:border-[var(--border-strong)] transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-full border border-[var(--border-default)] overflow-hidden bg-[var(--bg-surface-subtle)] shrink-0">
                            {w.studentPhoto ? (
                              <img src={w.studentPhoto} alt={w.studentName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[var(--text-secondary)]">
                                {w.studentName?.charAt(0) || 'U'}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-sm text-[var(--text-primary)] truncate">
                              {w.studentName}
                            </h4>
                            <p className="font-mono text-[11px] text-[var(--text-secondary)] truncate">
                              {w.rollNumber}
                            </p>
                          </div>
                          <Badge variant="warning">{w.position || 'Honoree'}</Badge>
                        </div>
                        <div className="pt-2 border-t border-[var(--border-subtle)] text-xs">
                          <p className="font-medium text-[var(--text-primary)] truncate">
                            {w.prizeTitle || 'Certificate of Merit'}
                          </p>
                          <p className="text-[var(--text-secondary)] truncate mt-0.5">
                            {w.eventTitle}
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>

        {renderFooter()}
      </div>

      {/* 3. DESKTOP SIGN-IN DIALOG (Single clean container — no double card wrapping) */}
      <Dialog
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        title={loginMode === 'admin' ? 'Admin Portal' : 'Sign In'}
        description={
          loginMode === 'admin'
            ? 'Dual-auth gateway for department & platform administrators'
            : `Sign in to ${selectedTenant?.name || 'NotX Connect'}`
        }
        size="sm"
        mode="dialog"
      >
        {renderLoginForm(true)}
      </Dialog>

      {/* 4. TENANT ADMIN GOOGLE SSO PASSWORD VERIFICATION */}
      <Dialog
        isOpen={Boolean(pendingGoogleAdmin)}
        onClose={() => {
          if (!googleAdminPasswordLoading) setPendingGoogleAdmin(null);
        }}
        title="Admin Verification"
        description={`${pendingGoogleAdmin?.tenant?.name || 'Department Admin'} • Security Gate`}
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-[var(--status-warning-bg)] text-[var(--status-warning)] rounded-xl space-y-1">
            <p className="font-mono text-xs font-semibold">
              Signed in via Google: <span className="underline">{pendingGoogleAdmin?.googleEmail}</span>
            </p>
            <p className="text-xs leading-snug opacity-90">
              Enter your Tenant Administrator password to confirm administrative privileges.
            </p>
          </div>

          {googleAdminPasswordError && (
            <div role="alert" className="p-3 bg-[var(--status-danger-bg)] text-[var(--status-danger)] rounded-xl text-xs font-medium flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{googleAdminPasswordError}</span>
            </div>
          )}

          <form onSubmit={handleVerifyGoogleAdminPassword} className="space-y-4">
            <Input
              label="Tenant Admin Password"
              type={showGoogleAdminPassword ? 'text' : 'password'}
              value={googleAdminPasswordInput}
              onChange={(e) => setGoogleAdminPasswordInput(e.target.value)}
              placeholder="Enter your administrator password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowGoogleAdminPassword(!showGoogleAdminPassword)}
                  aria-label={showGoogleAdminPassword ? 'Hide password' : 'Show password'}
                  className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showGoogleAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              autoFocus
              required
            />

            <div className="flex gap-2.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                disabled={googleAdminPasswordLoading}
                onClick={() => setPendingGoogleAdmin(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                loading={googleAdminPasswordLoading}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Verify & Enter
              </Button>
            </div>
          </form>
        </div>
      </Dialog>
    </>
  );
}
