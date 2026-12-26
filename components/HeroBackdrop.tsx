"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Desktop/large-screen breakpoint below which the looping film is never loaded.
 * Combined with the reduced-motion query so phones, tablets, data-saver users
 * and visitors who ask for less motion all receive the poster image only.
 */
const VIDEO_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

/**
 * Media layer for the hero's organ film: the organ loop on large screens, the
 * poster frame everywhere else. The poster <img> is always present for a fast
 * first paint; the <video> is only mounted once the media query matches, so
 * mobile and reduced-motion sessions never fetch the 5.5 MB MP4. Both files
 * are re-rendered at 1696×956 (2× of the 848×478 original) so the organ stays
 * crisp on large displays. It fills the
 * unboxed visual layer and is masked, filtered and placed by the hero stage
 * (see `.hero-visual` in globals.css) so it is never drawn behind the copy.
 */
export default function HeroBackdrop() {
  const [canPlay, setCanPlay] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mq = window.matchMedia(VIDEO_QUERY);
    const sync = () => {
      setCanPlay(mq.matches);
      if (!mq.matches) setPlaying(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !canPlay) return;

    const tryPlay = () => {
      const attempt = video.play();
      if (attempt) void attempt.catch(() => {});
    };

    tryPlay();
    video.addEventListener("canplay", tryPlay);
    return () => video.removeEventListener("canplay", tryPlay);
  }, [canPlay]);

  return (
    <div aria-hidden className="absolute inset-0">
      {/* First paint and permanent fallback for mobile / reduced motion. */}
      <img
        src="/hero-poster.jpg"
        alt=""
        width={1696}
        height={956}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {canPlay && (
        <video
          ref={videoRef}
          src="/hero-loop.mp4"
          poster="/hero-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
            playing ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
