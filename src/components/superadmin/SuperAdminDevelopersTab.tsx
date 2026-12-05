import React from 'react';
import { Code2, Settings, ArrowUp, ArrowDown, Trash2, Mail, Linkedin, Github } from 'lucide-react';
import {
  PlatformDevConfig,
  DEFAULT_PLATFORM_BUILDERS,
  DEFAULT_PLATFORM_DEV_CONFIG,
} from '../../types';
import { Card, Badge, Button, EmptyState } from '../ui';

export interface SuperAdminDevelopersTabProps {
  platformDevConfig: PlatformDevConfig;
  onOpenManageModal: () => void;
  onQuickReorder: (index: number, direction: 'up' | 'down') => void;
  onQuickDelete: (id: string, name: string) => void;
}

export default function SuperAdminDevelopersTab({
  platformDevConfig,
  onOpenManageModal,
  onQuickReorder,
  onQuickDelete,
}: SuperAdminDevelopersTabProps) {
  const members =
    platformDevConfig.members && platformDevConfig.members.length > 0
      ? platformDevConfig.members
      : DEFAULT_PLATFORM_BUILDERS;

  return (
    <div className="space-y-5">
      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="accent" icon={<Code2 className="w-3 h-3" />}>
              {platformDevConfig.badgeText || DEFAULT_PLATFORM_DEV_CONFIG.badgeText}
            </Badge>
            <Badge variant="neutral">{members.length} Builders</Badge>
          </div>
          <h3 className="text-lg font-display font-bold text-[var(--text-primary)]">
            {platformDevConfig.sectionTitle || DEFAULT_PLATFORM_DEV_CONFIG.sectionTitle}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {platformDevConfig.subtitle || DEFAULT_PLATFORM_DEV_CONFIG.subtitle}
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={<Settings className="w-4 h-4" />}
          onClick={onOpenManageModal}
          className="self-start sm:self-auto shrink-0"
        >
          Manage Roster
        </Button>
      </Card>

      {members.length === 0 ? (
        <EmptyState
          icon={<Code2 className="w-6 h-6" />}
          title="No developers configured"
          description="Open Manage Roster to add platform builders."
          action={
            <Button type="button" size="sm" variant="primary" onClick={onOpenManageModal}>
              Manage Roster
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {members.map((builder, idx) => {
            const avatar =
              builder.profilePic ||
              `https://api.dicebear.com/9.x/notionists/svg?seed=${
                builder.rollNumber || builder.name || idx
              }`;

            return (
              <Card key={builder.id || builder.rollNumber || idx} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={avatar}
                      alt={builder.name}
                      className="w-12 h-12 rounded-xl object-cover border border-[var(--border-subtle)] shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                          #{idx + 1}
                        </span>
                        <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {builder.name}
                        </h4>
                        <Badge variant="accent">{builder.badge || 'BUILDER'}</Badge>
                      </div>
                      <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                        {builder.role || builder.department || builder.rollNumber}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => onQuickReorder(idx, 'up')}
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={idx === members.length - 1}
                      onClick={() => onQuickReorder(idx, 'down')}
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onQuickDelete(builder.id, builder.name)}
                      title="Remove Developer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--danger)]" />
                    </Button>
                  </div>
                </div>

                {(builder.specialty || builder.bio) && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {builder.specialty || builder.bio}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] flex-wrap text-xs">
                  {builder.email && (
                    <Badge variant="neutral" icon={<Mail className="w-3 h-3" />}>
                      {builder.email}
                    </Badge>
                  )}
                  {builder.linkedin && (
                    <a
                      href={builder.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>LinkedIn</span>
                    </a>
                  )}
                  {builder.github && (
                    <a
                      href={builder.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:underline font-medium"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
