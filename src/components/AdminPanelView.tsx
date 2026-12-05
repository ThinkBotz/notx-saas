import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Award,
  Settings,
  MessageSquare,
  Copy,
  Check,
  ArrowLeft,
  Users,
  Calendar,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  UserProfile,
  DepartmentEvent,
  EventRegistration,
  AssociatePowers,
  SupportInfo,
  DEFAULT_SUPPORT_INFO,
  CertificateTemplate,
  DEFAULT_CERTIFICATE_TEMPLATE,
  IssuedCertificate,
  Tenant,
  SupportTicket,
  TicketStatus,
  AppBranding,
  DEFAULT_BRANDING,
  isSuperAdmin as checkIsSuperAdmin,
} from '../types';
import {
  updateUserProfile,
  createMultipleUserProfiles,
  deleteUserProfile,
  updateRegistrationStatus,
  createRegistration,
  findUserForLogin,
  toggleCertificatesEnabled,
  updateCertificateTemplate,
  subscribeToCertificates,
  issueCertificate,
  deleteCertificate,
  syncCertificatesForAttendees,
  generateCertificateId,
  generateBatchCertificatesForEvent,
  revokeBatchCertificatesForEvent,
  subscribeToAppConfig,
  subscribeToTenantTickets,
  addTicketReply,
  updateTicketStatus,
  markTicketRead,
  sendAppNotification,
} from '../firebase';
import EditSupportBoxModal from './EditSupportBoxModal';
import CertificateTemplateModal from './CertificateTemplateModal';
import CertificateCard from './CertificateCard';
import CertificateRecipientsModal from './CertificateRecipientsModal';
import CertificateVerificationModal from './CertificateVerificationModal';
import ResetAssociationModal from './ResetAssociationModal';
import EditBrandingModal from './EditBrandingModal';
import AdminAssociatesTab from './admin/AdminAssociatesTab';
import AdminCoordinatorsTab from './admin/AdminCoordinatorsTab';
import AdminAttendanceTab from './admin/AdminAttendanceTab';
import AdminStudentsTab from './admin/AdminStudentsTab';
import AdminCertificatesTab from './admin/AdminCertificatesTab';
import AdminSupportTicketsTab from './admin/AdminSupportTicketsTab';
import AdminSettingsTab from './admin/AdminSettingsTab';
import { Button, Badge, Dialog, Select } from './ui';
import { hashPassword, verifyTicketSignature } from '../utils/auth';

interface AdminPanelViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  events: DepartmentEvent[];
  registrations: EventRegistration[];
  onClose: () => void;
  refreshData: () => void;
  activeTenantId?: string;
  activeTenant?: Tenant | null;
}

type PanelTab =
  | 'associates'
  | 'coordinators'
  | 'attendance'
  | 'students'
  | 'certificates'
  | 'settings'
  | 'tickets';

function isBeforeEventDate(eventDateStr?: string): boolean {
  if (!eventDateStr) return false;
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
  const clean = eventDateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return todayStr < clean;
  }
  try {
    const d = new Date(clean);
    if (!isNaN(d.getTime())) {
      const evStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getDate()).padStart(2, '0')}`;
      return todayStr < evStr;
    }
  } catch {
    return false;
  }
  return false;
}

export default function AdminPanelView({
  currentUser,
  allUsers,
  events,
  registrations,
  onClose,
  refreshData,
  activeTenantId,
  activeTenant,
}: AdminPanelViewProps) {
  const activeTenantIdResolved = activeTenantId || currentUser.tenantId || '';
  const isSuperAdminUser = checkIsSuperAdmin(currentUser);
  const isTopAdmin = currentUser.role === 'admin' || isSuperAdminUser;
  const isAdmin =
    currentUser.role === 'admin' ||
    currentUser.role === 'president' ||
    isSuperAdminUser;
  const isAssociate = currentUser.role === 'associate';
  const isCoordinator = currentUser.role === 'coordinator';

  const canManageRoles = isAdmin;
  const canViewAttendanceTab =
    isAdmin ||
    (isAssociate && Boolean(currentUser.powers?.canViewRegistrations)) ||
    isCoordinator;

  const [activeTab, setActiveTab] = useState<PanelTab>(() =>
    isAdmin ? 'associates' : 'attendance'
  );
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);

  // Support Tickets State
  const [tenantTickets, setTenantTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<
    'all' | 'open' | 'resolved'
  >('all');
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [isSendingTicketReply, setIsSendingTicketReply] = useState(false);
  const [isUpdatingTicketStatus, setIsUpdatingTicketStatus] = useState(false);

  // Registration & QR Attendance States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string>(
    events[0]?.eventId || ''
  );
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [scannedRollInput, setScannedRollInput] = useState('');
  const [scanResultMsg, setScanResultMsg] = useState('');
  const [scanResultType, setScanResultType] = useState<'success' | 'info' | 'error'>(
    'success'
  );
  const [spotRegisterStudent, setSpotRegisterStudent] = useState<UserProfile | null>(null);

  // Bulk Students States
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [bulkMode, setBulkMode] = useState<'series' | 'column'>('series');
  const [isGeneratingStudents, setIsGeneratingStudents] = useState(false);
  const isGeneratingStudentsRef = useRef(false);
  const [seriesPrefix, setSeriesPrefix] = useState('');
  const [seriesStart, setSeriesStart] = useState('');
  const [seriesEnd, setSeriesEnd] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [passwordOption, setPasswordOption] = useState<'roll' | 'preset' | 'random'>('roll');
  const [presetPassword, setPresetPassword] = useState('Welcome@123');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentYearFilter, setStudentYearFilter] = useState('All');
  const [studentSectionFilter, setStudentSectionFilter] = useState('All');
  const [expandedGroupKeys, setExpandedGroupKeys] = useState<string[]>([]);
  const masterCheckboxRef = useRef<HTMLInputElement>(null);
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  // Associates & Coordinators States
  const [showCreateAssociate, setShowCreateAssociate] = useState(false);
  const [assocSearchRoll, setAssocSearchRoll] = useState('');
  const [assocRollFocused, setAssocRollFocused] = useState(false);
  const [assocTitleSelect, setAssocTitleSelect] = useState('President');
  const [assocCustomTitle, setAssocCustomTitle] = useState('');
  const [assocPowers, setAssocPowers] = useState<AssociatePowers>({
    canManageEvents: false,
    canManageAnnouncements: false,
    canViewRegistrations: true,
    canManageGallery: false,
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDemoteId, setConfirmDemoteId] = useState<string | null>(null);

  const [showCreateCoordinator, setShowCreateCoordinator] = useState(false);
  const [coordSearchRoll, setCoordSearchRoll] = useState('');
  const [coordRollFocused, setCoordRollFocused] = useState(false);
  const [coordAssignedEvents, setCoordAssignedEvents] = useState<string[]>([]);
  const [activeEditingCoordId, setActiveEditingCoordId] = useState<string | null>(null);

  // Feedback
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackErr, setFeedbackErr] = useState('');

  // Config / Branding / Reset Modals
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetModalInitialTab, setResetModalInitialTab] = useState<'export' | 'reset'>(
    'export'
  );
  const [supportInfo, setSupportInfo] = useState<SupportInfo>(DEFAULT_SUPPORT_INFO);
  const [isEditSupportModalOpen, setIsEditSupportModalOpen] = useState(false);
  const [isCertificatesEnabled, setIsCertificatesEnabled] = useState(true);
  const [certificateTemplate, setCertificateTemplate] = useState<CertificateTemplate>(
    DEFAULT_CERTIFICATE_TEMPLATE
  );
  const [isEditCertModalOpen, setIsEditCertModalOpen] = useState(false);
  const [branding, setBranding] = useState<AppBranding>(() => {
    if (activeTenant?.branding) return activeTenant.branding;
    const cleanTid = activeTenantIdResolved.trim().toLowerCase();
    const cacheKey = cleanTid ? `notx_branding_${cleanTid}` : 'notx_branding';
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached) as AppBranding;
    } catch {
      // ignore
    }
    return DEFAULT_BRANDING;
  });
  const [isEditBrandingModalOpen, setIsEditBrandingModalOpen] = useState(false);

  // Certificates Management State
  const [dbCertificates, setDbCertificates] = useState<IssuedCertificate[]>([]);
  const [certSubTab, setCertSubTab] = useState<'batch' | 'db' | 'template'>('batch');
  const [certEventFilter, setCertEventFilter] = useState<string>('all');
  const [certSearch, setCertSearch] = useState('');
  const [isSyncingCerts, setIsSyncingCerts] = useState(false);
  const [showManualIssueModal, setShowManualIssueModal] = useState(false);
  const [manualStudentUid, setManualStudentUid] = useState(allUsers[0]?.uid || '');
  const [manualEventId, setManualEventId] = useState(events[0]?.eventId || '');
  const [activePreviewCert, setActivePreviewCert] = useState<IssuedCertificate | null>(null);
  const [activePeersEvent, setActivePeersEvent] = useState<DepartmentEvent | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyInitialId, setVerifyInitialId] = useState('');
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);
  const [batchEventStatusFilter, setBatchEventStatusFilter] = useState<
    'all' | 'pending' | 'completed'
  >('all');
  const [batchEventSearch, setBatchEventSearch] = useState('');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [selectedParticipantsMap, setSelectedParticipantsMap] = useState<
    Record<string, string[]>
  >({});
  const [isGeneratingBatchEventId, setIsGeneratingBatchEventId] = useState<string | null>(
    null
  );
  const [participantSearchMap, setParticipantSearchMap] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (!activeTenantIdResolved) return;
    const unsub = subscribeToTenantTickets(activeTenantIdResolved, (list) => {
      setTenantTickets(list);
    });
    return () => unsub();
  }, [activeTenantIdResolved]);

  useEffect(() => {
    if (activeTenant?.branding) {
      setBranding(activeTenant.branding);
    }
  }, [activeTenant?.branding]);

  useEffect(() => {
    const unsub = subscribeToAppConfig((config) => {
      if (config.supportInfo) setSupportInfo(config.supportInfo);
      if (config.isCertificatesEnabled !== undefined) {
        setIsCertificatesEnabled(config.isCertificatesEnabled);
      }
      if (config.certificateTemplate) setCertificateTemplate(config.certificateTemplate);
      if (config.branding) {
        setBranding(config.branding);
        const cleanTid = activeTenantIdResolved.trim().toLowerCase();
        const cacheKey = cleanTid ? `notx_branding_${cleanTid}` : 'notx_branding';
        try {
          localStorage.setItem(cacheKey, JSON.stringify(config.branding));
        } catch {
          // ignore
        }
      }
    }, activeTenantIdResolved || undefined);
    return () => unsub();
  }, [activeTenantIdResolved]);

  useEffect(() => {
    const unsub = subscribeToCertificates((certs) => {
      setDbCertificates(certs);
    }, activeTenantIdResolved);
    return () => unsub();
  }, [activeTenantIdResolved]);

  const handleCopyInviteLink = () => {
    const inviteUrl = `${window.location.origin}${window.location.pathname}?tenant=${activeTenantIdResolved}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedInviteLink(true);
    setTimeout(() => setCopiedInviteLink(false), 2500);
  };

  // Ticket handlers
  const filteredTenantTickets = useMemo(() => {
    return tenantTickets.filter((t) => {
      const q = ticketSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.subject.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        (t.userRoll && t.userRoll.toLowerCase().includes(q)) ||
        t.userEmail.toLowerCase().includes(q) ||
        (t.readableId && t.readableId.toLowerCase().includes(q));

      const matchesStatus =
        ticketStatusFilter === 'all' ||
        (ticketStatusFilter === 'open' &&
          (t.status === 'open' || t.status === 'in_progress')) ||
        (ticketStatusFilter === 'resolved' &&
          (t.status === 'resolved' || t.status === 'closed'));

      return matchesSearch && matchesStatus;
    });
  }, [tenantTickets, ticketSearch, ticketStatusFilter]);

  const openTenantTicketsCount = tenantTickets.filter(
    (t) => t.status === 'open' || t.status === 'in_progress'
  ).length;
  const selectedTicket = tenantTickets.find((t) => t.id === selectedTicketId) || null;

  useEffect(() => {
    if (selectedTicket && selectedTicket.unreadByAdmin) {
      markTicketRead(selectedTicket.id, 'admin').catch((err) =>
        console.warn('Failed to mark ticket read for admin:', err)
      );
    }
  }, [selectedTicket?.id, selectedTicket?.unreadByAdmin]);

  const handleSendDeptReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyText.trim() || isSendingTicketReply) return;
    setIsSendingTicketReply(true);
    try {
      await addTicketReply(
        selectedTicket.id,
        {
          senderId: currentUser.uid,
          senderName: currentUser.name || 'Department Admin',
          senderEmail: currentUser.email,
          senderRole: currentUser.role || 'admin',
          message: ticketReplyText.trim(),
        },
        true
      );
      setTicketReplyText('');
      setFeedbackMsg(`Reply sent to ${selectedTicket.userName}.`);
      setTimeout(() => setFeedbackMsg(''), 3500);
    } catch (err) {
      console.error('Failed to send dept reply:', err);
      setFeedbackErr('Failed to transmit reply.');
      setTimeout(() => setFeedbackErr(''), 3000);
    } finally {
      setIsSendingTicketReply(false);
    }
  };

  const handleUpdateDeptTicketStatus = async (
    ticketId: string,
    newStatus: TicketStatus
  ) => {
    setIsUpdatingTicketStatus(true);
    try {
      await updateTicketStatus(ticketId, newStatus);
      setFeedbackMsg(`Ticket status updated to ${newStatus.toUpperCase()}.`);
      setTimeout(() => setFeedbackMsg(''), 3000);
    } catch (err) {
      console.error('Failed to update ticket status:', err);
    } finally {
      setIsUpdatingTicketStatus(false);
    }
  };

  // Certificates handlers
  const handleToggleCertificates = async (newVal?: boolean) => {
    const valToSet = newVal !== undefined ? newVal : !isCertificatesEnabled;
    try {
      await toggleCertificatesEnabled(valToSet, activeTenantIdResolved);
      setIsCertificatesEnabled(valToSet);
      setFeedbackMsg(
        valToSet ? 'E-Certificates enabled for students.' : 'E-Certificates paused.'
      );
      setTimeout(() => setFeedbackMsg(''), 3000);
    } catch (err) {
      console.error('Failed to toggle certificate visibility:', err);
      setFeedbackErr('Failed to update certificate visibility.');
      setTimeout(() => setFeedbackErr(''), 3000);
    }
  };

  const handleSaveCertificateTemplate = async (newTemplate: CertificateTemplate) => {
    await updateCertificateTemplate(newTemplate, activeTenantIdResolved);
    setCertificateTemplate(newTemplate);
    setFeedbackMsg('Certificate template updated.');
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  const handleCopyCertId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedCertId(id);
    setTimeout(() => setCopiedCertId(null), 2000);
  };

  const handleSyncCertificates = async () => {
    setIsSyncingCerts(true);
    try {
      const res = await syncCertificatesForAttendees(
        events,
        registrations,
        allUsers,
        activeTenantIdResolved
      );
      setFeedbackMsg(
        `Sync complete: ${res.newlyIssued} newly issued (${res.totalEligible} eligible attended).`
      );
      setTimeout(() => setFeedbackMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to sync certificates.');
      setTimeout(() => setFeedbackErr(''), 3000);
    } finally {
      setIsSyncingCerts(false);
    }
  };

  const handleGenerateBatchForEvent = async (
    eventId: string,
    specificStudentIds?: string[]
  ) => {
    setIsGeneratingBatchEventId(eventId);
    try {
      const res = await generateBatchCertificatesForEvent(
        eventId,
        {
          events,
          registrations,
          allUsers,
          issuedBy: currentUser.name || 'Department Administration',
          specificStudentIds,
        },
        activeTenantIdResolved
      );
      setFeedbackMsg(
        `Batch complete: ${res.newlyIssued} generated (${res.alreadyIssued} already existed).`
      );
      setTimeout(() => setFeedbackMsg(''), 4000);
      setSelectedParticipantsMap((prev) => ({ ...prev, [eventId]: [] }));
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to generate batch certificates.');
      setTimeout(() => setFeedbackErr(''), 3000);
    } finally {
      setIsGeneratingBatchEventId(null);
    }
  };

  const handleRevokeBatchForEvent = async (
    eventId: string,
    specificStudentIds?: string[]
  ) => {
    const ev = events.find((e) => e.eventId === eventId);
    const countNote =
      specificStudentIds && specificStudentIds.length > 0
        ? `selected ${specificStudentIds.length} certificate(s)`
        : `all certificates for "${ev?.title || eventId}"`;
    if (!window.confirm(`Lock and revoke ${countNote}?`)) return;
    try {
      const res = await revokeBatchCertificatesForEvent(
        eventId,
        specificStudentIds,
        activeTenantIdResolved
      );
      setFeedbackMsg(`Locked and revoked ${res.revokedCount} certificates.`);
      setTimeout(() => setFeedbackMsg(''), 4000);
      setSelectedParticipantsMap((prev) => ({ ...prev, [eventId]: [] }));
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to revoke certificates.');
      setTimeout(() => setFeedbackErr(''), 3000);
    }
  };

  const handleToggleParticipantSelect = (eventId: string, studentId: string) => {
    setSelectedParticipantsMap((prev) => {
      const currentList = prev[eventId] || [];
      return {
        ...prev,
        [eventId]: currentList.includes(studentId)
          ? currentList.filter((id) => id !== studentId)
          : [...currentList, studentId],
      };
    });
  };

  const handleSelectAllParticipants = (eventId: string, studentIds: string[]) => {
    setSelectedParticipantsMap((prev) => {
      const currentList = prev[eventId] || [];
      const allSelected =
        studentIds.length > 0 && studentIds.every((id) => currentList.includes(id));
      return {
        ...prev,
        [eventId]: allSelected ? [] : studentIds,
      };
    });
  };

  const handleIssueSingleCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = allUsers.find((u) => u.uid === manualStudentUid);
    const targetEvent = events.find((e) => e.eventId === manualEventId);
    if (!targetStudent || !targetEvent) {
      setFeedbackErr('Please select both a student and an event.');
      setTimeout(() => setFeedbackErr(''), 3000);
      return;
    }

    const certId = generateCertificateId(
      targetStudent.rollNumber,
      targetEvent.eventId,
      activeTenant?.shortCode
    );
    try {
      await issueCertificate({
        certificateId: certId,
        eventId: targetEvent.eventId,
        eventTitle: targetEvent.title,
        eventDate: targetEvent.date,
        eventVenue: targetEvent.venue,
        studentId: targetStudent.uid,
        studentName: targetStudent.name,
        rollNumber: targetStudent.rollNumber || 'N/A',
        department:
          targetStudent.department ||
          activeTenant?.shortCode ||
          activeTenant?.name ||
          'Department',
        year: targetStudent.year || 'III Year',
        section: targetStudent.section || 'A',
        issueDate: targetEvent.date || new Date().toISOString().split('T')[0],
        status: 'Issued',
        issuedBy: currentUser.name || 'Admin',
        qrVerificationData: `${window.location.origin}/verify?id=${certId}`,
        tenantId: activeTenantIdResolved,
      });
      setShowManualIssueModal(false);
      setFeedbackMsg(`Certificate issued: ${certId}`);
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to issue certificate.');
      setTimeout(() => setFeedbackErr(''), 3000);
    }
  };

  const handleDeleteCert = async (certId: string) => {
    if (!window.confirm(`Revoke and delete certificate ${certId}?`)) return;
    try {
      await deleteCertificate(certId);
      setFeedbackMsg(`Certificate ${certId} revoked.`);
      setTimeout(() => setFeedbackMsg(''), 3000);
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to delete certificate.');
      setTimeout(() => setFeedbackErr(''), 3000);
    }
  };

  // Filtered member subsets
  const associates = allUsers.filter(
    (u) =>
      (u.role === 'associate' ||
        (u.role === 'president' && u.uid !== 'admin_master')) &&
      (!activeTenantIdResolved ||
        (u.tenantId &&
          u.tenantId.toLowerCase() === activeTenantIdResolved.toLowerCase()))
  );

  const coordinators = allUsers.filter(
    (u) =>
      u.role === 'coordinator' &&
      (!activeTenantIdResolved ||
        (u.tenantId &&
          u.tenantId.toLowerCase() === activeTenantIdResolved.toLowerCase()))
  );

  const manageableEvents = events.filter((ev) => {
    if (isAdmin || isAssociate) return true;
    if (isCoordinator) return currentUser.assignedEvents?.includes(ev.eventId);
    return false;
  });

  useEffect(() => {
    if (
      manageableEvents.length > 0 &&
      !manageableEvents.some((e) => e.eventId === selectedEventId)
    ) {
      setSelectedEventId(manageableEvents[0].eventId);
    }
  }, [selectedEventId, manageableEvents]);

  const activeEvent = events.find((e) => e.eventId === selectedEventId);
  const activeRegistrations = registrations.filter(
    (r) => r.eventId === selectedEventId
  );
  const filteredRegistrations = activeRegistrations.filter(
    (r) =>
      r.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.rollNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredStudents = useMemo(() => {
    return allUsers
      .filter(
        (u) =>
          u.role !== 'admin' &&
          !u.isSuperAdmin &&
          u.uid !== 'admin_master' &&
          (!activeTenantIdResolved ||
            (u.tenantId &&
              u.tenantId.toLowerCase() === activeTenantIdResolved.toLowerCase()))
      )
      .filter((u) => {
        const matchesSearch =
          !studentSearch.trim() ||
          u.rollNumber?.toLowerCase().includes(studentSearch.toLowerCase()) ||
          u.name.toLowerCase().includes(studentSearch.toLowerCase());
        const matchesYear =
          studentYearFilter === 'All' ||
          (u.year &&
            u.year.trim().toLowerCase() === studentYearFilter.trim().toLowerCase());
        const matchesSection =
          studentSectionFilter === 'All' ||
          (u.section || 'A').trim().toUpperCase() ===
            studentSectionFilter.trim().toUpperCase();
        return matchesSearch && matchesYear && matchesSection;
      });
  }, [
    allUsers,
    studentSearch,
    studentYearFilter,
    studentSectionFilter,
    activeTenantIdResolved,
  ]);

  const groupedStudents = useMemo(() => {
    return filteredStudents.reduce((acc, student) => {
      const key = `${student.year || 'Unknown Year'} · ${
        student.branch || activeTenant?.shortCode || 'Department'
      } (Sec ${student.section || 'A'})`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(student);
      return acc;
    }, {} as Record<string, typeof filteredStudents>);
  }, [filteredStudents, activeTenant]);

  useEffect(() => {
    if (masterCheckboxRef.current) {
      const allSelected =
        filteredStudents.length > 0 &&
        filteredStudents.every((s) => selectedStudentIds.includes(s.uid));
      const someSelected = filteredStudents.some((s) =>
        selectedStudentIds.includes(s.uid)
      );
      masterCheckboxRef.current.indeterminate = someSelected && !allSelected;
    }
  }, [filteredStudents, selectedStudentIds]);

  const allGroupKeys = useMemo(() => Object.keys(groupedStudents), [groupedStudents]);
  const isAllGroupsExpanded =
    allGroupKeys.length > 0 &&
    allGroupKeys.every((k) => expandedGroupKeys.includes(k));

  const toggleGroupExpansion = (groupKey: string) => {
    setExpandedGroupKeys((prev) =>
      prev.includes(groupKey) ? prev.filter((k) => k !== groupKey) : [...prev, groupKey]
    );
  };

  useEffect(() => {
    if (studentSearch.trim()) {
      setExpandedGroupKeys(allGroupKeys);
    }
  }, [studentSearch, allGroupKeys]);

  // Management mutation handlers
  const handleTogglePower = async (uid: string, powerKey: keyof AssociatePowers) => {
    if (!isAdmin) return;
    const userProfile = allUsers.find((u) => u.uid === uid);
    if (!userProfile) return;
    const currentPowers = userProfile.powers || {};
    try {
      await updateUserProfile(uid, {
        powers: { ...currentPowers, [powerKey]: !currentPowers[powerKey] },
      });
      refreshData();
    } catch (err) {
      console.error('Failed to update power:', err);
    }
  };

  const handleToggleEventAssignment = async (coordId: string, eventId: string) => {
    if (!isAdmin) return;
    const coord = coordinators.find((u) => u.uid === coordId);
    if (!coord) return;
    const currentAssignments = coord.assignedEvents || [];
    const updatedAssignments = currentAssignments.includes(eventId)
      ? currentAssignments.filter((id) => id !== eventId)
      : [...currentAssignments, eventId];

    try {
      await updateUserProfile(coordId, { assignedEvents: updatedAssignments });
      const assignedNames = events
        .filter((ev) => updatedAssignments.includes(ev.eventId))
        .map((ev) => ev.title);
      sendAppNotification({
        tenantId: coord.tenantId || activeTenantIdResolved || '',
        userId: coord.uid,
        type: 'assignment',
        title: '📅 Event Assignments Updated',
        message: `Active coordinator events: ${
          assignedNames.length > 0 ? assignedNames.join(', ') : 'None'
        }.`,
        link: '/admin',
        metadata: { assignedEvents: updatedAssignments },
      }).catch(console.warn);
      refreshData();
    } catch (err) {
      console.error('Failed to update coordinator assignments:', err);
    }
  };

  const handleBulkDeleteStudents = async () => {
    if (!isAdmin || selectedStudentIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedStudentIds.length} selected students?`)) return;
    setFeedbackMsg('');
    setFeedbackErr('');
    try {
      for (const uid of selectedStudentIds) {
        await deleteUserProfile(uid);
      }
      setFeedbackMsg(`Deleted ${selectedStudentIds.length} student accounts.`);
      setSelectedStudentIds([]);
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to delete some student accounts.');
    }
  };

  const handleDeleteUser = async (uid: string) => {
    const targetUser = allUsers.find((u) => u.uid === uid);
    if (!targetUser) return;
    if (targetUser.role === 'admin' || targetUser.isSuperAdmin) {
      setFeedbackErr('Permission denied: Administrators cannot be deleted here.');
      return;
    }
    if (
      activeTenantIdResolved &&
      targetUser.tenantId &&
      targetUser.tenantId.toLowerCase() !== activeTenantIdResolved.toLowerCase()
    ) {
      setFeedbackErr('Permission denied: Cannot delete members of another workspace.');
      return;
    }
    try {
      await deleteUserProfile(uid);
      setConfirmDeleteId(null);
      setFeedbackMsg('User deleted successfully.');
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to delete user.');
    }
  };

  const handleDemoteUser = async (uid: string) => {
    const targetUser = allUsers.find((u) => u.uid === uid);
    if (targetUser?.role === 'admin' && !isTopAdmin) {
      setFeedbackErr('Permission denied: Only top admin can demote admins.');
      return;
    }
    try {
      await updateUserProfile(uid, {
        role: 'student',
        powers: {},
        assignedEvents: [],
        position: '',
        responsibilities: '',
      });
      if (targetUser) {
        sendAppNotification({
          tenantId: targetUser.tenantId || activeTenantIdResolved || '',
          userId: uid,
          type: 'system',
          title: 'ℹ️ Role Updated',
          message: 'Your role has been restored to Student profile.',
          link: '/profile',
        }).catch(console.warn);
      }
      setConfirmDemoteId(null);
      setFeedbackMsg('User demoted successfully.');
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to demote user.');
    }
  };

  const handleCreateAssociate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const student = allUsers.find(
      (u) => u.rollNumber?.toUpperCase() === assocSearchRoll.trim().toUpperCase()
    );
    if (!student) {
      setFeedbackErr('Student with this roll number not found.');
      return;
    }
    const effectivePosition =
      assocTitleSelect === 'other' ? assocCustomTitle.trim() : assocTitleSelect;
    if (!effectivePosition) {
      setFeedbackErr('Please specify a position title.');
      return;
    }

    try {
      await updateUserProfile(student.uid, {
        role: 'associate',
        position: effectivePosition,
        powers: assocPowers,
        responsibilities: `Coordinating activities as ${effectivePosition}.`,
      });
      sendAppNotification({
        tenantId: student.tenantId || activeTenantIdResolved || '',
        userId: student.uid,
        type: 'promotion',
        title: '🎖️ Role Promoted: Associate!',
        message: `Congratulations ${student.name}! You have been appointed as ${effectivePosition}.`,
        link: '/associates',
        metadata: { position: effectivePosition, newRole: 'associate' },
      }).catch(console.warn);
      setShowCreateAssociate(false);
      setAssocSearchRoll('');
      setAssocTitleSelect('President');
      setAssocCustomTitle('');
      refreshData();
    } catch (err) {
      console.error('Failed to assign associate role:', err);
    }
  };

  const handleCreateCoordinator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const student = allUsers.find(
      (u) => u.rollNumber?.toUpperCase() === coordSearchRoll.trim().toUpperCase()
    );
    if (!student) {
      setFeedbackErr('Student with this roll number not found.');
      return;
    }

    try {
      await updateUserProfile(student.uid, {
        role: 'coordinator',
        position: 'Student Event Coordinator',
        assignedEvents: coordAssignedEvents,
        responsibilities: 'Managing assigned technical and cultural events.',
      });
      const assignedNames = events
        .filter((ev) => coordAssignedEvents.includes(ev.eventId))
        .map((ev) => ev.title);
      sendAppNotification({
        tenantId: student.tenantId || activeTenantIdResolved || '',
        userId: student.uid,
        type: 'promotion',
        title: '🎯 Appointed Event Coordinator!',
        message: `Congratulations ${student.name}! Appointed as Event Coordinator${
          assignedNames.length > 0 ? ` for: ${assignedNames.join(', ')}` : ''
        }.`,
        link: '/admin',
        metadata: { assignedEvents: coordAssignedEvents, newRole: 'coordinator' },
      }).catch(console.warn);
      setShowCreateCoordinator(false);
      setCoordSearchRoll('');
      setCoordAssignedEvents([]);
      refreshData();
    } catch (err) {
      console.error('Failed to assign coordinator role:', err);
    }
  };

  const handleBulkAddStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isGeneratingStudentsRef.current) return;
    isGeneratingStudentsRef.current = true;
    setIsGeneratingStudents(true);
    setFeedbackMsg('');
    setFeedbackErr('');

    let rollsToCreate: string[] = [];
    if (bulkMode === 'series') {
      if (!seriesPrefix || !seriesStart || !seriesEnd) {
        setFeedbackErr('Please fill in prefix, start index, and end index.');
        isGeneratingStudentsRef.current = false;
        setIsGeneratingStudents(false);
        return;
      }
      const startNum = parseInt(seriesStart, 36);
      const endNum = parseInt(seriesEnd, 36);
      if (isNaN(startNum) || isNaN(endNum) || startNum > endNum) {
        setFeedbackErr('Invalid start/end indices.');
        isGeneratingStudentsRef.current = false;
        setIsGeneratingStudents(false);
        return;
      }
      const padLen = Math.max(seriesStart.length, seriesEnd.length);
      for (let i = startNum; i <= endNum; i++) {
        rollsToCreate.push(
          `${seriesPrefix}${i.toString(36).padStart(padLen, '0')}`.toUpperCase()
        );
      }
    } else {
      if (!bulkText.trim()) {
        setFeedbackErr('Please paste roll numbers.');
        isGeneratingStudentsRef.current = false;
        setIsGeneratingStudents(false);
        return;
      }
      rollsToCreate = bulkText
        .split(/[\n,]+/)
        .map((s) => s.trim().toUpperCase())
        .filter((s) => s.length > 0);
    }

    rollsToCreate = Array.from(new Set(rollsToCreate));
    if (rollsToCreate.length === 0) {
      setFeedbackErr('No roll numbers generated.');
      isGeneratingStudentsRef.current = false;
      setIsGeneratingStudents(false);
      return;
    }

    try {
      let skippedCount = 0;
      const profilesToCreate: UserProfile[] = [];
      for (const roll of rollsToCreate) {
        const exists = allUsers.some(
          (u) =>
            u.rollNumber?.toLowerCase() === roll.toLowerCase() &&
            (u.tenantId === activeTenantIdResolved || !u.tenantId)
        );
        if (exists) {
          skippedCount++;
          continue;
        }
        let pwd = '';
        if (passwordOption === 'roll') {
          pwd = roll;
        } else if (passwordOption === 'preset') {
          pwd = presetPassword || 'Welcome@123';
        } else {
          const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          for (let c = 0; c < 6; c++) {
            pwd += chars.charAt(Math.floor(Math.random() * chars.length));
          }
        }
        const cleanRoll = roll.trim().toUpperCase();
        const syntheticEmail = `${cleanRoll.toLowerCase()}.${activeTenantIdResolved.toLowerCase()}@notx.com`;
        const hashedPassword = await hashPassword(pwd);
        profilesToCreate.push({
          uid: `user_student_${cleanRoll.toLowerCase()}_${activeTenantIdResolved.toLowerCase()}`,
          name: `Student (${cleanRoll})`,
          email: syntheticEmail,
          password: hashedPassword,
          role: 'student',
          tenantId: activeTenantIdResolved,
          phone: '',
          rollNumber: cleanRoll,
          branch: branding.appName || activeTenant?.shortCode || 'Department',
          year: '3rd Year',
          section: 'A',
          skills: '',
          profile_pic: '',
          isFirstLogin: true,
          created_at: new Date().toISOString(),
        });
      }

      if (profilesToCreate.length > 0) {
        await createMultipleUserProfiles(profilesToCreate);
      }

      setFeedbackMsg(
        `Created ${profilesToCreate.length} new student accounts.${
          skippedCount > 0 ? ` Skipped ${skippedCount} existing.` : ''
        }`
      );
      setSeriesPrefix('');
      setSeriesStart('');
      setSeriesEnd('');
      setBulkText('');
      setShowBulkAdd(false);
      refreshData();
    } catch (err) {
      console.error('Bulk add failed:', err);
      setFeedbackErr('Failed to complete bulk import.');
    } finally {
      isGeneratingStudentsRef.current = false;
      setIsGeneratingStudents(false);
    }
  };

  const handleResetPassword = async (uid: string, roll: string) => {
    if (!isAdmin) return;
    setFeedbackMsg('');
    setFeedbackErr('');
    const newTempPwd = `${roll.toUpperCase()}_RESET`;
    try {
      const hashedTempPwd = await hashPassword(newTempPwd);
      await updateUserProfile(uid, { password: hashedTempPwd, isFirstLogin: true });
      setFeedbackMsg(`Password reset for ${roll} to: ${newTempPwd}`);
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr(`Failed to reset password for ${roll}.`);
    }
  };

  const handleToggleAttendance = async (regId: string, present: boolean) => {
    const activeEv = events.find((e) => e.eventId === selectedEventId);
    if (present && activeEv && isBeforeEventDate(activeEv.date)) {
      setFeedbackErr(
        `Attendance locked: Event opens on ${activeEv.date}.`
      );
      setTimeout(() => setFeedbackErr(''), 3500);
      return;
    }
    try {
      await updateRegistrationStatus(
        regId,
        present ? 'Attended' : 'Registered',
        currentUser.email
      );
      refreshData();
    } catch (err) {
      console.error(err);
      setFeedbackErr('Failed to update attendance.');
    }
  };

  const playFeedbackChime = (type: 'success' | 'already' | 'error') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'already') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch {
      // ignore audio policy
    }
  };

  const handleQRCheckIn = async (rollToScan: string) => {
    if (!rollToScan || !rollToScan.trim()) return;
    let parsed = rollToScan.trim();
    if (parsed.startsWith('{') && parsed.endsWith('}')) {
      try {
        const obj = JSON.parse(parsed);
        if (obj.eventId && selectedEventId && obj.eventId !== selectedEventId) {
          setScanResultMsg('Invalid Pass: Issued for a different event.');
          setScanResultType('error');
          playFeedbackChime('error');
          return;
        }
        const currentTid = activeTenantIdResolved.trim().toLowerCase();
        if (obj.tenantId && currentTid && obj.tenantId.trim().toLowerCase() !== currentTid) {
          setScanResultMsg('Invalid Pass: Belongs to a different organization.');
          setScanResultType('error');
          playFeedbackChime('error');
          return;
        }
        if (obj.sig && obj.regId && obj.eventId && obj.roll && obj.tenantId) {
          const isValidSig = await verifyTicketSignature(
            obj.regId,
            obj.eventId,
            obj.roll,
            obj.tenantId,
            obj.sig
          );
          if (!isValidSig) {
            setScanResultMsg('Fraud Warning: Cryptographic signature mismatch.');
            setScanResultType('error');
            playFeedbackChime('error');
            return;
          }
        }
        parsed =
          obj.regId || obj.registrationId || obj.rollNumber || obj.roll || obj.uid || parsed;
      } catch {
        // fallback raw string
      }
    } else if (parsed.startsWith('http://') || parsed.startsWith('https://')) {
      try {
        const url = new URL(parsed);
        parsed =
          url.searchParams.get('data') ||
          url.searchParams.get('roll') ||
          url.searchParams.get('reg') ||
          parsed;
      } catch {
        // ignore
      }
    }

    const cleanInput = parsed.trim().toUpperCase();
    setScannedRollInput('');
    setScanResultMsg('');
    setSpotRegisterStudent(null);

    if (!selectedEventId) {
      setScanResultMsg('Please select an active event first.');
      setScanResultType('error');
      playFeedbackChime('error');
      return;
    }

    const activeEv = events.find((e) => e.eventId === selectedEventId);
    if (activeEv && isBeforeEventDate(activeEv.date)) {
      setScanResultMsg(
        `Check-in locked until scheduled date (${activeEv.date}).`
      );
      setScanResultType('error');
      playFeedbackChime('error');
      return;
    }

    const reg = activeRegistrations.find(
      (r) =>
        r.rollNumber?.trim().toUpperCase() === cleanInput ||
        r.registrationId?.trim().toUpperCase() === cleanInput ||
        r.studentId?.toUpperCase() === cleanInput
    );

    if (reg) {
      if (reg.status === 'Attended') {
        setScanResultMsg(
          `Already Checked In: ${reg.studentName} (${reg.rollNumber || cleanInput}).`
        );
        setScanResultType('info');
        playFeedbackChime('already');
        return;
      }
      try {
        await updateRegistrationStatus(
          reg.registrationId,
          'Attended',
          currentUser.email
        );
        setScanResultMsg(
          `Check-In Verified: ${reg.studentName} (${reg.rollNumber || cleanInput}) marked Present.`
        );
        setScanResultType('success');
        playFeedbackChime('success');
        refreshData();
      } catch (err) {
        console.warn('Network write failed, queuing offline:', err);
        try {
          const queueKey = 'notx_offline_attendance_queue';
          const existingQueue = JSON.parse(localStorage.getItem(queueKey) || '[]');
          existingQueue.push({
            registrationId: reg.registrationId,
            status: 'Attended',
            verifiedBy: currentUser.email,
            studentName: reg.studentName,
            rollNumber: reg.rollNumber || cleanInput,
            timestamp: new Date().toISOString(),
          });
          localStorage.setItem(queueKey, JSON.stringify(existingQueue));
          setScanResultMsg(
            `Saved Offline: ${reg.studentName} queued for automatic sync.`
          );
          setScanResultType('info');
          playFeedbackChime('success');
        } catch {
          setScanResultMsg('Database error during check-in.');
          setScanResultType('error');
          playFeedbackChime('error');
        }
      }
      return;
    }

    const otherEventReg = registrations.find(
      (r) => r.registrationId?.trim().toUpperCase() === cleanInput
    );
    if (otherEventReg) {
      const otherEv = events.find((e) => e.eventId === otherEventReg.eventId);
      setScanResultMsg(
        `Pass mismatch: Issued for "${otherEv?.title || otherEventReg.eventId}".`
      );
      setScanResultType('error');
      playFeedbackChime('error');
      return;
    }

    let studentProfile = allUsers.find(
      (u) =>
        u.rollNumber?.trim().toUpperCase() === cleanInput ||
        u.uid === parsed ||
        u.email?.trim().toUpperCase() === cleanInput
    );
    if (!studentProfile) {
      try {
        studentProfile =
          (await findUserForLogin(cleanInput, activeTenantIdResolved)) || undefined;
      } catch {
        // ignore
      }
    }

    if (studentProfile) {
      try {
        const newRegId = `reg_${Date.now()}`;
        await createRegistration({
          registrationId: newRegId,
          eventId: selectedEventId,
          tenantId: activeTenantIdResolved,
          studentId: studentProfile.uid,
          studentName: studentProfile.name,
          rollNumber: studentProfile.rollNumber || '',
          phone: studentProfile.phone || '',
          year: studentProfile.year || '3rd Year',
          status: 'Attended',
          appliedAt: new Date().toISOString(),
        });
        setScanResultMsg(
          `Spot Auto-Admit: ${studentProfile.name} (${studentProfile.rollNumber}) registered & marked Present.`
        );
        setScanResultType('success');
        playFeedbackChime('success');
        refreshData();
      } catch (err) {
        console.error(err);
        setScanResultMsg('Database error during spot admission.');
        setScanResultType('error');
        playFeedbackChime('error');
      }
    } else {
      setScanResultMsg(`No student or pass found matching "${cleanInput}".`);
      setScanResultType('error');
      playFeedbackChime('error');
    }
  };

  const handleSpotRegister = async () => {
    if (!spotRegisterStudent || !selectedEventId || !activeEvent) return;
    try {
      await createRegistration({
        registrationId: `reg_${Date.now()}`,
        eventId: selectedEventId,
        tenantId: activeTenantIdResolved,
        studentId: spotRegisterStudent.uid,
        studentName: spotRegisterStudent.name,
        rollNumber: spotRegisterStudent.rollNumber || '',
        phone: spotRegisterStudent.phone || '',
        year: spotRegisterStudent.year || '3rd Year',
        status: 'Attended',
        appliedAt: new Date().toISOString(),
      });
      setScanResultMsg(
        `Spot Check-In Complete: ${spotRegisterStudent.name} (${spotRegisterStudent.rollNumber}).`
      );
      setScanResultType('success');
      setSpotRegisterStudent(null);
      refreshData();
    } catch (err) {
      console.error('Spot register failed:', err);
      setScanResultMsg('Failed to complete spot registration.');
      setScanResultType('error');
    }
  };

  const downloadCsvBlob = (csvString: string, filename: string) => {
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const exportToCSV = () => {
    if (!activeEvent) return;
    const headers = [
      'Student Name',
      'Roll Number',
      'Year',
      'Section',
      'Email Address',
      'Phone Number',
      'Registration Type',
      'Team Name',
      'Team Members Details',
      'Attendance Status',
      'Applied At',
    ];
    const rows = activeRegistrations.map((reg) => {
      const profile = allUsers.find(
        (u) =>
          u.uid === reg.studentId ||
          (u.rollNumber &&
            u.rollNumber.toLowerCase() === reg.rollNumber.toLowerCase())
      );
      const email =
        profile?.email ||
        `${reg.rollNumber.toLowerCase()}@${(
          activeTenant?.shortCode || 'campus'
        ).toLowerCase()}.edu`;
      const teamMembersInfo =
        reg.teamMembers
          ?.map(
            (m) =>
              `${m.name} (${m.rollNumber}) [${m.status || 'Pending'}]`
          )
          .join(' | ') || '';

      return [
        `"${(profile?.name || reg.studentName).replace(/"/g, '""')}"`,
        `"${(reg.rollNumber || '').toUpperCase()}"`,
        `"${profile?.year || reg.year || '3rd Year'}"`,
        `"${profile?.section || 'A'}"`,
        `"${email}"`,
        `"${profile?.phone || reg.phone || 'N/A'}"`,
        `"${reg.isTeam ? 'Team' : 'Individual'}"`,
        `"${(reg.teamName || '').replace(/"/g, '""')}"`,
        `"${teamMembersInfo.replace(/"/g, '""')}"`,
        `"${reg.status}"`,
        `"${reg.appliedAt || ''}"`,
      ];
    });
    downloadCsvBlob(
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n'),
      `${activeEvent.title.replace(/\s+/g, '_')}_Registry.csv`
    );
  };

  const exportAttendanceCSV = (targetEvent: DepartmentEvent) => {
    const eventRegs = registrations.filter((r) => r.eventId === targetEvent.eventId);
    if (eventRegs.length === 0) {
      alert('No registrations found for this event.');
      return;
    }
    const headers = [
      'Roll Number',
      'Name',
      'Phone',
      'Section',
      'Team Name',
      'Applied At',
      'Attendance Status',
    ];
    const rows = eventRegs.map((reg) => {
      const profile = allUsers.find((u) => u.uid === reg.studentId);
      return [
        `"${profile?.rollNumber || reg.rollNumber || 'Unknown'}"`,
        `"${(profile?.name || reg.studentName || 'Unknown').replace(/"/g, '""')}"`,
        `"${profile?.phone || reg.phone || 'N/A'}"`,
        `"${profile?.section || 'A'}"`,
        `"${(reg.teamName || 'N/A').replace(/"/g, '""')}"`,
        `"${reg.appliedAt ? new Date(reg.appliedAt).toLocaleString() : 'Unknown'}"`,
        `"${reg.status === 'Attended' ? 'Present' : 'Absent'}"`,
      ];
    });
    downloadCsvBlob(
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n'),
      `Attendance_${targetEvent.title.replace(/\s+/g, '_')}.csv`
    );
  };

  const navItems: Array<{
    id: PanelTab;
    label: string;
    show: boolean;
    badge?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'associates',
      label: 'Associates',
      show: canManageRoles,
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    {
      id: 'coordinators',
      label: 'Coordinators',
      show: canManageRoles,
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      id: 'attendance',
      label: 'Attendance',
      show: canViewAttendanceTab,
      icon: <QrCode className="w-3.5 h-3.5" />,
    },
    {
      id: 'students',
      label: 'Students DB',
      show: canManageRoles,
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'certificates',
      label: 'Certificates',
      show: canManageRoles,
      icon: <Award className="w-3.5 h-3.5" />,
    },
    {
      id: 'tickets',
      label: 'Support Inbox',
      show: canManageRoles,
      badge: openTenantTicketsCount > 0 ? openTenantTicketsCount : undefined,
      icon: <MessageSquare className="w-3.5 h-3.5" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      show: canManageRoles,
      icon: <Settings className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden">
      {/* Executive Command Header */}
      <header className="bg-[var(--surface)] border-b border-[var(--border-subtle)] px-4 sm:px-6 lg:px-8 py-3.5 shrink-0">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onClose}
                aria-label="Back to Profile"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display font-bold text-base sm:text-xl text-[var(--text-primary)] truncate">
                    Executive Control Desk
                  </h1>
                  <Badge variant="accent">
                    {isSuperAdminUser ? 'Super Admin' : currentUser.role}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {activeTenant?.name || branding.appName} · Role permissions, attendance & operations
                </p>
              </div>
            </div>

            {activeTenantIdResolved && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={
                  copiedInviteLink ? (
                    <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )
                }
                onClick={handleCopyInviteLink}
              >
                {copiedInviteLink ? 'Invite Link Copied' : 'Copy Portal Link'}
              </Button>
            )}
          </div>

          {/* Responsive Tab Navigation Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                        : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-[var(--danger)] text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      </header>

      {/* Main Scrollable Console Body */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-12 space-y-4">
          {feedbackMsg && (
            <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs font-medium text-[var(--success)] flex items-center justify-between gap-2">
              <span>{feedbackMsg}</span>
              <button
                type="button"
                onClick={() => setFeedbackMsg('')}
                className="p-1 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {feedbackErr && (
            <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)] flex items-center justify-between gap-2">
              <span>{feedbackErr}</span>
              <button
                type="button"
                onClick={() => setFeedbackErr('')}
                className="p-1 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'associates' && canManageRoles && (
            <AdminAssociatesTab
              associates={associates}
              allUsers={allUsers}
              isTopAdmin={isTopAdmin}
              showCreateAssociate={showCreateAssociate}
              setShowCreateAssociate={setShowCreateAssociate}
              assocSearchRoll={assocSearchRoll}
              setAssocSearchRoll={setAssocSearchRoll}
              assocRollFocused={assocRollFocused}
              setAssocRollFocused={setAssocRollFocused}
              assocTitleSelect={assocTitleSelect}
              setAssocTitleSelect={setAssocTitleSelect}
              assocCustomTitle={assocCustomTitle}
              setAssocCustomTitle={setAssocCustomTitle}
              assocPowers={assocPowers}
              setAssocPowers={setAssocPowers}
              confirmDemoteId={confirmDemoteId}
              setConfirmDemoteId={setConfirmDemoteId}
              confirmDeleteId={confirmDeleteId}
              setConfirmDeleteId={setConfirmDeleteId}
              onCreateAssociate={handleCreateAssociate}
              onTogglePower={handleTogglePower}
              onDemoteUser={handleDemoteUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'coordinators' && canManageRoles && (
            <AdminCoordinatorsTab
              coordinators={coordinators}
              allUsers={allUsers}
              events={events}
              isTopAdmin={isTopAdmin}
              showCreateCoordinator={showCreateCoordinator}
              setShowCreateCoordinator={setShowCreateCoordinator}
              coordSearchRoll={coordSearchRoll}
              setCoordSearchRoll={setCoordSearchRoll}
              coordRollFocused={coordRollFocused}
              setCoordRollFocused={setCoordRollFocused}
              coordAssignedEvents={coordAssignedEvents}
              setCoordAssignedEvents={setCoordAssignedEvents}
              activeEditingCoordId={activeEditingCoordId}
              setActiveEditingCoordId={setActiveEditingCoordId}
              confirmDemoteId={confirmDemoteId}
              setConfirmDemoteId={setConfirmDemoteId}
              confirmDeleteId={confirmDeleteId}
              setConfirmDeleteId={setConfirmDeleteId}
              onCreateCoordinator={handleCreateCoordinator}
              onToggleEventAssignment={handleToggleEventAssignment}
              onDemoteUser={handleDemoteUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'attendance' && canViewAttendanceTab && (
            <AdminAttendanceTab
              manageableEvents={manageableEvents}
              selectedEventId={selectedEventId}
              setSelectedEventId={setSelectedEventId}
              activeEvent={activeEvent}
              activeRegistrations={activeRegistrations}
              filteredRegistrations={filteredRegistrations}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              showQRScanner={showQRScanner}
              setShowQRScanner={setShowQRScanner}
              scannedRollInput={scannedRollInput}
              setScannedRollInput={setScannedRollInput}
              scanResultMsg={scanResultMsg}
              scanResultType={scanResultType}
              spotRegisterStudent={spotRegisterStudent}
              onQRCheckIn={handleQRCheckIn}
              onSpotRegister={handleSpotRegister}
              onToggleAttendance={handleToggleAttendance}
              onExportFullCSV={exportToCSV}
              onExportAttendanceCSV={exportAttendanceCSV}
            />
          )}

          {activeTab === 'students' && canManageRoles && (
            <AdminStudentsTab
              filteredStudents={filteredStudents}
              groupedStudents={groupedStudents}
              expandedGroupKeys={expandedGroupKeys}
              isAllGroupsExpanded={isAllGroupsExpanded}
              onToggleGroupExpansion={toggleGroupExpansion}
              onExpandCollapseAll={() =>
                setExpandedGroupKeys(isAllGroupsExpanded ? [] : allGroupKeys)
              }
              studentSearch={studentSearch}
              setStudentSearch={setStudentSearch}
              studentYearFilter={studentYearFilter}
              setStudentYearFilter={setStudentYearFilter}
              studentSectionFilter={studentSectionFilter}
              setStudentSectionFilter={setStudentSectionFilter}
              selectedStudentIds={selectedStudentIds}
              setSelectedStudentIds={setSelectedStudentIds}
              masterCheckboxRef={masterCheckboxRef}
              expandedStudentId={expandedStudentId}
              setExpandedStudentId={setExpandedStudentId}
              showBulkAdd={showBulkAdd}
              setShowBulkAdd={setShowBulkAdd}
              bulkMode={bulkMode}
              setBulkMode={setBulkMode}
              seriesPrefix={seriesPrefix}
              setSeriesPrefix={setSeriesPrefix}
              seriesStart={seriesStart}
              setSeriesStart={setSeriesStart}
              seriesEnd={seriesEnd}
              setSeriesEnd={setSeriesEnd}
              bulkText={bulkText}
              setBulkText={setBulkText}
              passwordOption={passwordOption}
              setPasswordOption={setPasswordOption}
              presetPassword={presetPassword}
              setPresetPassword={setPresetPassword}
              isGeneratingStudents={isGeneratingStudents}
              onBulkAddStudents={handleBulkAddStudents}
              onBulkDeleteStudents={handleBulkDeleteStudents}
              onResetPassword={handleResetPassword}
              confirmDeleteId={confirmDeleteId}
              setConfirmDeleteId={setConfirmDeleteId}
              onDeleteUser={handleDeleteUser}
              isTopAdmin={isTopAdmin}
            />
          )}

          {activeTab === 'certificates' && canManageRoles && (
            <AdminCertificatesTab
              events={events}
              registrations={registrations}
              dbCertificates={dbCertificates}
              isCertificatesEnabled={isCertificatesEnabled}
              isSyncingCerts={isSyncingCerts}
              certSubTab={certSubTab}
              setCertSubTab={setCertSubTab}
              certEventFilter={certEventFilter}
              setCertEventFilter={setCertEventFilter}
              certSearch={certSearch}
              setCertSearch={setCertSearch}
              copiedCertId={copiedCertId}
              batchEventStatusFilter={batchEventStatusFilter}
              setBatchEventStatusFilter={setBatchEventStatusFilter}
              batchEventSearch={batchEventSearch}
              setBatchEventSearch={setBatchEventSearch}
              expandedEventId={expandedEventId}
              setExpandedEventId={setExpandedEventId}
              selectedParticipantsMap={selectedParticipantsMap}
              isGeneratingBatchEventId={isGeneratingBatchEventId}
              participantSearchMap={participantSearchMap}
              setParticipantSearchMap={setParticipantSearchMap}
              onSyncCertificates={handleSyncCertificates}
              onOpenVerifyModal={() => {
                setVerifyInitialId('');
                setIsVerifyModalOpen(true);
              }}
              onOpenManualIssueModal={() => setShowManualIssueModal(true)}
              onOpenTemplateStudio={() => setIsEditCertModalOpen(true)}
              onToggleCertificatesEnabled={() => handleToggleCertificates()}
              onGenerateBatch={handleGenerateBatchForEvent}
              onRevokeBatch={handleRevokeBatchForEvent}
              onToggleParticipantSelect={handleToggleParticipantSelect}
              onSelectAllParticipants={handleSelectAllParticipants}
              onCopyCertId={handleCopyCertId}
              onPreviewCert={(cert) => setActivePreviewCert(cert)}
              onOpenPeersModal={(ev) => setActivePeersEvent(ev)}
              onDeleteCert={handleDeleteCert}
            />
          )}

          {activeTab === 'tickets' && canManageRoles && (
            <AdminSupportTicketsTab
              filteredTickets={filteredTenantTickets}
              selectedTicket={selectedTicket}
              selectedTicketId={selectedTicketId}
              setSelectedTicketId={setSelectedTicketId}
              ticketSearch={ticketSearch}
              setTicketSearch={setTicketSearch}
              ticketStatusFilter={ticketStatusFilter}
              setTicketStatusFilter={setTicketStatusFilter}
              ticketReplyText={ticketReplyText}
              setTicketReplyText={setTicketReplyText}
              isSendingTicketReply={isSendingTicketReply}
              isUpdatingTicketStatus={isUpdatingTicketStatus}
              onSendReply={handleSendDeptReply}
              onUpdateStatus={handleUpdateDeptTicketStatus}
            />
          )}

          {activeTab === 'settings' && canManageRoles && (
            <AdminSettingsTab
              currentUser={currentUser}
              branding={branding}
              supportInfo={supportInfo}
              isCertificatesEnabled={isCertificatesEnabled}
              usersCount={allUsers.length}
              eventsCount={events.length}
              registrationsCount={registrations.length}
              certificatesCount={dbCertificates.length}
              onOpenBrandingModal={() => setIsEditBrandingModalOpen(true)}
              onToggleCertificates={(next) => handleToggleCertificates(next)}
              onOpenCertStudioModal={() => setIsEditCertModalOpen(true)}
              onOpenSupportBoxModal={() => setIsEditSupportModalOpen(true)}
              onOpenDataExportModal={() => {
                setResetModalInitialTab('export');
                setIsResetModalOpen(true);
              }}
              onOpenTermResetModal={() => {
                setResetModalInitialTab('reset');
                setIsResetModalOpen(true);
              }}
            />
          )}
        </div>
      </div>

      {/* Sub-Modals */}
      <EditSupportBoxModal
        isOpen={isEditSupportModalOpen}
        onClose={() => setIsEditSupportModalOpen(false)}
        currentInfo={supportInfo}
        onSaved={(updated) => {
          setSupportInfo(updated);
          setFeedbackMsg('Support desk information updated!');
          setTimeout(() => setFeedbackMsg(''), 3000);
        }}
      />

      <CertificateTemplateModal
        isOpen={isEditCertModalOpen}
        onClose={() => setIsEditCertModalOpen(false)}
        currentTemplate={certificateTemplate}
        onSave={handleSaveCertificateTemplate}
        isCertificatesEnabled={isCertificatesEnabled}
        onToggleEnabled={handleToggleCertificates}
      />

      {activePeersEvent && (
        <CertificateRecipientsModal
          isOpen={Boolean(activePeersEvent)}
          onClose={() => setActivePeersEvent(null)}
          eventTitle={activePeersEvent.title}
          eventDate={activePeersEvent.date}
          eventVenue={activePeersEvent.venue}
          certificates={dbCertificates.filter(
            (c) => c.eventId === activePeersEvent.eventId
          )}
          template={certificateTemplate}
        />
      )}

      <CertificateVerificationModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        initialId={verifyInitialId}
        template={certificateTemplate}
        activeTenant={activeTenant}
      />

      <Dialog
        isOpen={showManualIssueModal}
        onClose={() => setShowManualIssueModal(false)}
        title="Issue Custom Certificate"
        description="Manually generate an official verifiable credential for any student."
        size="md"
        mode="adaptive"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowManualIssueModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="manual-cert-form" variant="primary">
              Issue Certificate
            </Button>
          </div>
        }
      >
        <form id="manual-cert-form" onSubmit={handleIssueSingleCert} className="space-y-4">
          <Select
            label="Select Student"
            value={manualStudentUid}
            onChange={(e) => setManualStudentUid(e.target.value)}
          >
            {allUsers
              .filter((u) => u.uid !== 'admin_master')
              .map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.name} ({u.rollNumber || u.email})
                </option>
              ))}
          </Select>

          <Select
            label="Select Event"
            value={manualEventId}
            onChange={(e) => setManualEventId(e.target.value)}
          >
            {events.map((ev) => (
              <option key={ev.eventId} value={ev.eventId}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </Select>
        </form>
      </Dialog>

      <Dialog
        isOpen={Boolean(activePreviewCert)}
        onClose={() => setActivePreviewCert(null)}
        title="Certificate Preview"
        description={
          activePreviewCert ? `ID: ${activePreviewCert.certificateId}` : undefined
        }
        size="lg"
        mode="adaptive"
      >
        {activePreviewCert && (
          <div className="space-y-4">
            <CertificateCard
              template={certificateTemplate}
              studentName={activePreviewCert.studentName}
              rollNumber={activePreviewCert.rollNumber}
              event={{
                title: activePreviewCert.eventTitle,
                date: activePreviewCert.eventDate,
                venue: activePreviewCert.eventVenue || 'Campus Auditorium',
              }}
              certificateId={activePreviewCert.certificateId}
              issueDate={activePreviewCert.issueDate}
              onViewPeers={() => {
                const ev = events.find(
                  (e) => e.eventId === activePreviewCert.eventId
                );
                if (ev) setActivePeersEvent(ev);
              }}
              peersCount={
                dbCertificates.filter((c) => c.eventId === activePreviewCert.eventId)
                  .length
              }
            />
          </div>
        )}
      </Dialog>

      <ResetAssociationModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        currentUser={currentUser}
        allUsers={allUsers}
        events={events}
        registrations={registrations}
        initialTab={resetModalInitialTab}
        activeTenant={activeTenant}
        onResetComplete={() => {
          refreshData();
          setFeedbackMsg(
            'Prior association records wiped cleanly. Welcome to the new academic term!'
          );
          setTimeout(() => setFeedbackMsg(''), 7000);
        }}
      />

      {isTopAdmin && (
        <EditBrandingModal
          isOpen={isEditBrandingModalOpen}
          onClose={() => setIsEditBrandingModalOpen(false)}
          currentBranding={branding}
          tenantId={activeTenantIdResolved}
          onSaved={(updated) => {
            setBranding(updated);
            refreshData();
            setFeedbackMsg(`Brand updated to "${updated.appName}".`);
            setTimeout(() => setFeedbackMsg(''), 4000);
          }}
        />
      )}
    </div>
  );
}
