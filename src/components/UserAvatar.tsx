import React, { useState, useEffect } from 'react';

export const DEFAULT_PROFILE_AVATAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none"><rect width="128" height="128" fill="#0B0B0D"/><circle cx="64" cy="46" r="22" fill="#DAFB71"/><path d="M24 114c0-20.987 17.909-38 40-38s40 17.013 40 38" fill="#DAFB71"/></svg>`;

export const DEFAULT_PROFILE_AVATAR_URL = `data:image/svg+xml;utf8,${encodeURIComponent(DEFAULT_PROFILE_AVATAR_SVG)}`;

/**
 * Returns true only when src is a user-uploaded / real photo URL
 * (excludes empty values, legacy DiceBear SVGs, and default inline SVG data URLs).
 */
export function isUploadedProfileImage(src?: string | null): boolean {
  const clean = (src || '').trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  if (lower.includes('api.dicebear.com')) return false;
  if (lower.startsWith('data:image/svg+xml')) return false;
  return true;
}

/**
 * Resolves a profile avatar URL to either the uploaded image or the single default SVG.
 */
export function getProfileAvatarSrc(src?: string | null): string {
  const clean = (src || '').trim();
  return isUploadedProfileImage(clean) ? clean : DEFAULT_PROFILE_AVATAR_URL;
}

interface UserAvatarProps {
  src?: string;
  name?: string;
  rollNumber?: string;
  alt?: string;
  className?: string;
  fallbackTextClassName?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const resolvedSrc = !imgFailed ? getProfileAvatarSrc(src) : DEFAULT_PROFILE_AVATAR_URL;

  return (
    <img
      src={resolvedSrc}
      alt={alt || name || 'Profile photo'}
      className={className}
      onError={() => {
        if (resolvedSrc !== DEFAULT_PROFILE_AVATAR_URL) {
          setImgFailed(true);
        }
      }}
    />
  );
};

export default UserAvatar;
