import React, { useState } from 'react';
import { Volume2, Plus, X, Search, Calendar, User, ChevronLeft, ChevronRight } from 'lucide-react';
import ImageUploader from './ImageUploader';
import HoldButton from './HoldButton';
import { UserProfile, Announcement } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bold, Italic, List, ListOrdered, Link, Heading1, Heading2, Quote, Code } from 'lucide-react';
import { createAnnouncement, deleteAnnouncement } from '../firebase';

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
  activeTenantId
}: AnnouncementsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Notice fields
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'Exam' | 'Workshop' | 'Result' | 'Notice' | 'News'>('Notice');
  const [images, setImages] = useState<string[]>([]);
  
  const [activeImage, setActiveImage] = useState<{urls: string[], index: number} | null>(null);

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
    .filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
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
        images: images.length > 0 ? images : undefined
      };
      await createAnnouncement(newNotice);
      setTitle('');
      setContent('');
      setImages([]);
      setShowAddForm(false);
      refreshAnnouncements();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--nb-bg)] text-[var(--nb-content)]">
      {/* Compact Header and filters (CultVibe Electric Lime) */}
      <div className="px-3.5 pt-3 pb-3 space-y-2 flex-shrink-0 bg-[#DAFB71] text-[#0B0B0D] rounded-b-[24px] shadow-[0_10px_24px_-6px_rgba(218,251,113,0.40)]">
        <div className="flex justify-between items-center gap-2">
          <div className="min-w-0">
            <h3 className="mx-display text-xl sm:text-2xl leading-none truncate text-[#0B0B0D]">Bulletin Board</h3>
            <p className="text-[11px] font-semibold mt-0.5 text-[#0B0B0D]/70 truncate">Department Circulars & Updates</p>
          </div>
          {(user.role === 'admin' || user.role === 'president' || (user.role === 'associate' && user.powers?.canManageAnnouncements)) && (
            <button 
              onClick={() => setShowAddForm(true)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#0B0B0D] text-[#DAFB71] font-sans text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add</span>
            </button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#52525B]" />
          <input 
            type="text" 
            placeholder="Search circulars, keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[38px] pl-9 pr-4 text-xs rounded-full bg-white text-[#0B0B0D] placeholder:text-[#71717A] shadow-sm focus:outline-none"
          />
        </div>

        {/* Categories Tab Bar */}
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`flex-shrink-0 min-h-[32px] text-[11px] font-sans font-bold px-3 py-1 rounded-full transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-[#0B0B0D] text-[#DAFB71] shadow-sm'
                    : 'bg-black/10 text-[#0B0B0D] hover:bg-black/15'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Announcements Bulletin Feed */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-36 sm:pb-32 space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div 
            className="p-8 sm:p-10 text-center mt-4 rounded-xl bg-[var(--nb-surface)] relative overflow-hidden"
            style={{ 
              border: '2px solid var(--nb-ink)', 
              boxShadow: 'var(--shadow-hard)' 
            }}
          >
            {/* Top decorative badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full nb-pill-cyan text-neutral-900 text-[10px] font-mono font-bold tracking-wider uppercase border-1.5 border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)]">
              <span>★ BULLETIN RADAR ★</span>
            </div>

            <div 
              className="w-16 h-16 rounded-lg mx-auto mb-4 flex items-center justify-center nb-card-yellow"
              style={{ border: '2px solid var(--nb-ink)', boxShadow: '3px 3px 0 var(--nb-ink)' }}
            >
              <Volume2 className="w-8 h-8 text-neutral-900 stroke-[2.5]" />
            </div>

            <h4 className="nb-headline text-lg sm:text-xl text-[var(--nb-content)] mb-1.5">
              {searchQuery ? 'NO MATCHING CIRCULARS' : 'ALL CAUGHT UP! NO ACTIVE NOTICES'}
            </h4>
            
            <p className="text-xs text-[var(--nb-secondary)] font-sans max-w-md mx-auto leading-relaxed mb-5">
              {searchQuery 
                ? `No circulars match "${searchQuery}". Check your keywords or clear your search query.`
                : activeCategory !== 'All'
                ? `No circulars posted under "${activeCategory}" yet. Official department circulars, timetable notices, and results will appear right here.`
                : 'All clear on the bulletin board. Check back soon for departmental circulars, semester exam updates, and guest lecture notices.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {(activeCategory !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                  className="nb-btn-ghost text-xs py-2 px-4 rounded-md cursor-pointer font-mono font-bold uppercase"
                  style={{ border: '1.5px solid var(--nb-ink)' }}
                >
                  Reset Filters
                </button>
              )}

              {(user.role === 'admin' || user.role === 'president' || (user.role === 'associate' && user.powers?.canManageAnnouncements)) && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="nb-btn text-xs py-2 px-4 rounded-md cursor-pointer font-mono font-bold uppercase"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Post First Notice</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAnnouncements.map((item) => (
              <div 
                key={item.announcementId}
                className="p-4 sm:p-5 flex flex-col gap-3 rounded-lg bg-[var(--nb-surface)] transition-all"
                style={{ 
                  border: '2px solid var(--nb-ink)',
                  boxShadow: 'var(--shadow-hard-sm)'
                }}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-[var(--nb-ink)] shadow-[var(--shadow-hard-sm)] uppercase ${
                    item.category === 'Exam' 
                      ? 'nb-pill-coral' 
                      : item.category === 'Workshop' 
                      ? 'nb-pill-blue'
                      : item.category === 'Result'
                      ? 'nb-pill-green'
                      : item.category === 'News'
                      ? 'nb-pill-pink'
                      : 'nb-pill-cyan'
                  }`}>
                    {item.category}
                  </span>
                  
                  <div className="flex items-center gap-1.5 text-xs text-[var(--nb-secondary)] font-mono font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[var(--nb-accent)]" />
                    <span>{item.date}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="nb-headline text-base tracking-normal text-[var(--nb-content)] leading-snug">
                    {item.title}
                  </h4>
                  
                  <div className="text-xs text-[var(--nb-secondary)] leading-relaxed prose prose-sm dark:prose-invert prose-p:my-1 prose-headings:my-2 prose-headings:text-[var(--nb-content)] prose-a:text-[var(--nb-accent)] prose-a:underline max-w-none font-sans">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {item.content}
                    </ReactMarkdown>
                  </div>

                  {item.images && item.images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2 pt-1">
                      {item.images.map((img, idx) => (
                        <div 
                          key={idx} 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImage({ urls: item.images!, index: idx });
                          }}
                          className="aspect-video rounded-md overflow-hidden cursor-pointer bg-[var(--nb-surface-accent)] hover:opacity-90 transition-opacity"
                          style={{ border: '1.5px solid var(--nb-ink)' }}
                        >
                          <img src={img} alt="Bulletin Attachment" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--nb-divider)] pt-3 mt-auto">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--nb-secondary)]">
                    <User className="w-3.5 h-3.5 text-[var(--nb-accent)] flex-shrink-0" />
                    <span className="truncate">By: <strong className="text-[var(--nb-content)] font-bold">{item.author}</strong></span>
                  </div>
                  {(user.role === 'admin' || user.role === 'president' || (user.role === 'associate' && user.powers?.canManageAnnouncements)) && (
                    <div>
                      <HoldButton
                        size="sm"
                        holdTime={1600}
                        radius={4}
                        backgroundColor="var(--nb-surface-accent)"
                        fillColor="var(--nb-accent)"
                        textColor="var(--nb-content)"
                        fillTextColor="#ffffff"
                        doneLabel="Deleted"
                        onHold={async () => {
                          try {
                            await deleteAnnouncement(item.announcementId);
                            refreshAnnouncements();
                          } catch (err) {
                            console.error("Failed to delete notice", err);
                          }
                        }}
                        className="text-[10px] font-mono font-bold uppercase tracking-wider !h-7 !px-2.5 cursor-pointer"
                        style={{ border: '1.5px solid var(--nb-ink)' }}
                      >
                        Hold to Delete
                      </HoldButton>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE BULLETIN MODAL */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-3 sm:p-4 select-none">
          <div 
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-lg bg-[var(--nb-surface)] text-[var(--nb-content)] overflow-hidden"
            style={{ 
              border: '2px solid var(--nb-ink)',
              boxShadow: 'var(--shadow-hard-lg)'
            }}
          >
            {/* Header */}
            <div 
              className="p-3.5 sm:p-4 flex justify-between items-center flex-shrink-0 bg-[var(--nb-surface-accent)]"
              style={{ borderBottom: '2px solid var(--nb-ink)' }}
            >
              <div>
                <h3 className="nb-headline text-base">Publish Notice Bulletin</h3>
                <p className="nb-label text-[10px] text-[var(--nb-secondary)]">Broadcasting to department feed</p>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddForm(false)}
                className="w-8 h-8 rounded-md bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] flex items-center justify-center border border-black/10 shadow-[var(--shadow-hard-sm)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer transition-all shrink-0"
                title="Close"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateNotice} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              <div>
                <label className="nb-label text-[10px] block mb-1">Notice Title *</label>
                <input 
                  type="text" 
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Mid Exams Schedule or Results Out"
                  className="nb-input text-xs"
                />
              </div>

              <div>
                <label className="nb-label text-[10px] block mb-1">Bulletin Category *</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="nb-input text-xs cursor-pointer"
                >
                  <option value="Notice">Notice</option>
                  <option value="Exam">Exam</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Result">Result</option>
                  <option value="News">News</option>
                </select>
              </div>

              <div>
                <label className="nb-label text-[10px] block mb-1">Notice Description / Content *</label>
                
                {/* Markdown Formatting Toolbar */}
                <div 
                  className="flex flex-wrap items-center gap-1 p-1.5 rounded-t-md bg-[var(--nb-surface-accent)]"
                  style={{ border: '1.5px solid var(--nb-ink)', borderBottom: 'none' }}
                >
                  <button type="button" onClick={() => insertFormatting('**', '**')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => insertFormatting('*', '*')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                  <div className="w-px h-4 bg-[var(--nb-divider)] mx-1" />
                  <button type="button" onClick={() => insertFormatting('# ', '')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Heading 1"><Heading1 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => insertFormatting('## ', '')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Heading 2"><Heading2 className="w-3.5 h-3.5" /></button>
                  <div className="w-px h-4 bg-[var(--nb-divider)] mx-1" />
                  <button type="button" onClick={() => insertFormatting('- ', '')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Bullet List"><List className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => insertFormatting('1. ', '')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Numbered List"><ListOrdered className="w-3.5 h-3.5" /></button>
                  <div className="w-px h-4 bg-[var(--nb-divider)] mx-1" />
                  <button type="button" onClick={() => insertFormatting('>', '')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => insertFormatting('`', '`')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Code"><Code className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => insertFormatting('[', '](url)')} className="p-1.5 hover:bg-[var(--nb-surface)] rounded text-[var(--nb-content)] cursor-pointer" title="Link"><Link className="w-3.5 h-3.5" /></button>
                </div>
                
                <textarea 
                  id="bulletin-content-textarea"
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Draft clear directions, instructions, dates, or contact person details..."
                  className="nb-input text-xs rounded-t-none"
                  style={{ borderTop: '1px solid var(--nb-divider)' }}
                />
              </div>

              <div>
                <label className="nb-label text-[10px] block mb-1">Optional Attachments</label>
                <ImageUploader 
                  maxFiles={4} 
                  onUploadSuccess={setImages} 
                  buttonLabel="Attach Images" 
                />
              </div>

              <button 
                type="submit"
                className="nb-btn w-full mt-2 cursor-pointer"
              >
                Broadcast Bulletin Notice
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {activeImage && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex flex-col">
          <div className="flex justify-between items-center p-4 border-b border-white/20 bg-black/80">
            <span className="nb-label text-white">
              {activeImage.index + 1} / {activeImage.urls.length}
            </span>
            <button 
              type="button"
              onClick={() => setActiveImage(null)}
              className="w-8 h-8 rounded-md bg-[var(--nb-surface)] text-[var(--nb-content)] hover:bg-[var(--nb-surface-accent)] flex items-center justify-center border border-black/10 shadow-[var(--shadow-hard-sm)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer transition-all shrink-0"
              title="Close"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
          
          <div className="flex-1 flex items-center justify-center relative p-4">
            {activeImage.urls.length > 1 && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage(prev => prev ? { ...prev, index: prev.index > 0 ? prev.index - 1 : prev.urls.length - 1 } : null);
                }}
                className="absolute left-4 p-3 bg-black/70 hover:bg-black text-white rounded border border-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img 
              src={activeImage.urls[activeImage.index]} 
              alt="Fullscreen attachment"
              className="max-w-full max-h-full object-contain rounded-md border border-white/20"
            />

            {activeImage.urls.length > 1 && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage(prev => prev ? { ...prev, index: prev.index < prev.urls.length - 1 ? prev.index + 1 : 0 } : null);
                }}
                className="absolute right-4 p-3 bg-black/70 hover:bg-black text-white rounded border border-white/20 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
