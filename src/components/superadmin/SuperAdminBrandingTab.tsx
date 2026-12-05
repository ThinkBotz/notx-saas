import React from 'react';
import { Palette, Save, Check, Sliders } from 'lucide-react';
import { AppBranding } from '../../types';
import BrandLogo, { BRAND_ICONS, ACCENT_THEMES } from '../BrandLogo';
import ImageUploader from '../ImageUploader';
import { Card, Badge, Button, Input } from '../ui';

export interface SuperAdminBrandingTabProps {
  platformBrandingForm: AppBranding;
  setPlatformBrandingForm: React.Dispatch<React.SetStateAction<AppBranding>>;
  isSavingBranding: boolean;
  brandingSaveSuccess: boolean;
  onSaveBranding: () => void;
}

export default function SuperAdminBrandingTab({
  platformBrandingForm,
  setPlatformBrandingForm,
  isSavingBranding,
  brandingSaveSuccess,
  onSaveBranding,
}: SuperAdminBrandingTabProps) {
  return (
    <div className="space-y-5">
      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge variant="accent" icon={<Palette className="w-3 h-3" />}>
            Master Portal Brand
          </Badge>
          <h3 className="text-lg font-display font-bold text-[var(--text-primary)]">
            Global Platform Identity
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Fallback brand name, icon, and metadata shown when no organization tenant is selected.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          loading={isSavingBranding}
          leftIcon={
            brandingSaveSuccess ? (
              <Check className="w-4 h-4" />
            ) : (
              <Save className="w-4 h-4" />
            )
          }
          onClick={onSaveBranding}
          className="self-start sm:self-auto shrink-0"
        >
          {brandingSaveSuccess ? 'Saved Globally' : 'Save Platform Brand'}
        </Button>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card padding="lg" className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] pb-2 border-b border-[var(--border-subtle)]">
            <Sliders className="w-4 h-4 text-[var(--accent)]" />
            <span>Platform Configuration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Platform App Name"
              value={platformBrandingForm.appName}
              onChange={(e) =>
                setPlatformBrandingForm((prev) => ({ ...prev, appName: e.target.value }))
              }
              placeholder="e.g. NOTX"
            />
            <Input
              label="Tagline"
              value={platformBrandingForm.tagline || ''}
              onChange={(e) =>
                setPlatformBrandingForm((prev) => ({ ...prev, tagline: e.target.value }))
              }
              placeholder="e.g. Connect"
            />
            <Input
              label="Subtitle"
              value={platformBrandingForm.subtitle || ''}
              onChange={(e) =>
                setPlatformBrandingForm((prev) => ({ ...prev, subtitle: e.target.value }))
              }
              placeholder="e.g. Unified Academic OS"
            />
            <Input
              label="Institution"
              value={platformBrandingForm.institution || ''}
              onChange={(e) =>
                setPlatformBrandingForm((prev) => ({
                  ...prev,
                  institution: e.target.value,
                }))
              }
              placeholder="e.g. NotX Connect"
            />
          </div>

          {/* Accent Color */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Master Accent Theme
            </span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(ACCENT_THEMES).map(([key, theme]) => {
                const selected = (platformBrandingForm.accentColor || 'indigo') === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setPlatformBrandingForm((prev) => ({ ...prev, accentColor: key }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                      selected
                        ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-primary)] font-semibold'
                        : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: theme.hex }}
                    />
                    <span>{key}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Logo Style */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Master Logo Mode
              </span>
              <div className="inline-flex p-0.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() =>
                    setPlatformBrandingForm((prev) => ({ ...prev, logoType: 'preset' }))
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    platformBrandingForm.logoType === 'preset'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Icon Preset
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPlatformBrandingForm((prev) => ({ ...prev, logoType: 'custom' }))
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    platformBrandingForm.logoType === 'custom'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Custom Image
                </button>
              </div>
            </div>

            {platformBrandingForm.logoType === 'preset' ? (
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                {Object.keys(BRAND_ICONS).map((iconKey) => {
                  const IconComp = BRAND_ICONS[iconKey];
                  const selected = platformBrandingForm.logoIcon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      onClick={() =>
                        setPlatformBrandingForm((prev) => ({ ...prev, logoIcon: iconKey }))
                      }
                      className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent'
                          : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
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
                <ImageUploader
                  maxFiles={1}
                  buttonLabel="Upload Platform Logo"
                  initialImages={
                    platformBrandingForm.logoImageUrl
                      ? [platformBrandingForm.logoImageUrl]
                      : []
                  }
                  onUploadSuccess={(urls) =>
                    setPlatformBrandingForm((prev) => ({
                      ...prev,
                      logoImageUrl: urls[0] || '',
                    }))
                  }
                />
                <Input
                  label="Or paste custom logo URL"
                  value={platformBrandingForm.logoImageUrl || ''}
                  onChange={(e) =>
                    setPlatformBrandingForm((prev) => ({
                      ...prev,
                      logoImageUrl: e.target.value,
                    }))
                  }
                  placeholder="https://…"
                />
              </div>
            )}
          </div>
        </Card>

        {/* Live Preview */}
        <Card padding="lg" className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Live Portal Preview
            </span>
            <Badge variant="success">Global Root</Badge>
          </div>

          <Card padding="md" variant="subtle" className="flex items-center gap-3">
            <BrandLogo branding={platformBrandingForm} size="lg" />
            <div className="min-w-0">
              <div className="text-base font-display font-bold text-[var(--text-primary)] truncate">
                {platformBrandingForm.appName || 'NOTX'}{' '}
                {platformBrandingForm.tagline && (
                  <span className="text-[var(--accent)]">{platformBrandingForm.tagline}</span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {platformBrandingForm.subtitle || 'Unified Multi-Tenant OS'}
              </p>
              {platformBrandingForm.institution && (
                <p className="text-[11px] font-mono text-[var(--text-muted)] truncate mt-0.5">
                  {platformBrandingForm.institution}
                </p>
              )}
            </div>
          </Card>
        </Card>
      </div>
    </div>
  );
}
