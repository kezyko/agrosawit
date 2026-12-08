"use client";

import { useState } from "react";

interface MediaSlotProps {
  imageSrc: string;
  videoSrc?: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
}

/**
 * Memutar video Google Flow (loop, muted) jika videoSrc terisi dan valid,
 * atau otomatis menampilkan gambar fallback dengan dimensi intrinsik.
 */
export function MediaSlot({
  imageSrc,
  videoSrc,
  alt,
  width = 800,
  height = 500,
  priority = false,
  className = "h-full w-full object-cover",
}: MediaSlotProps) {
  const [videoFailed, setVideoFailed] = useState(false);

  if (videoSrc && !videoFailed) {
    return (
      <video
        src={videoSrc}
        poster={imageSrc}
        width={width}
        height={height}
        autoPlay
        loop
        muted
        playsInline
        onError={() => setVideoFailed(true)}
        className={className}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={className}
    />
  );
}
