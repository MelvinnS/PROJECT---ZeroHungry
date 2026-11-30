"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Captions,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

interface VideoPreviewPlayerProps {
  src?: string;
  embedUrl?: string;
  poster?: string;
  title: string;
  vttText?: string;
}

export function VideoPreviewPlayer({
  src,
  embedUrl,
  poster,
  title,
  vttText,
}: VideoPreviewPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);

  const vttUrl = useMemo(() => {
    if (!vttText?.trim()) return "";
    return `data:text/vtt;charset=utf-8,${encodeURIComponent(vttText)}`;
  }, [vttText]);

  if (embedUrl) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-[14px] bg-black border border-[var(--border)]">
        <iframe
          src={embedUrl}
          title={title || "Pratinjau Video Edukasi"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  if (!src) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-[14px] bg-[var(--bg-soft)] border border-dashed border-[var(--border)] text-[12px] text-muted">
        Unggah berkas video atau tempel tautan YouTube/Vimeo untuk pratinjau.
      </div>
    );
  }

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  const toggleCaptions = () => {
    const el = videoRef.current;
    if (!el || !el.textTracks[0]) return;
    const next = !captionsOn;
    el.textTracks[0].mode = next ? "showing" : "hidden";
    setCaptionsOn(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = videoRef.current;
    if (!el) return;
    if (e.key === " " || e.key.toLowerCase() === "k") {
      e.preventDefault();
      togglePlay();
    } else if (e.key.toLowerCase() === "m") {
      el.muted = !el.muted;
      setMuted(el.muted);
    } else if (e.key.toLowerCase() === "f") {
      el.requestFullscreen?.().catch(() => {});
    } else if (e.key === "ArrowRight") {
      el.currentTime = Math.min(el.duration || 0, el.currentTime + 5);
    } else if (e.key === "ArrowLeft") {
      el.currentTime = Math.max(0, el.currentTime - 5);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Pemutar video: ${title}. Tekan Spasi untuk putar/jeda, F untuk layar penuh, M untuk bisukan.`}
      className="space-y-2 rounded-[14px] bg-[#0B120E] p-2 border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="aspect-video w-full rounded-[10px] bg-black"
      >
        {vttUrl ? (
          <track
            kind="captions"
            src={vttUrl}
            srcLang="id"
            label="Bahasa Indonesia"
            default={captionsOn}
          />
        ) : null}
      </video>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-white">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Jeda video" : "Putar video"}
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 hover:bg-white/25 cursor-pointer"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{playing ? "Jeda" : "Putar"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!videoRef.current) return;
              videoRef.current.muted = !videoRef.current.muted;
              setMuted(videoRef.current.muted);
            }}
            aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
            className="rounded-full bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Kecepatan putar ${speed}x`}
            className="rounded-full bg-white/15 px-2.5 py-1 hover:bg-white/25 cursor-pointer tabular-nums"
          >
            {speed}x
          </button>
          {vttUrl ? (
            <button
              type="button"
              onClick={toggleCaptions}
              aria-label="Aktif/nonaktifkan takarir"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 cursor-pointer ${
                captionsOn ? "bg-[#1E6B43]" : "bg-white/15"
              }`}
            >
              <Captions className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Takarir</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => videoRef.current?.requestFullscreen?.().catch(() => {})}
            aria-label="Layar penuh"
            className="rounded-full bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
