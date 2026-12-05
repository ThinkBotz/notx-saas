import React, { useState } from 'react';
import {
  Save,
  RotateCcw,
  Eye,
  Sliders,
  Check,
  Palette,
  Type,
  Building2,
  UserCheck,
} from 'lucide-react';
import { CertificateTemplate, DEFAULT_CERTIFICATE_TEMPLATE } from '../types';
import CertificateCard from './CertificateCard';
import { Dialog, Button, Input, Select, Textarea, Switch, Badge } from './ui';

interface CertificateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTemplate?: CertificateTemplate;
  onSave: (template: CertificateTemplate) => Promise<void>;
  isCertificatesEnabled: boolean;
  onToggleEnabled: (enabled: boolean) => Promise<void>;
}

const CERT_THEMES = [
  { id: 'indigo', name: 'Indigo', color: 'bg-indigo-600' },
  { id: 'gold', name: 'Gold', color: 'bg-amber-500' },
  { id: 'emerald', name: 'Emerald', color: 'bg-emerald-600' },
  { id: 'crimson', name: 'Crimson', color: 'bg-rose-600' },
  { id: 'slate', name: 'Obsidian', color: 'bg-neutral-800' },
];

const PLACEHOLDER_TOKENS = [
  '{eventTitle}',
  '{eventDate}',
  '{eventVenue}',
  '{name}',
  '{rollNumber}',
];

export const CertificateTemplateModal: React.FC<CertificateTemplateModalProps> = ({
  isOpen,
  onClose,
  currentTemplate,
  onSave,
  isCertificatesEnabled,
  onToggleEnabled,
}) => {
  const [template, setTemplate] = useState<CertificateTemplate>(() => ({
    ...DEFAULT_CERTIFICATE_TEMPLATE,
    ...(currentTemplate || {}),
  }));

  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleInsertToken = (token: string) => {
    setTemplate((prev) => ({
      ...prev,
      bodyText: `${prev.bodyText} ${token}`,
    }));
  };

  const handleReset = () => {
    if (window.confirm('Reset certificate template to standard departmental defaults?')) {
      setTemplate(DEFAULT_CERTIFICATE_TEMPLATE);
      setFeedback({ type: 'success', message: 'Reset to default template settings.' });
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      await onSave(template);
      setFeedback({ type: 'success', message: 'Certificate template saved!' });
      setTimeout(() => setFeedback(null), 2500);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', message: 'Failed to save certificate template.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async () => {
    setIsToggling(true);
    try {
      await onToggleEnabled(!isCertificatesEnabled);
      setFeedback({
        type: 'success',
        message: !isCertificatesEnabled
          ? 'Student certificates are now enabled.'
          : 'Student certificates are now paused.',
      });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', message: 'Failed to update certificate status.' });
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Certificate Template Studio"
      description="Customize styling, wording tokens, and authorized signatories."
      size="xl"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              size="sm"
              variant={isCertificatesEnabled ? 'outline' : 'secondary'}
              loading={isToggling}
              onClick={handleToggle}
            >
              {isCertificatesEnabled ? 'Pause Student Viewing' : 'Enable Student Viewing'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleReset}
            >
              Reset
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button
              type="submit"
              form="certificate-template-form"
              variant="primary"
              loading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Template
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border ${
              feedback.type === 'success'
                ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--success)]'
                : 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Mobile Tab Switcher (Editor / Live Preview) */}
        <div className="flex md:hidden items-center justify-between gap-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'editor'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Live Preview
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Form Column */}
          <form
            id="certificate-template-form"
            onSubmit={handleSave}
            className={`md:col-span-7 space-y-4 ${
              activeTab === 'editor' ? 'block' : 'hidden md:block'
            }`}
          >
            {/* Theme & Seal */}
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Palette className="w-4 h-4 text-[var(--accent)]" />
                <span>Theme & Seal Style</span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {CERT_THEMES.map((thm) => {
                  const selected = template.theme === thm.id;
                  return (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() =>
                        setTemplate((t) => ({ ...t, theme: thm.id as any }))
                      }
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-primary)] font-semibold'
                          : 'bg-[var(--surface)]/50 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full ${thm.color} flex items-center justify-center text-white`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                      <span className="truncate">{thm.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <Select
                  label="Badge Symbol"
                  value={template.badgeStyle || 'seal'}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, badgeStyle: e.target.value as any }))
                  }
                >
                  <option value="seal">Academic Seal</option>
                  <option value="shield">Verified Shield</option>
                  <option value="star">Excellence Star</option>
                  <option value="ribbon">Distinction Ribbon</option>
                </Select>

                <div className="flex items-end pb-1">
                  <Switch
                    checked={Boolean(template.accentBorder)}
                    onChange={(checked) =>
                      setTemplate((t) => ({ ...t, accentBorder: checked }))
                    }
                    label="Inner Frame Border"
                  />
                </div>
              </div>
            </div>

            {/* Organization */}
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Building2 className="w-4 h-4 text-[var(--accent)]" />
                <span>Issuing Organization</span>
              </div>

              <Input
                label="Organization Header *"
                required
                value={template.orgName}
                onChange={(e) =>
                  setTemplate((t) => ({ ...t, orgName: e.target.value }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Department / Unit *"
                  required
                  value={template.departmentName}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, departmentName: e.target.value }))
                  }
                />
                <Input
                  label="Institution Subtitle"
                  value={template.institutionName || ''}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, institutionName: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Titles & Body Tokens */}
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Type className="w-4 h-4 text-[var(--accent)]" />
                <span>Certificate Wording</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Title *"
                  required
                  value={template.certificateTitle}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, certificateTitle: e.target.value }))
                  }
                />
                <Input
                  label="Presentation Lead-In *"
                  required
                  value={template.certifyStatement}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, certifyStatement: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Insert Dynamic Tokens
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {PLACEHOLDER_TOKENS.map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => handleInsertToken(tok)}
                        className="px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[11px] font-mono text-[var(--text-primary)] cursor-pointer"
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                </div>
                <Textarea
                  rows={3}
                  value={template.bodyText}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, bodyText: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Signatories */}
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <UserCheck className="w-4 h-4 text-[var(--accent)]" />
                <span>Signatories & Verification</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2">
                  <span className="text-[11px] font-mono font-semibold text-[var(--accent)] block">
                    Primary Signatory
                  </span>
                  <Input
                    required
                    placeholder="Signer Name"
                    value={template.signatory1Name}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory1Name: e.target.value }))
                    }
                  />
                  <Input
                    required
                    placeholder="Designation"
                    value={template.signatory1Title}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory1Title: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Unit / Department"
                    value={template.signatory1Dept}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory1Dept: e.target.value }))
                    }
                  />
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2">
                  <span className="text-[11px] font-mono font-semibold text-[var(--accent)] block">
                    Secondary Signatory
                  </span>
                  <Input
                    required
                    placeholder="Signer Name"
                    value={template.signatory2Name}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory2Name: e.target.value }))
                    }
                  />
                  <Input
                    required
                    placeholder="Designation"
                    value={template.signatory2Title}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory2Title: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Unit / Department"
                    value={template.signatory2Dept}
                    onChange={(e) =>
                      setTemplate((t) => ({ ...t, signatory2Dept: e.target.value }))
                    }
                  />
                </div>
              </div>

              <Switch
                checked={Boolean(template.showVerificationBadge)}
                onChange={(checked) =>
                  setTemplate((t) => ({ ...t, showVerificationBadge: checked }))
                }
                label="Show Footer Verification Watermark"
              />

              {template.showVerificationBadge && (
                <Input
                  placeholder="Footer verification note…"
                  value={template.footerNote || ''}
                  onChange={(e) =>
                    setTemplate((t) => ({ ...t, footerNote: e.target.value }))
                  }
                />
              )}
            </div>
          </form>

          {/* Live Preview Column */}
          <div
            className={`md:col-span-5 space-y-3 ${
              activeTab === 'preview' ? 'block' : 'hidden md:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Live Certificate Preview
              </span>
              <Badge variant={isCertificatesEnabled ? 'success' : 'warning'}>
                {isCertificatesEnabled ? 'Enabled' : 'Paused'}
              </Badge>
            </div>
            <CertificateCard
              template={template}
              studentName="Sample Student"
              rollNumber="224G1A3301"
              certificateId="NOTX-CERT-SAMPLE"
              issueDate={new Date().toISOString().split('T')[0]}
              event={{
                eventId: 'sample',
                tenantId: 'sample',
                title: 'AI Systems Hackathon',
                category: 'Hackathons',
                description: '',
                date: new Date().toISOString().split('T')[0],
                startTime: '10:00 AM',
                endTime: '04:00 PM',
                duration: '6 Hours',
                venue: 'Main Auditorium',
                facultyCoordinator: template.signatory1Name,
                studentCoordinators: 'Organizing Team',
                maxParticipants: 100,
                registrationDeadline: '',
                posterImage: '',
                createdAt: '',
              }}
            />
          </div>
        </div>
      </div>
    </Dialog>
  );
};

export default CertificateTemplateModal;
