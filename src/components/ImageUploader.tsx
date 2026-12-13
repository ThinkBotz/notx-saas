import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { uploadToCloudinary, isSupportedImageFile } from '../cloudinary';

interface ImageUploaderProps {
  onUploadSuccess: (urls: string[]) => void;
  maxFiles?: number;
  buttonLabel?: string;
  uploadPreset?: string;
  initialImages?: string[];
}

const MAX_UPLOAD_CONCURRENCY = 3;

export default function ImageUploader({ 
  onUploadSuccess, 
  maxFiles = 5, 
  buttonLabel = "Upload Images", 
  uploadPreset,
  initialImages
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(initialImages || []);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialImages !== undefined) {
      setUploadedUrls((prev) => {
        if (prev.length === initialImages.length && prev.every((v, i) => v === initialImages[i])) {
          return prev;
        }
        return initialImages;
      });
    }
  }, [initialImages]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (!files.length) return;
    
    if (uploadedUrls.length + files.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} images.`);
      return;
    }

    // Validate file type and size (max 10MB per image before compression)
    for (const file of files) {
      if (!isSupportedImageFile(file)) {
        setError(`"${file.name}" is not a supported image file.`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 10MB size limit. Please choose a smaller image.`);
        return;
      }
    }

    setIsUploading(true);
    setUploadProgress({ done: 0, total: files.length });
    setError('');

    try {
      const results: Array<{ url?: string; err?: string }> = new Array(files.length);
      let nextIdx = 0;
      let doneCount = 0;

      const worker = async () => {
        while (nextIdx < files.length) {
          const curIdx = nextIdx++;
          try {
            const url = await uploadToCloudinary(files[curIdx], uploadPreset);
            results[curIdx] = { url };
          } catch (uploadErr: any) {
            console.error(uploadErr);
            results[curIdx] = { err: uploadErr?.message || `Failed to upload "${files[curIdx].name}"` };
          } finally {
            doneCount += 1;
            setUploadProgress({ done: doneCount, total: files.length });
          }
        }
      };

      const workerCount = Math.min(MAX_UPLOAD_CONCURRENCY, files.length);
      await Promise.all(Array.from({ length: workerCount }, () => worker()));

      const succeededUrls = results.map(r => r?.url).filter((u): u is string => Boolean(u));
      const failedErrors = results.map(r => r?.err).filter((m): m is string => Boolean(m));

      if (succeededUrls.length > 0) {
        const newUrls = [...uploadedUrls, ...succeededUrls];
        setUploadedUrls(newUrls);
        onUploadSuccess(newUrls);
      }

      if (failedErrors.length > 0) {
        setError(
          failedErrors.length === files.length
            ? failedErrors[0]
            : `${succeededUrls.length}/${files.length} uploaded. Error: ${failedErrors[0]}`
        );
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to upload images. Check credentials.');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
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
        <div 
          className="text-xs font-bold text-rose-600 bg-rose-500/10 p-2 rounded"
          style={{ border: '1.5px solid var(--nb-ink)' }}
        >
          {error}
        </div>
      )}
      
      {uploadedUrls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {uploadedUrls.map((url, idx) => (
            <div 
              key={idx} 
              className="relative group w-16 h-16 rounded overflow-hidden"
              style={{ border: '1.5px solid var(--nb-ink)' }}
            >
              <img src={url} alt="Uploaded" className="w-full h-full object-cover" />
              <button 
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 bg-black text-white hover:bg-rose-600 p-1 rounded transition-colors cursor-pointer"
                style={{ border: '1px solid var(--nb-ink)' }}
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
            className="nb-btn-ghost text-xs font-bold uppercase py-2.5 px-4 rounded transition-all cursor-pointer flex items-center justify-center gap-2 w-full"
            style={{ border: '1.5px solid var(--nb-ink)' }}
          >
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
            <span>
              {isUploading
                ? uploadProgress && uploadProgress.total > 1
                  ? `OPTIMIZING & UPLOADING ${uploadProgress.done}/${uploadProgress.total}...`
                  : 'OPTIMIZING & UPLOADING...'
                : buttonLabel.toUpperCase()}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
