import React, { useState } from 'react';
import { Save, Upload, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';
import { AssociateMember } from '../types';
import { uploadToCloudinary } from '../cloudinary';
import { createAssociate, updateAssociate, deleteAssociate } from '../firebase';
import { Dialog, Button, Input, Select, Textarea } from './ui';

interface EditAssociateModalProps {
  member?: AssociateMember | null;
  tenantName: string;
  tenantId: string;
  onClose: () => void;
  onSaved: (savedAssociate: AssociateMember) => void;
  onDeleted?: (id: string) => void;
}

export default function EditAssociateModal({
  member,
  tenantName,
  tenantId,
  onClose,
  onSaved,
  onDeleted,
}: EditAssociateModalProps) {
  const isEditing = Boolean(member && member.id);

  const [name, setName] = useState(member?.name || '');
  const [rollNumber, setRollNumber] = useState(member?.rollNumber || '');
  const [position, setPosition] = useState(member?.position || '');
  const [category, setCategory] = useState<
    'ALL' | 'EXECUTIVES' | 'TECH' | 'OPERATIONS' | 'STUDENTS'
  >(member?.category || 'EXECUTIVES');
  const [year, setYear] = useState(member?.year || '3rd Year');
  const [section, setSection] = useState(member?.section || 'A');
  const [responsibilities, setResponsibilities] = useState(member?.responsibilities || '');
  const [skills, setSkills] = useState(member?.skills || '');
  const [linkedin, setLinkedin] = useState(member?.linkedin || '');
  const [profilePic, setProfilePic] = useState(member?.profile_pic || '');

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoUpload = async (file: File) => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      const url = await uploadToCloudinary(file);
      setProfilePic(url);
    } catch (err: any) {
      console.error('Cloudinary photo upload failed:', err);
      setError(err.message || 'Failed to upload photo to Cloudinary.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Member name is required.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const cleanRoll = rollNumber.trim().toUpperCase();
      const cleanTenant = tenantId.trim().toLowerCase();
      const targetId = member?.id || `assoc_${cleanRoll.toLowerCase() || Date.now()}`;

      const associatePayload: AssociateMember = {
        id: targetId,
        tenantId: cleanTenant,
        name: name.trim(),
        rollNumber: cleanRoll,
        position: position.trim() || 'Associate Member',
        category,
        year,
        section: section.trim().toUpperCase(),
        responsibilities: responsibilities.trim(),
        skills: skills.trim(),
        linkedin: linkedin.trim(),
        profile_pic: profilePic.trim(),
        created_at: member?.created_at || new Date().toISOString(),
      };

      if (isEditing) {
        await updateAssociate(targetId, associatePayload);
      } else {
        await createAssociate(associatePayload);
      }

      onSaved(associatePayload);
      onClose();
    } catch (err: any) {
      console.error('Failed to save associate card to Firestore:', err);
      setError(err.message || 'Failed to save card. Please check permissions.');
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!member?.id) return;
    if (
      !window.confirm(
        `Delete the badge for ${member.name}? This will remove it from the associates showcase.`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAssociate(member.id);
      onDeleted?.(member.id);
      onClose();
    } catch (err: any) {
      console.error('Failed to delete associate badge:', err);
      setError(err.message || 'Failed to delete badge.');
      setIsDeleting(false);
    }
  };

  const previewAvatar =
    profilePic ||
    `https://api.dicebear.com/9.x/notionists/svg?seed=${rollNumber || member?.id || 'assoc'}`;

  return (
    <Dialog
      isOpen
      onClose={onClose}
      title={isEditing ? 'Edit Associate ID Badge' : 'Add Associate ID Badge'}
      description={`Public showcase registry · ${tenantName}`}
      size="lg"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          {isEditing ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              loading={isDeleting}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={handleDelete}
            >
              Delete Pass
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-associate-form"
              variant="primary"
              loading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              {isEditing ? 'Save Badge' : 'Create Badge'}
            </Button>
          </div>
        </div>
      }
    >
      <form id="edit-associate-form" onSubmit={handleSave} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Photo Upload */}
        <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-4">
          <div className="w-20 h-24 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] shrink-0 overflow-hidden">
            <img src={previewAvatar} alt="Preview" className="w-full h-full object-cover" />
          </div>

          <div className="flex-1 w-full space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Portrait Photo (Cloudinary)
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity">
                {isUploading ? (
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
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={isUploading || isSaving}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePhotoUpload(file);
                  }}
                />
              </label>
            </div>

            <Input
              placeholder="Or enter direct photo URL (https://res.cloudinary.com/…)"
              value={profilePic}
              onChange={(e) => setProfilePic(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Full Name *"
            required
            placeholder="e.g. Sameer Syed"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Roll Number / Serial"
            placeholder="e.g. 224G1A3301"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Designation / Role Title *"
            required
            placeholder="e.g. President / Technical Lead"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          />
          <Select
            label="Filter Group"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
          >
            <option value="EXECUTIVES">Executives (President / VP / Sec)</option>
            <option value="TECH">Tech & Dev</option>
            <option value="OPERATIONS">Operations & PR</option>
            <option value="STUDENTS">All Members</option>
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select label="Academic Year" value={year} onChange={(e) => setYear(e.target.value)}>
            {['1st Year', '2nd Year', '3rd Year', '4th Year', 'Alumni', 'Faculty'].map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </Select>
          <Input
            label="Section"
            value={section}
            onChange={(e) => setSection(e.target.value)}
          />
          <Input
            label="LinkedIn URL"
            placeholder="https://linkedin.com/in/…"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
          />
        </div>

        <Input
          label="Skills / Specialties"
          placeholder="e.g. Full-Stack, Machine Learning, UI Design"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
        />

        <Textarea
          label="Responsibilities"
          rows={3}
          placeholder="Describe leadership duties and core contributions…"
          value={responsibilities}
          onChange={(e) => setResponsibilities(e.target.value)}
        />
      </form>
    </Dialog>
  );
}
