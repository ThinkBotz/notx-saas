import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { uploadToCloudinary } from '../cloudinary';

interface ImageUploaderProps {
  onUploadSuccess: (urls: string[]) => void;
  maxFiles?: number;
  buttonLabel?: string;
  uploadPreset?: string;
  initialImages?: string[];
}

export default function ImageUploader({ 
  onUploadSuccess, 
  maxFiles = 5, 
  buttonLabel = "Upload Images", 
  uploadPreset,
  initialImages
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(initialImages || []);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialImages && initialImages.length > 0) {
      setUploadedUrls(initialImages);
    }
  }, [initialImages]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (!files.length) return;
    
    if (uploadedUrls.length + files.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} images.`);
      return;
    }

    // Validate file type and size (max 10MB per image)
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setError(`"${file.name}" is not a valid image file.`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 10MB size limit. Please choose a smaller image.`);
        return;
      }
    }

    setIsUploading(true);
    setError('');

    try {
      const uploadPromises = files.map(file => uploadToCloudinary(file, uploadPreset));
      const urls = await Promise.all(uploadPromises);
      
      const newUrls = [...uploadedUrls, ...urls];
      setUploadedUrls(newUrls);
      onUploadSuccess(newUrls);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to upload images. Check credentials.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = (indexToRemove: number) => {
    const newUrls = uploadedUrls.filter((_, idx) => idx !== indexToRemove);
    setUploadedUrls(newUrls);
    onUploadSuccess(newUrls);
  };

  return (
    <div className="space-y-3">
      {error && (
        <div className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] border border-[var(--danger)]/30 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      {uploadedUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {uploadedUrls.map((url, idx) => (
            <div
              key={idx}
              className="relative group w-16 h-16 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
            >
              <img src={url} alt="Uploaded" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 bg-black/75 text-white hover:bg-[var(--danger)] p-1 rounded-md transition-colors cursor-pointer"
                title="Remove photo"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {uploadedUrls.length < maxFiles && (
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*"
            multiple
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-muted)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
            ) : (
              <ImageIcon className="w-4 h-4 text-[var(--accent)]" />
            )}
            <span>{isUploading ? 'Uploading…' : buttonLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
