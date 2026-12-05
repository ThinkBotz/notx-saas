import React, { useState, useEffect } from 'react';
import {
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  Mail,
  Linkedin,
  Github,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Code2,
} from 'lucide-react';
import {
  PlatformBuilder,
  PlatformDevConfig,
  DEFAULT_PLATFORM_BUILDERS,
  DEFAULT_PLATFORM_DEV_CONFIG,
  AppBranding,
  DEFAULT_BRANDING,
  DEV_COLOR_PRESETS,
} from '../types';
import { updatePlatformDevConfig } from '../firebase';
import { Dialog, Button, Input, Textarea, Select, Card, Badge, EmptyState } from './ui';

interface ManagePlatformDevelopersModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig?: PlatformDevConfig;
  branding?: AppBranding;
  onSaved?: (updated: PlatformDevConfig) => void;
}

export default function ManagePlatformDevelopersModal({
  isOpen,
  onClose,
  currentConfig,
  branding = DEFAULT_BRANDING,
  onSaved,
}: ManagePlatformDevelopersModalProps) {
  const [activeTab, setActiveTab] = useState<'members' | 'settings'>('members');
  const [sectionTitle, setSectionTitle] = useState(
    currentConfig?.sectionTitle || DEFAULT_PLATFORM_DEV_CONFIG.sectionTitle
  );
  const [badgeText, setBadgeText] = useState(
    currentConfig?.badgeText || DEFAULT_PLATFORM_DEV_CONFIG.badgeText
  );
  const [subtitle, setSubtitle] = useState(
    currentConfig?.subtitle || DEFAULT_PLATFORM_DEV_CONFIG.subtitle
  );
  const [members, setMembers] = useState<PlatformBuilder[]>(() =>
    currentConfig?.members && currentConfig.members.length > 0
      ? [...currentConfig.members]
      : [...DEFAULT_PLATFORM_BUILDERS]
  );

  const [editingMember, setEditingMember] = useState<PlatformBuilder | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const cfg = currentConfig || DEFAULT_PLATFORM_DEV_CONFIG;
      setSectionTitle(cfg.sectionTitle || DEFAULT_PLATFORM_DEV_CONFIG.sectionTitle);
      setBadgeText(cfg.badgeText || DEFAULT_PLATFORM_DEV_CONFIG.badgeText);
      setSubtitle(cfg.subtitle || DEFAULT_PLATFORM_DEV_CONFIG.subtitle);
      setMembers(
        cfg.members && cfg.members.length > 0
          ? [...cfg.members]
          : [...DEFAULT_PLATFORM_BUILDERS]
      );
      setEditingMember(null);
      setIsAddingNew(false);
      setSaveSuccess(false);
      setErrorMessage(null);
      setActiveTab('members');
    }
  }, [isOpen, currentConfig]);

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= members.length) return;
    const next = [...members];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setMembers(next);
  };

  const handleDeleteMember = (id: string, name: string) => {
    if (window.confirm(`Remove ${name} from the platform builders list?`)) {
      setMembers((prev) => prev.filter((m) => m.id !== id));
      if (editingMember?.id === id) {
        setEditingMember(null);
        setIsAddingNew(false);
      }
    }
  };

  const handleStartAdd = () => {
    setEditingMember({
      id: `dev-${Date.now()}`,
      name: '',
      rollNumber: '',
      role: '',
      department: '',
      bio: '',
      specialty: '',
      badge: 'BUILDER',
      badgeColor: 'amber',
      email: '',
      linkedin: '',
      github: '',
      profilePic: '',
    });
    setIsAddingNew(true);
  };

  const handleSaveMemberForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editingMember.name.trim()) {
      alert('Developer name is required.');
      return;
    }

    const preset =
      DEV_COLOR_PRESETS[editingMember.badgeColor || 'amber'] || DEV_COLOR_PRESETS.amber;
    const resolvedMember: PlatformBuilder = {
      ...editingMember,
      badgeStyle: preset.badge,
      accentBg: preset.accentBg,
      accentColor: preset.accentColor,
    };

    if (isAddingNew) {
      setMembers((prev) => [...prev, resolvedMember]);
    } else {
      setMembers((prev) =>
        prev.map((m) => (m.id === editingMember.id ? resolvedMember : m))
      );
    }
    setEditingMember(null);
    setIsAddingNew(false);
  };

  const handleResetToDefaults = () => {
    if (window.confirm('Reset developer directory & banner info to defaults?')) {
      setSectionTitle(DEFAULT_PLATFORM_DEV_CONFIG.sectionTitle);
      setBadgeText(DEFAULT_PLATFORM_DEV_CONFIG.badgeText);
      setSubtitle(DEFAULT_PLATFORM_DEV_CONFIG.subtitle);
      setMembers([...DEFAULT_PLATFORM_BUILDERS]);
      setEditingMember(null);
      setIsAddingNew(false);
    }
  };

  const handleSaveAll = async () => {
    if (
      members.length === 0 &&
      !window.confirm('You have 0 developer members. Save anyway?')
    ) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    const payload: PlatformDevConfig = {
      sectionTitle: sectionTitle?.trim() || DEFAULT_PLATFORM_DEV_CONFIG.sectionTitle,
      badgeText: badgeText?.trim() || DEFAULT_PLATFORM_DEV_CONFIG.badgeText,
      subtitle: subtitle?.trim() || DEFAULT_PLATFORM_DEV_CONFIG.subtitle,
      members: members.map((m, idx) => ({ ...m, order: idx })),
    };

    try {
      await updatePlatformDevConfig(payload);
      setSaveSuccess(true);
      onSaved?.(payload);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 900);
    } catch (err: any) {
      console.error('Failed to save platform devs:', err);
      setErrorMessage(err?.message || 'Failed to update platform developers.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Platform Builders & Dev Roster"
      description={`Global developer credits synced across ${branding.appName || 'NotX'} portals`}
      size="xl"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleResetToDefaults}
          >
            Reset Defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
              onClick={handleSaveAll}
            >
              Publish Changes
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {saveSuccess && (
          <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs text-[var(--success)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Platform developers roster saved!</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'members'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs font-semibold'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Developers ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'settings'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs font-semibold'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Banner Settings
          </button>
        </div>

        {activeTab === 'members' ? (
          <div className="space-y-4">
            {editingMember ? (
              <Card padding="md" variant="subtle" className="space-y-4">
                <form onSubmit={handleSaveMemberForm} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {isAddingNew ? 'Add New Developer' : `Edit ${editingMember.name}`}
                    </h4>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingMember(null);
                        setIsAddingNew(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Full Name *"
                      required
                      value={editingMember.name}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, name: e.target.value })
                      }
                    />
                    <Input
                      label="Roll Number / ID"
                      value={editingMember.rollNumber || ''}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          rollNumber: e.target.value.toUpperCase(),
                        })
                      }
                    />
                    <Input
                      label="Role / Title"
                      value={editingMember.role || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, role: e.target.value })
                      }
                    />
                    <Input
                      label="Department / Cohort"
                      value={editingMember.department || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, department: e.target.value })
                      }
                    />
                    <Input
                      label="Badge Label"
                      value={editingMember.badge || ''}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          badge: e.target.value.toUpperCase(),
                        })
                      }
                    />
                    <Select
                      label="Badge Color"
                      value={editingMember.badgeColor || 'amber'}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, badgeColor: e.target.value })
                      }
                    >
                      <option value="amber">Amber</option>
                      <option value="rose">Rose</option>
                      <option value="cyan">Cyan</option>
                      <option value="violet">Violet</option>
                      <option value="emerald">Emerald</option>
                      <option value="teal">Teal</option>
                    </Select>
                  </div>

                  <Textarea
                    label="Bio & Contributions"
                    rows={2}
                    value={editingMember.bio || editingMember.specialty || ''}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        bio: e.target.value,
                        specialty: e.target.value,
                      })
                    }
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      label="Email"
                      leftIcon={<Mail className="w-3.5 h-3.5" />}
                      value={editingMember.email || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, email: e.target.value })
                      }
                    />
                    <Input
                      label="LinkedIn URL"
                      leftIcon={<Linkedin className="w-3.5 h-3.5" />}
                      value={editingMember.linkedin || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, linkedin: e.target.value })
                      }
                    />
                    <Input
                      label="GitHub URL"
                      leftIcon={<Github className="w-3.5 h-3.5" />}
                      value={editingMember.github || ''}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, github: e.target.value })
                      }
                    />
                  </div>

                  <Input
                    label="Profile Photo URL"
                    value={editingMember.profilePic || ''}
                    onChange={(e) =>
                      setEditingMember({ ...editingMember, profilePic: e.target.value })
                    }
                    placeholder="https://…"
                  />

                  <div className="flex justify-end gap-2">
                    <Button type="submit" variant="primary" size="sm">
                      Save Member to Draft
                    </Button>
                  </div>
                </form>
              </Card>
            ) : (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs text-[var(--text-secondary)]">
                  Reorder members to control display order across tenant directories.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleStartAdd}
                >
                  Add Developer
                </Button>
              </div>
            )}

            {members.length === 0 ? (
              <EmptyState
                icon={<Code2 className="w-5 h-5" />}
                title="No developers configured"
                description="Add a builder or reset to default engineering team."
              />
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {members.map((member, index) => {
                  const avatar =
                    member.profilePic ||
                    `https://api.dicebear.com/9.x/notionists/svg?seed=${
                      member.rollNumber || member.name || index
                    }`;
                  return (
                    <Card
                      key={member.id || member.rollNumber || index}
                      padding="sm"
                      className="flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="text-xs font-mono text-[var(--text-muted)] w-5">
                          #{index + 1}
                        </span>
                        <img
                          src={avatar}
                          alt={member.name}
                          className="w-10 h-10 rounded-xl object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {member.name}
                            </span>
                            <Badge variant="accent">{member.badge || 'BUILDER'}</Badge>
                            {member.rollNumber && (
                              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                {member.rollNumber}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {member.bio || member.specialty}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={index === 0}
                          onClick={() => handleMove(index, 'up')}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={index === members.length - 1}
                          onClick={() => handleMove(index, 'down')}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingMember({ ...member });
                            setIsAddingNew(false);
                          }}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteMember(member.id, member.name)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
            <Input
              label="Section Heading"
              value={sectionTitle}
              onChange={(e) => setSectionTitle(e.target.value)}
            />
            <Input
              label="Badge Pill Text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
            />
            <Textarea
              label="Subtitle Template ({appName} will be substituted dynamically)"
              rows={2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
        )}
      </div>
    </Dialog>
  );
}
