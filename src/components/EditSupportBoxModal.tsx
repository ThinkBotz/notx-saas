import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Mail, Phone, MapPin, Clock, HelpCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import { SupportInfo, DEFAULT_SUPPORT_INFO } from '../types';
import { updateSupportInfo } from '../firebase';
import { Dialog, Button, Input, Textarea } from './ui';

interface EditSupportBoxModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentInfo?: SupportInfo;
  onSaved?: (updated: SupportInfo) => void;
}

export default function EditSupportBoxModal({
  isOpen,
  onClose,
  currentInfo,
  onSaved,
}: EditSupportBoxModalProps) {
  const [formData, setFormData] = useState<SupportInfo>(() =>
    currentInfo ? { ...DEFAULT_SUPPORT_INFO, ...currentInfo } : { ...DEFAULT_SUPPORT_INFO }
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(
        currentInfo ? { ...DEFAULT_SUPPORT_INFO, ...currentInfo } : { ...DEFAULT_SUPPORT_INFO }
      );
      setSaveSuccess(false);
      setErrorMessage(null);
    }
  }, [isOpen, currentInfo]);

  const handleChange = (field: keyof SupportInfo, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset all support box fields to department defaults?')) {
      setFormData({ ...DEFAULT_SUPPORT_INFO });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      await updateSupportInfo(formData);
      setSaveSuccess(true);
      onSaved?.(formData);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error('Failed to save support info:', err);
      setErrorMessage(err.message || 'Failed to update support info. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Support Desk Info"
      description="Updates help desk contact details across Profile and Contact Center views."
      size="lg"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleResetDefaults}
          >
            Reset Defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="support-box-form"
              variant="primary"
              loading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Changes
            </Button>
          </div>
        </div>
      }
    >
      <form id="support-box-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {saveSuccess && (
          <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs text-[var(--success)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Support desk information updated!</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
            Desk Identity
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Support Desk Title *"
              required
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
            />
            <Input
              label="Badge Label"
              value={formData.badge || 'OFFICIAL CHANNELS'}
              onChange={(e) => handleChange('badge', e.target.value)}
            />
          </div>
          <Input
            label="Subtitle / Description"
            value={formData.subtitle}
            onChange={(e) => handleChange('subtitle', e.target.value)}
          />
        </div>

        <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
            Contact & Office Hours
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Official Email *"
              type="email"
              required
              leftIcon={<Mail className="w-4 h-4" />}
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
            />
            <Input
              label="Phone Number *"
              required
              leftIcon={<Phone className="w-4 h-4" />}
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
            <Input
              label="Office Location"
              leftIcon={<MapPin className="w-4 h-4" />}
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
            />
            <Input
              label="Office Timings"
              leftIcon={<Clock className="w-4 h-4" />}
              value={formData.timing}
              onChange={(e) => handleChange('timing', e.target.value)}
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Urgent Assistance Callout</span>
          </h4>
          <Input
            label="Callout Title"
            value={formData.urgentHelpTitle}
            onChange={(e) => handleChange('urgentHelpTitle', e.target.value)}
          />
          <Textarea
            label="Callout Details"
            rows={2}
            value={formData.urgentHelpText}
            onChange={(e) => handleChange('urgentHelpText', e.target.value)}
          />
        </div>
      </form>
    </Dialog>
  );
}
