import React, { useState } from 'react';
import { UserProfile, Album, SUPER_ADMIN_EMAILS } from '../types';
import { addAlbum, deleteAlbum, updateAlbum } from '../firebase';
import {
  Image as ImageIcon,
  X,
  Plus,
  Calendar,
  User,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit3,
  Check,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import ImageUploader from './ImageUploader';
import HoldButton from './HoldButton';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Input, Textarea, Select } from './ui/Input';
import { Dialog } from './ui/Dialog';
import { EmptyState } from './ui/EmptyState';
import { getCategoryBadgeVariant } from '../utils/uiHelpers';

interface GalleryViewProps {
  user: UserProfile;
  albums: Album[];
  refreshData: () => void;
  activeTenantId?: string;
}

export default function GalleryView({ user, albums, refreshData, activeTenantId }: GalleryViewProps) {
  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
  const isAdminOrCoordinator = Boolean(
    isSuper ||
      user.role === 'admin' ||
      user.role === 'coordinator' ||
      user.role === 'president' ||
      user.powers?.canManageGallery
  );

  const canModifyAlbum = (album?: Album | null) => {
    if (!album) return false;
    return Boolean(
      isAdminOrCoordinator ||
        (album.uploadedBy && album.uploadedBy.toLowerCase() === user.name.toLowerCase())
    );
  };

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Album['category']>('Cultural Events');
  const [images, setImages] = useState<string[]>([]);
  const [createUrlInput, setCreateUrlInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<Album['category']>('Cultural Events');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editThumbnailUrl, setEditThumbnailUrl] = useState('');
  const [editUrlInput, setEditUrlInput] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  const [albumToDelete, setAlbumToDelete] = useState<Album | null>(null);
  const [photoToDeleteIdx, setPhotoToDeleteIdx] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openEditModal = (album: Album, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingAlbum(album);
    setEditTitle(album.title);
    setEditDescription(album.description);
    setEditCategory(album.category);
    setEditImages([...album.images]);
    setEditThumbnailUrl(album.thumbnailUrl || album.images[0] || '');
    setEditUrlInput('');
    setEditError('');
  };

  const handleAddCreateUrl = () => {
    const trimmed = createUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setError('Please provide a valid image URL starting with http:// or https://');
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setCreateUrlInput('');
    setError('');
  };

  const handleAddEditUrl = () => {
    const trimmed = editUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setEditError('Please provide a valid image URL starting with http:// or https://');
      return;
    }
    setEditImages((prev) => [...prev, trimmed]);
    setEditUrlInput('');
    setEditError('');
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || images.length === 0) {
      setError('Please provide title, description, and at least one image.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const albumId = `album_${Date.now()}`;
      const newAlbum: Album = {
        albumId,
        tenantId: activeTenantId || user.tenantId,
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl: images[0],
        images,
        category,
        uploadedBy: user.name,
        createdAt: new Date().toISOString(),
      };

      await addAlbum(newAlbum);
      refreshData();
      setShowAddModal(false);
      setTitle('');
      setDescription('');
      setCategory('Cultural Events');
      setImages([]);
      setCreateUrlInput('');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to create album');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlbum) return;
    if (!editTitle.trim() || !editDescription.trim() || editImages.length === 0) {
      setEditError('Please provide an album title, description, and at least one photo.');
      return;
    }

    setIsUpdating(true);
    setEditError('');

    const finalThumbnail = editImages.includes(editThumbnailUrl) ? editThumbnailUrl : editImages[0] || '';

    try {
      const updates: Partial<Album> = {
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: editCategory,
        images: editImages,
        thumbnailUrl: finalThumbnail,
      };

      await updateAlbum(editingAlbum.albumId, updates);

      const updatedAlbumState: Album = {
        ...editingAlbum,
        ...updates,
      };

      if (selectedAlbum && selectedAlbum.albumId === editingAlbum.albumId) {
        setSelectedAlbum(updatedAlbumState);
      }

      refreshData();
      setEditingAlbum(null);
    } catch (err: any) {
      console.error(err);
      setEditError(err.message || 'Failed to update album');
    } finally {
      setIsUpdating(false);
    }
  };

  const confirmDeletePhoto = async () => {
    if (photoToDeleteIdx === null || !selectedAlbum) return;
    setIsDeleting(true);

    const idxToRemove = photoToDeleteIdx;
    const newImages = selectedAlbum.images.filter((_, idx) => idx !== idxToRemove);
    const newThumbnailUrl =
      newImages.length > 0
        ? selectedAlbum.thumbnailUrl === selectedAlbum.images[idxToRemove]
          ? newImages[0]
          : selectedAlbum.thumbnailUrl
        : '';

    try {
      await updateAlbum(selectedAlbum.albumId, {
        images: newImages,
        thumbnailUrl: newThumbnailUrl,
      });

      const updatedAlbum: Album = {
        ...selectedAlbum,
        images: newImages,
        thumbnailUrl: newThumbnailUrl,
      };

      setSelectedAlbum(updatedAlbum);
      refreshData();

      if (activeImageIdx !== null) {
        if (newImages.length === 0) {
          setActiveImageIdx(null);
        } else if (activeImageIdx >= newImages.length) {
          setActiveImageIdx(newImages.length - 1);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
      setPhotoToDeleteIdx(null);
    }
  };

  const confirmDeleteAlbum = async () => {
    if (!albumToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAlbum(albumToDelete.albumId);
      refreshData();
      if (selectedAlbum?.albumId === albumToDelete.albumId) {
        setSelectedAlbum(null);
      }
      setAlbumToDelete(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  function renderEditModal() {
    return (
      <Dialog
        isOpen={Boolean(editingAlbum)}
        onClose={() => setEditingAlbum(null)}
        title="Edit Album"
        description="Modify album details, cover photo, or attachments"
        size="md"
        footer={
          <div className="w-full flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditingAlbum(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-album-form"
              size="sm"
              loading={isUpdating}
              disabled={editImages.length === 0}
              leftIcon={<Check className="w-4 h-4" />}
            >
              Save Changes
            </Button>
          </div>
        }
      >
        {editingAlbum && (
          <form id="edit-album-form" onSubmit={handleUpdateAlbum} className="space-y-4">
            {editError && (
              <div role="alert" className="p-3 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center gap-2 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <Input
              label="Album Name / Title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />

            <Textarea
              label="Description"
              required
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />

            <Select
              label="Category"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value as any)}
            >
              <option value="Workshops">Workshops</option>
              <option value="Hackathons">Hackathons</option>
              <option value="Seminars">Seminars</option>
              <option value="Cultural Events">Cultural Events</option>
              <option value="Club Meetings">Club Meetings</option>
              <option value="Other">Other</option>
            </Select>

            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Photos in Album ({editImages.length})
                </span>
                <span className="text-[var(--text-tertiary)]">Tap a photo to set cover</span>
              </div>

              {editImages.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto p-2 rounded-2xl bg-[var(--bg-surface-subtle)]">
                  {editImages.map((imgUrl, idx) => {
                    const isCover = editThumbnailUrl === imgUrl || (!editThumbnailUrl && idx === 0);
                    return (
                      <div
                        key={idx}
                        onClick={() => setEditThumbnailUrl(imgUrl)}
                        className={[
                          'relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all',
                          isCover ? 'border-[var(--tenant-accent)]' : 'border-transparent',
                        ].join(' ')}
                        title="Click to set as album cover"
                      >
                        <img src={imgUrl} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                        {isCover && (
                          <span className="absolute top-1 left-1 bg-[var(--tenant-accent)] text-[var(--tenant-accent-fg)] text-[10px] font-semibold px-1.5 py-0.5 rounded-md">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditImages((prev) => {
                              const remaining = prev.filter((_, i) => i !== idx);
                              if (editThumbnailUrl === imgUrl) {
                                setEditThumbnailUrl(remaining[0] || '');
                              }
                              return remaining;
                            });
                          }}
                          aria-label="Remove photo"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--status-danger)] font-medium">
                  Album must have at least one photo.
                </p>
              )}

              <ImageUploader
                maxFiles={25}
                onUploadSuccess={(urls) => {
                  setEditImages((prev) => {
                    const combined = [...prev];
                    for (const u of urls) {
                      if (!combined.includes(u)) combined.push(u);
                    }
                    return combined;
                  });
                }}
                buttonLabel="Upload Additional Photos"
                uploadPreset={import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET}
              />

              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="url"
                  placeholder="https://example.com/extra-photo.jpg"
                  value={editUrlInput}
                  onChange={(e) => setEditUrlInput(e.target.value)}
                  containerClassName="flex-1"
                />
                <Button type="button" variant="secondary" onClick={handleAddEditUrl}>
                  Add URL
                </Button>
              </div>
            </div>
          </form>
        )}
      </Dialog>
    );
  }

  function renderConfirmModals() {
    return (
      <>
        <Dialog
          isOpen={Boolean(albumToDelete)}
          onClose={() => !isDeleting && setAlbumToDelete(null)}
          title="Delete Album?"
          description="This action archives the album and removes it from the gallery."
          size="sm"
          footer={
            albumToDelete && (
              <div className="w-full flex gap-2.5">
                <Button
                  variant="secondary"
                  className="flex-1"
                  disabled={isDeleting}
                  onClick={() => setAlbumToDelete(null)}
                >
                  Cancel
                </Button>
                <HoldButton
                  size="sm"
                  holdTime={2000}
                  backgroundColor="var(--status-danger-bg)"
                  fillColor="var(--status-danger)"
                  textColor="var(--status-danger)"
                  fillTextColor="#ffffff"
                  radius={12}
                  doneLabel="Album Deleted"
                  disabled={isDeleting}
                  onHold={confirmDeleteAlbum}
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  className="flex-1 text-xs font-semibold"
                >
                  Hold to Delete
                </HoldButton>
              </div>
            )
          }
        >
          {albumToDelete && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Are you sure you want to delete <strong className="text-[var(--text-primary)]">&ldquo;{albumToDelete.title}&rdquo;</strong> and all {albumToDelete.images.length} photos?
            </p>
          )}
        </Dialog>

        <Dialog
          isOpen={photoToDeleteIdx !== null && Boolean(selectedAlbum)}
          onClose={() => !isDeleting && setPhotoToDeleteIdx(null)}
          title="Delete Photo?"
          size="sm"
          footer={
            <div className="w-full flex gap-2.5">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={isDeleting}
                onClick={() => setPhotoToDeleteIdx(null)}
              >
                Cancel
              </Button>
              <HoldButton
                size="sm"
                holdTime={1600}
                backgroundColor="var(--status-danger-bg)"
                fillColor="var(--status-danger)"
                textColor="var(--status-danger)"
                fillTextColor="#ffffff"
                radius={12}
                doneLabel="Photo Deleted"
                disabled={isDeleting}
                onHold={confirmDeletePhoto}
                icon={<Trash2 className="w-3.5 h-3.5" />}
                className="flex-1 text-xs font-semibold"
              >
                Hold to Delete
              </HoldButton>
            </div>
          }
        >
          {photoToDeleteIdx !== null && selectedAlbum && (
            <div className="text-center space-y-3">
              <div className="w-24 h-24 rounded-2xl overflow-hidden mx-auto border border-[var(--border-default)]">
                <img
                  src={selectedAlbum.images[photoToDeleteIdx]}
                  alt="Delete preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Remove Photo #{photoToDeleteIdx + 1} from <strong className="text-[var(--text-primary)]">&ldquo;{selectedAlbum.title}&rdquo;</strong>?
              </p>
            </div>
          )}
        </Dialog>
      </>
    );
  }

  // INSIDE ALBUM VIEW
  if (selectedAlbum) {
    return (
      <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-8">
        <div className="sticky top-0 saas-glass border-x-0 border-t-0 z-20 px-4 sm:px-6 py-4">
          <div className="flex flex-wrap justify-between items-start sm:items-center gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedAlbum(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--tenant-accent)] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Albums</span>
                </button>
                <Badge variant={getCategoryBadgeVariant(selectedAlbum.category)}>
                  {selectedAlbum.category}
                </Badge>
                <Badge variant="neutral">{selectedAlbum.images.length} Photos</Badge>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{selectedAlbum.title}</h2>
              <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] flex-wrap">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
                  {new Date(selectedAlbum.createdAt).toLocaleDateString()}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
                  By {selectedAlbum.uploadedBy}
                </span>
              </div>
            </div>

            {canModifyAlbum(selectedAlbum) && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                  onClick={() => openEditModal(selectedAlbum)}
                >
                  Edit Album
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => setAlbumToDelete(selectedAlbum)}
                >
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              </div>
            )}
          </div>

          {selectedAlbum.description && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-3 leading-relaxed max-w-[68ch]">
              {selectedAlbum.description}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-6">
          {selectedAlbum.images.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="w-5 h-5" />}
              title="No photos in this album"
              description="Use Edit Album above to upload or add images."
              action={
                canModifyAlbum(selectedAlbum) ? (
                  <Button size="sm" onClick={() => openEditModal(selectedAlbum)} leftIcon={<Plus className="w-4 h-4" />}>
                    Add Photos
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {selectedAlbum.images.map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className="relative group aspect-square rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xs)] cursor-pointer"
                >
                  <img
                    src={img}
                    alt={`${selectedAlbum.title} ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />

                  {canModifyAlbum(selectedAlbum) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoToDeleteIdx(idx);
                      }}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/65 hover:bg-[var(--status-danger)] text-white flex items-center justify-center transition-colors cursor-pointer"
                      title="Delete photo"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <span className="absolute bottom-2 left-2 bg-black/65 text-white px-2 py-0.5 rounded-full text-[10px] font-mono">
                    #{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lightbox */}
        {activeImageIdx !== null && selectedAlbum.images[activeImageIdx] && (
          <div className="fixed inset-0 bg-black/92 backdrop-blur-xs z-[var(--z-toast)] flex flex-col select-none" role="dialog" aria-modal="true">
            <div className="flex justify-between items-center p-4 border-b border-white/15 shrink-0">
              <span className="text-xs font-mono text-white">
                Photo {activeImageIdx + 1} of {selectedAlbum.images.length}
              </span>
              <div className="flex items-center gap-2">
                {canModifyAlbum(selectedAlbum) && (
                  <Button
                    size="sm"
                    variant="destructive"
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => setPhotoToDeleteIdx(activeImageIdx)}
                  >
                    Delete Photo
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveImageIdx(null)}
                  aria-label="Close fullscreen"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center relative p-4 overflow-hidden">
              {selectedAlbum.images.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) =>
                      prev !== null ? (prev > 0 ? prev - 1 : selectedAlbum.images.length - 1) : null
                    );
                  }}
                  className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer z-20"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={selectedAlbum.images[activeImageIdx]}
                alt={`${selectedAlbum.title} fullscreen`}
                className="max-w-full max-h-full object-contain rounded-xl"
              />

              {selectedAlbum.images.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) =>
                      prev !== null ? (prev < selectedAlbum.images.length - 1 ? prev + 1 : 0) : null
                    );
                  }}
                  className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer z-20"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        )}

        {renderConfirmModals()}
        {renderEditModal()}
      </div>
    );
  }

  // MAIN GALLERY ALBUMS LIST
  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4 sm:px-6 pt-5 pb-8 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight">Gallery Albums</h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Department memories, event snapshots, and visual milestones
          </p>
        </div>
        {isAdminOrCoordinator && (
          <Button size="sm" onClick={() => setShowAddModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
            Create Album
          </Button>
        )}
      </div>

      {albums.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-5 h-5" />}
          title="No albums available yet"
          description="Start by creating the first photo album for recent department events."
          action={
            isAdminOrCoordinator ? (
              <Button size="sm" onClick={() => setShowAddModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                Create First Album
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {albums.map((album) => {
            const hasRights = canModifyAlbum(album);
            return (
              <Card
                key={album.albumId}
                variant="interactive"
                padding="none"
                onClick={() => setSelectedAlbum(album)}
                className="overflow-hidden flex flex-col group"
              >
                <div className="aspect-video relative overflow-hidden bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)]">
                  <img
                    src={
                      album.thumbnailUrl ||
                      album.images[0] ||
                      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format'
                    }
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {hasRights && (
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-[2]">
                      <button
                        type="button"
                        onClick={(e) => openEditModal(album, e)}
                        className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/90 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] flex items-center justify-center shadow-sm cursor-pointer"
                        title="Edit Album"
                        aria-label="Edit Album"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAlbumToDelete(album);
                        }}
                        className="w-8 h-8 rounded-full bg-black/65 text-white hover:bg-[var(--status-danger)] flex items-center justify-center shadow-sm cursor-pointer"
                        title="Delete Album"
                        aria-label="Delete Album"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <span className="absolute bottom-2.5 right-2.5 bg-black/70 text-white px-2.5 py-0.5 rounded-full text-[11px] font-mono inline-flex items-center gap-1">
                    <ImageIcon className="w-3 h-3" />
                    {album.images.length}
                  </span>

                  <div className="absolute bottom-2.5 left-2.5">
                    <Badge variant={getCategoryBadgeVariant(album.category)}>{album.category}</Badge>
                  </div>
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] line-clamp-1 group-hover:text-[var(--tenant-accent)] transition-colors">
                      {album.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                      {album.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)] text-xs text-[var(--text-tertiary)]">
                    <span className="truncate">By {album.uploadedBy}</span>
                    <span className="font-mono shrink-0">
                      {new Date(album.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Album Dialog */}
      <Dialog
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Create New Album"
        description="Upload event photos or attach image URLs"
        size="md"
        footer={
          <div className="w-full flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-album-form"
              size="sm"
              loading={isSubmitting}
              disabled={images.length === 0}
            >
              Save & Publish Album
            </Button>
          </div>
        }
      >
        <form id="create-album-form" onSubmit={handleCreateAlbum} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center gap-2 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Album Title"
            type="text"
            required
            placeholder="e.g. AI & ML National Symposium 2026"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Textarea
            label="Description"
            required
            rows={3}
            placeholder="Tell us what this album captures…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
          >
            <option value="Workshops">Workshops</option>
            <option value="Hackathons">Hackathons</option>
            <option value="Seminars">Seminars</option>
            <option value="Cultural Events">Cultural Events</option>
            <option value="Club Meetings">Club Meetings</option>
            <option value="Other">Other</option>
          </Select>

          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[var(--text-primary)]">
              Photos ({images.length} selected) *
            </span>

            <ImageUploader
              maxFiles={20}
              onUploadSuccess={(urls) => setImages(urls)}
              buttonLabel="Upload Photos from Device"
              uploadPreset={import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET}
              initialImages={images}
            />

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Input
                type="url"
                placeholder="https://example.com/photo.jpg"
                value={createUrlInput}
                onChange={(e) => setCreateUrlInput(e.target.value)}
                containerClassName="flex-1"
              />
              <Button type="button" variant="secondary" onClick={handleAddCreateUrl}>
                Add URL
              </Button>
            </div>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 max-h-32 overflow-y-auto">
                {images.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative w-14 h-14 rounded-xl overflow-hidden bg-[var(--bg-surface-subtle)] border border-[var(--border-default)]"
                  >
                    <img src={imgUrl} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </Dialog>

      {renderEditModal()}
      {renderConfirmModals()}
    </div>
  );
}
