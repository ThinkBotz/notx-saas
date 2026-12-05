import React, { useState } from 'react';
import {
  Volume2,
  Plus,
  X,
  Search,
  Calendar,
  User,
  ChevronLeft,
  ChevronRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Link as LinkIcon,
  Heading1,
  Heading2,
  Quote,
  Code,
} from 'lucide-react';
import ImageUploader from './ImageUploader';
import HoldButton from './HoldButton';
import { UserProfile, Announcement, SUPER_ADMIN_EMAILS } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createAnnouncement, deleteAnnouncement } from '../firebase';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Input, Select } from './ui/Input';
import { Dialog } from './ui/Dialog';
import { EmptyState } from './ui/EmptyState';
import { getCategoryBadgeVariant } from '../utils/uiHelpers';

interface AnnouncementsViewProps {
  user: UserProfile;
  announcements: Announcement[];
  refreshAnnouncements: () => void;
  activeTenantId?: string;
}

export default function AnnouncementsView({
  user,
  announcements,
  refreshAnnouncements,
  activeTenantId,
}: AnnouncementsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'Exam' | 'Workshop' | 'Result' | 'Notice' | 'News'>('Notice');
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeImage, setActiveImage] = useState<{ urls: string[]; index: number } | null>(null);

  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
  const canManageNotices = Boolean(
    isSuper ||
      user.role === 'admin' ||
      user.role === 'president' ||
      (user.role === 'associate' && user.powers?.canManageAnnouncements)
  );

  const insertFormatting = (prefix: string, suffix: string = '') => {
    const textarea = document.getElementById('bulletin-content-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = content;
    const selectedText = text.substring(start, end);

    const newText = text.substring(0, start) + prefix + selectedText + suffix + text.substring(end);
    setContent(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  };

  const categories = ['All', 'Notice', 'Exam', 'Workshop', 'Result', 'News'];

  const filteredAnnouncements = [...announcements]
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      const tsA = parseInt(a.announcementId.split('_')[1] || '0', 10);
      const tsB = parseInt(b.announcementId.split('_')[1] || '0', 10);
      if (tsA && tsB) return tsB - tsA;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;

    setIsSubmitting(true);
    try {
      const announceId = `announce_${Date.now()}`;
      const newNotice: Announcement = {
        announcementId: announceId,
        tenantId: activeTenantId || user.tenantId,
        title,
        content,
        category,
        date: new Date().toISOString().split('T')[0],
        author: user.role === 'admin' ? 'HOD Office' : user.position || user.name,
        images: images.length > 0 ? images : undefined,
      };
      await createAnnouncement(newNotice);
      setTitle('');
      setContent('');
      setImages([]);
      setShowAddForm(false);
      refreshAnnouncements();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Header & Filters */}
      <div className="px-4 sm:px-6 pt-5 pb-3.5 space-y-3 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex justify-between items-center gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">Bulletin Board</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Department circulars, exam notices, and official updates
            </p>
          </div>
          {canManageNotices && (
            <Button size="sm" onClick={() => setShowAddForm(true)} leftIcon={<Plus className="w-4 h-4" />}>
              Add Notice
            </Button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
          <div className="flex-1 min-w-0">
            <Input
              type="text"
              placeholder="Search circulars, titles, keywords…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
              rightElement={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
            {categories.map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={[
                    'shrink-0 text-xs font-semibold px-3.5 py-2 rounded-full transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)]'
                      : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bulletin Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5 pb-8 space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <EmptyState
            icon={<Volume2 className="w-5 h-5" />}
            title={searchQuery ? 'No matching circulars' : 'All caught up'}
            description={
              searchQuery
                ? `No circulars match "${searchQuery}". Try another keyword.`
                : activeCategory !== 'All'
                ? `No circulars posted under "${activeCategory}" yet.`
                : 'Departmental circulars, exam timetables, and guest lecture updates will appear here.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {(activeCategory !== 'All' || searchQuery) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setActiveCategory('All');
                      setSearchQuery('');
                    }}
                  >
                    Reset Filters
                  </Button>
                )}
                {canManageNotices && (
                  <Button size="sm" onClick={() => setShowAddForm(true)} leftIcon={<Plus className="w-4 h-4" />}>
                    Post First Notice
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAnnouncements.map((item) => (
              <Card key={item.announcementId} padding="md" className="flex flex-col gap-3">
                <div className="flex justify-between items-center gap-2">
                  <Badge variant={getCategoryBadgeVariant(item.category)}>{item.category}</Badge>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] font-mono">
                    <Calendar className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
                    <span>{item.date}</span>
                  </div>
                </div>

                <div className="space-y-2 flex-1 min-w-0">
                  <h4 className="text-base font-bold text-[var(--text-primary)] leading-snug">
                    {item.title}
                  </h4>

                  <div className="overflow-x-auto text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed prose prose-sm dark:prose-invert prose-p:my-1.5 prose-headings:my-2 prose-headings:text-[var(--text-primary)] prose-a:text-[var(--tenant-accent)] prose-a:underline max-w-[68ch]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.content}</ReactMarkdown>
                  </div>

                  {item.images && item.images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                      {item.images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImage({ urls: item.images!, index: idx })}
                          className="aspect-video rounded-xl overflow-hidden cursor-pointer bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] hover:opacity-90 transition-opacity"
                        >
                          <img src={img} alt="Bulletin attachment" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 mt-auto">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] min-w-0">
                    <User className="w-3.5 h-3.5 text-[var(--tenant-accent)] shrink-0" />
                    <span className="truncate">
                      By <strong className="text-[var(--text-primary)]">{item.author}</strong>
                    </span>
                  </div>
                  {canManageNotices && (
                    <HoldButton
                      size="sm"
                      holdTime={1600}
                      radius={10}
                      backgroundColor="var(--status-danger-bg)"
                      fillColor="var(--status-danger)"
                      textColor="var(--status-danger)"
                      fillTextColor="#ffffff"
                      doneLabel="Deleted"
                      onHold={async () => {
                        try {
                          await deleteAnnouncement(item.announcementId);
                          refreshAnnouncements();
                        } catch (err) {
                          console.error('Failed to delete notice', err);
                        }
                      }}
                      className="text-xs font-semibold !h-8 !px-3"
                    >
                      Hold to Delete
                    </HoldButton>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Bulletin Dialog */}
      <Dialog
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        title="Publish Notice Bulletin"
        description="Broadcast a circular to your department feed"
        size="lg"
      >
        <form onSubmit={handleCreateNotice} className="space-y-4">
          <Input
            label="Notice Title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Mid Exams Schedule or Results Out"
          />

          <Select
            label="Bulletin Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
          >
            <option value="Notice">Notice</option>
            <option value="Exam">Exam</option>
            <option value="Workshop">Workshop</option>
            <option value="Result">Result</option>
            <option value="News">News</option>
          </Select>

          <div className="space-y-1.5">
            <label
              htmlFor="bulletin-content-textarea"
              className="block text-xs font-semibold text-[var(--text-primary)]"
            >
              Description / Content (Markdown supported) *
            </label>

            <div className="rounded-xl border border-[var(--border-default)] overflow-hidden bg-[var(--bg-surface)] focus-within:border-[var(--tenant-accent)] focus-within:ring-3 focus-within:ring-[var(--tenant-accent-soft)]">
              <div className="flex flex-wrap items-center gap-1 p-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]">
                <button type="button" onClick={() => insertFormatting('**', '**')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => insertFormatting('*', '*')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-[var(--border-default)] mx-1" />
                <button type="button" onClick={() => insertFormatting('# ', '')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Heading 1"><Heading1 className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => insertFormatting('## ', '')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Heading 2"><Heading2 className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-[var(--border-default)] mx-1" />
                <button type="button" onClick={() => insertFormatting('- ', '')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Bullet List"><List className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => insertFormatting('1. ', '')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Numbered List"><ListOrdered className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-[var(--border-default)] mx-1" />
                <button type="button" onClick={() => insertFormatting('> ', '')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => insertFormatting('`', '`')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Code"><Code className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => insertFormatting('[', '](url)')} className="p-1.5 hover:bg-[var(--bg-surface)] rounded-lg text-[var(--text-primary)] cursor-pointer" title="Link"><LinkIcon className="w-3.5 h-3.5" /></button>
              </div>

              <textarea
                id="bulletin-content-textarea"
                required
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Draft clear instructions, dates, or contact details…"
                className="w-full px-3.5 py-2.5 bg-transparent text-base md:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none resize-y"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--text-primary)]">
              Optional Attachments
            </span>
            <ImageUploader maxFiles={4} onUploadSuccess={setImages} buttonLabel="Attach Images" />
          </div>

          <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
            Broadcast Bulletin Notice
          </Button>
        </form>
      </Dialog>

      {/* Attachment Lightbox */}
      {activeImage && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-xs z-[var(--z-toast)] flex flex-col"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex justify-between items-center p-4 border-b border-white/15">
            <span className="text-xs font-mono text-white">
              {activeImage.index + 1} / {activeImage.urls.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveImage(null)}
              aria-label="Close lightbox"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center relative p-4 overflow-hidden">
            {activeImage.urls.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage((prev) =>
                    prev ? { ...prev, index: prev.index > 0 ? prev.index - 1 : prev.urls.length - 1 } : null
                  );
                }}
                aria-label="Previous image"
                className="absolute left-4 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={activeImage.urls[activeImage.index]}
              alt="Fullscreen attachment"
              className="max-w-full max-h-full object-contain rounded-xl"
            />

            {activeImage.urls.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage((prev) =>
                    prev ? { ...prev, index: prev.index < prev.urls.length - 1 ? prev.index + 1 : 0 } : null
                  );
                }}
                aria-label="Next image"
                className="absolute right-4 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
