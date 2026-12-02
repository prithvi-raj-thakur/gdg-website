"use client";

import React, { useState } from "react";

export function getInitials(fullName?: string | null): string {
  const parts = (fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  className?: string;
}

export function UserAvatar({ name, avatarUrl, className }: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmedUrl = avatarUrl?.trim() || "";
  const showImage = Boolean(trimmedUrl && failedSrc !== trimmedUrl);
  const initials = getInitials(name);

  return (
    <div className={className ? `av ${className}` : "av"}>
      {showImage ? (
        <img
          src={trimmedUrl}
          alt={name || "Profile picture"}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(trimmedUrl)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            borderRadius: "inherit",
          }}
        />
      ) : (
        initials
      )}
    </div>
  );
}
