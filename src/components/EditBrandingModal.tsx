import React, { useState } from 'react';
import { Upload, Check, RotateCcw, Image as ImageIcon, Palette } from 'lucide-react';
import { AppBranding, DEFAULT_BRANDING } from '../types';
import BrandLogo, { BRAND_ICONS, ACCENT_THEMES } from './BrandLogo';
import { updateAppBranding } from '../firebase';
import { uploadToCloudinary } from '../cloudinary';
import { Dialog, Button, Input, Card, Badge } from './ui';

interface EditBrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBranding?: AppBranding;
  onSaved?: (updated: AppBranding) => void;
  tenantId?: string;
}

export default function EditBrandingModal({
  isOpen,
  onClose,
  currentBranding = DEFAULT_BRANDING,
  onSaved,
  tenantId,
}: EditBrandingModalProps) {
  const [appName, setAppName] = useState(currentBranding.appName || 'NOTX');
  const [tagline, setTagline] = useState(currentBranding.tagline || 'Connect');
  const [subtitle, setSubtitle] = useState(currentBranding.subtitle || 'AI & ML');
  const [logoType, setLogoType] = useState<'preset' | 'custom'>(
    currentBranding.logoType || 'preset'
  );
  const [logoIcon, setLogoIcon] = useState(currentBranding.logoIcon || 'Cpu');
  const [logoImageUrl, setLogoImageUrl] = useState(currentBranding.logoImageUrl || '');
  const [accentColor, setAccentColor] = useState(currentBranding.accentColor || 'indigo');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const compressToIconDataUrl = (file: File, maxSize = 128): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > height && width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(e.target?.result as string);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.85));
        };
        img.onerror = () => reject(new Error('Failed to load image for compression'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size should be less than 5MB.');
      return;
    }

    setIsUploadingLogo(true);
    setErrorMsg('');
    try {
      const cloudinaryUrl = await uploadToCloudinary(file);
      setLogoImageUrl(cloudinaryUrl);
      setLogoType('custom');
    } catch (cloudErr: any) {
      console.warn('Cloudinary upload note:', cloudErr?.message);
      try {
        const compressedDataUrl = await compressToIconDataUrl(file);
        setLogoImageUrl(compressedDataUrl);
        setLogoType('custom');
      } catch {
        setErrorMsg(cloudErr?.message || 'Failed to process logo image.');
      }
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) {
      setErrorMsg('Brand name cannot be empty.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const updated: AppBranding = {
        appName: appName.trim(),
        tagline: tagline.trim(),
        subtitle: subtitle.trim(),
        logoType,
        logoIcon,
        logoImageUrl: logoType === 'custom' ? logoImageUrl : '',
        accentColor,
        updatedAt: new Date().toISOString(),
      };
      await updateAppBranding(updated, tenantId);
      onSaved?.(updated);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save brand settings.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetToDefault = () => {
    setAppName(DEFAULT_BRANDING.appName);
    setTagline(DEFAULT_BRANDING.tagline || '');
    setSubtitle(DEFAULT_BRANDING.subtitle || '');
    setLogoType(DEFAULT_BRANDING.logoType);
    setLogoIcon(DEFAULT_BRANDING.logoIcon || 'Cpu');
    setLogoImageUrl('');
    setAccentColor(DEFAULT_BRANDING.accentColor || 'indigo');
  };

  const liveDraft: AppBranding = {
    appName: appName.trim() || 'NOTX',
    tagline: tagline.trim(),
    subtitle: subtitle.trim(),
    logoType,
    logoIcon,
    logoImageUrl,
    accentColor,
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Customize Workspace Branding"
      description="Configure portal name, tagline, icon/logo, and brand accent color."
      size="lg"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleResetToDefault}
          >
            Reset Defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="branding-editor-form"
              variant="primary"
              loading={isSubmitting}
              leftIcon={<Check className="w-4 h-4" />}
            >
              Save Branding
            </Button>
          </div>
        </div>
      }
    >
      <form id="branding-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)]">
            {errorMsg}
          </div>
        )}

        {/* Live Header Preview */}
        <Card padding="sm" variant="subtle" className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo branding={liveDraft} size="md" />
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {liveDraft.appName}
              </div>
              {liveDraft.subtitle && (
                <div className="text-[11px] font-mono text-[var(--text-muted)]">
                  {liveDraft.subtitle}
                </div>
              )}
            </div>
          </div>
          <Badge variant="neutral">Live Preview</Badge>
        </Card>

        {/* Text Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Brand Name *"
            required
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            placeholder="e.g. AURA ML"
          />
          <Input
            label="Tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="e.g. Connect"
          />
          <Input
            label="Subtitle / Dept"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. AI & ML"
          />
        </div>

        {/* Accent Color Swatches */}
        <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2.5">
          <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Brand Accent Color</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ACCENT_THEMES).map(([key, theme]) => {
              const selected = accentColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccentColor(key)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium capitalize transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-primary)] font-semibold'
                      : 'bg-[var(--surface)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: theme.hex }}
                  />
                  <span>{key}</span>
                  {selected && <Check className="w-3 h-3 text-[var(--accent)]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo Mode Switch */}
        <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Workspace Logo
            </span>
            <div className="inline-flex p-0.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setLogoType('preset')}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  logoType === 'preset'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Icon Preset
              </button>
              <button
                type="button"
                onClick={() => setLogoType('custom')}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  logoType === 'custom'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Custom Logo
              </button>
            </div>
          </div>

          {logoType === 'preset' ? (
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
              {Object.keys(BRAND_ICONS).map((iconKey) => {
                const IconComp = BRAND_ICONS[iconKey];
                const selected = logoIcon === iconKey;
                return (
                  <button
                    key={iconKey}
                    type="button"
                    onClick={() => setLogoIcon(iconKey)}
                    className={`p-2.5 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent'
                        : 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    title={iconKey}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer hover:opacity-90">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingLogo ? 'Uploading…' : 'Upload Logo Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploadingLogo}
                    onChange={handleFileUpload}
                  />
                </label>
                {logoImageUrl && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--success)]">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Logo ready
                  </span>
                )}
              </div>

              <Input
                label="Or paste custom logo URL"
                value={logoImageUrl}
                onChange={(e) => setLogoImageUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
          )}
        </div>
      </form>
    </Dialog>
  );
}
