import React, { useState, useMemo } from 'react';
import { Search, RefreshCw, Check, Sparkles } from 'lucide-react';
import { CRAFTWORK_SPECIAL_DATA_URL } from '../lib/craftworkAvatar';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';

interface AvatarGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAvatar: (url: string) => void;
  currentUrl: string;
  userSeed: string;
}

const AVATAR_STYLES = [
  { style: 'notionists', name: 'Notionist', category: 'Human' },
  { style: 'lorelei', name: 'Lorelei', category: 'Human' },
  { style: 'open-peeps', name: 'Open Peeps', category: 'Human' },
  { style: 'avataaars', name: 'Avataaars', category: 'Human' },
  { style: 'avataaars-neutral', name: 'Avataaars Neutral', category: 'Human' },
  { style: 'micah', name: 'Micah', category: 'Human' },
  { style: 'personas', name: 'Personas', category: 'Human' },
  { style: 'miniavs', name: 'Miniavs', category: 'Human' },
  { style: 'big-ears', name: 'Big Ears', category: 'Human' },
  { style: 'big-ears-neutral', name: 'Big Ears Neutral', category: 'Human' },
  { style: 'dylan', name: 'Dylan', category: 'Human' },
  { style: 'adventurer', name: 'Adventurer', category: 'Characters' },
  { style: 'adventurer-neutral', name: 'Adventurer Neutral', category: 'Characters' },
  { style: 'croodles', name: 'Croodles', category: 'Characters' },
  { style: 'croodles-neutral', name: 'Croodles Neutral', category: 'Characters' },
  { style: 'toonies', name: 'Toonies', category: 'Characters' },
  { style: 'big-smile', name: 'Big Smile', category: 'Characters' },
  { style: 'fun-emoji', name: 'Fun Emoji', category: 'Characters' },
  { style: 'bottts', name: 'Bottts Robot', category: 'Robots' },
  { style: 'bottts-neutral', name: 'Bottts Neutral', category: 'Robots' },
  { style: 'pixel-art', name: 'Pixel Art', category: 'Pixel' },
  { style: 'pixel-art-neutral', name: 'Pixel Neutral', category: 'Pixel' },
  { style: 'thumbs', name: 'Thumbs', category: 'Abstract' },
  { style: 'identicon', name: 'Identicon', category: 'Abstract' },
  { style: 'initials', name: 'Initials', category: 'Abstract' },
  { style: 'shapes', name: 'Shapes', category: 'Abstract' },
  { style: 'rings', name: 'Rings', category: 'Abstract' },
  { style: 'glass', name: 'Glass', category: 'Abstract' },
  { style: 'spirit', name: 'Spirit', category: 'Abstract' },
];

const SEED_PREFIXES = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet'];

export const AvatarGalleryModal: React.FC<AvatarGalleryModalProps> = ({
  isOpen,
  onClose,
  onSelectAvatar,
  currentUrl,
  userSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [seedOffset, setSeedOffset] = useState<number>(1);
  const [customInput, setCustomInput] = useState('');

  const allAvatars = useMemo(() => {
    const list: Array<{ id: string; name: string; style: string; category: string; url: string }> = [];

    list.push({
      id: 'craftwork-special',
      name: 'Craftwork Special',
      style: 'craftwork',
      category: 'Human',
      url: CRAFTWORK_SPECIAL_DATA_URL,
    });

    AVATAR_STYLES.forEach((item) => {
      for (let i = 1; i <= 4; i++) {
        const seedVal = `${userSeed}-${SEED_PREFIXES[(i + seedOffset) % SEED_PREFIXES.length]}-${i}`;
        const avatarUrl = `https://api.dicebear.com/9.x/${item.style}/svg?seed=${seedVal}`;
        list.push({
          id: `${item.style}-${i}-${seedOffset}`,
          name: `${item.name} #${i}`,
          style: item.name,
          category: item.category,
          url: avatarUrl,
        });
      }
    });

    return list;
  }, [userSeed, seedOffset]);

  if (!isOpen) return null;

  const categories = ['All', 'Human', 'Characters', 'Robots', 'Pixel', 'Abstract'];
  const filteredAvatars = allAvatars.filter((av) => {
    const matchesCategory = selectedCategory === 'All' || av.category === selectedCategory;
    const matchesSearch =
      av.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      av.style.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <Sparkles className="w-4 h-4 text-[var(--tenant-accent)]" />
          <span>Avatar Gallery</span>
          <Badge variant="accent">{filteredAvatars.length} models</Badge>
        </span>
      }
      description="Choose an illustrated avatar or paste a custom image URL"
      footer={
        <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Paste custom image URL (https://...)"
              containerClassName="flex-1 min-w-0"
            />
            {customInput.trim() && (
              <Button
                size="sm"
                onClick={() => {
                  onSelectAvatar(customInput.trim());
                  onClose();
                }}
              >
                Apply
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => setSeedOffset((prev) => prev + 1)}
            >
              Shuffle
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={[
                    'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)]'
                      : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search avatar style…"
            leftIcon={<Search className="w-3.5 h-3.5" />}
            containerClassName="sm:w-56"
          />
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5 max-h-[48vh] overflow-y-auto pr-1">
          {filteredAvatars.map((av) => {
            const isSelected = currentUrl === av.url;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  onSelectAvatar(av.url);
                  onClose();
                }}
                className={[
                  'group relative flex flex-col items-center p-2 rounded-2xl border transition-all cursor-pointer',
                  isSelected
                    ? 'bg-[var(--tenant-accent-soft)] border-[var(--tenant-accent)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-default)] hover:bg-[var(--bg-surface-subtle)]',
                ].join(' ')}
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-[var(--bg-surface-subtle)] relative">
                  <img
                    src={av.url}
                    alt={av.name}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--tenant-accent)] text-[var(--tenant-accent-fg)] flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)] mt-1.5 truncate w-full text-center">
                  {av.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
};

export default AvatarGalleryModal;
