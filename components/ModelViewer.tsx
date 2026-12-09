"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Rotate3d, Sparkles } from "lucide-react";

interface ModelViewerProps {
  modelUrl: string | null;
  posterUrl: string;
  name: string;
}

export function ModelViewer({ modelUrl, posterUrl, name }: ModelViewerProps) {
  const [angle, setAngle] = useState(0);
  const [viewerReady, setViewerReady] = useState(false);

  useEffect(() => {
    if (!modelUrl) return;
    let active = true;
    import("@google/model-viewer")
      .then(() => {
        if (active) setViewerReady(true);
      })
      .catch(() => {
        if (active) setViewerReady(false);
      });
    return () => {
      active = false;
    };
  }, [modelUrl]);

  if (modelUrl) {
    return (
      <div className="relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-[24px] border border-foreground/10 bg-muted/35">
        {viewerReady ? (
          <model-viewer
            src={modelUrl}
            poster={posterUrl}
            alt={`Interactive 3D model of ${name}`}
            auto-rotate
            camera-controls
            shadow-intensity="1"
            loading="lazy"
            className="h-full w-full"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <Rotate3d className="size-6 animate-spin text-[var(--c)]" />
            <span>Loading 3D mesh...</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[24px] border border-foreground/10 bg-[radial-gradient(circle_at_50%_45%,var(--c2)_0%,var(--bg)_72%)] p-5">
      <div className="flex items-center justify-between text-xs font-semibold text-foreground/75">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card/85 px-3 py-1">
          <Rotate3d className="size-3.5 text-[var(--c)]" aria-hidden="true" />
          360° Studio Preview
        </span>
        <span className="font-mono text-[11px]">{angle}°</span>
      </div>

      <div className="flex flex-1 items-center justify-center">
        <div
          style={{
            transform: `perspective(900px) rotateY(${angle}deg)`,
          }}
          className="transition-transform duration-150 ease-out"
        >
          <Image
            src={posterUrl}
            alt={`${name} 3D angle preview`}
            width={340}
            height={340}
            className="h-56 w-56 object-contain drop-shadow-[0_24px_26px_rgba(23,17,14,0.28)] sm:h-64 sm:w-64"
          />
        </div>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-foreground/10 bg-card/90 p-3 backdrop-blur-xs">
        <label
          htmlFor="turntable-slider"
          className="flex items-center justify-between text-xs font-semibold"
        >
          <span>Drag to rotate preview</span>
          <Link
            href="/custom-print"
            prefetch={false}
            className="inline-flex items-center gap-1 text-[var(--c)] hover:underline"
          >
            <Sparkles className="size-3" aria-hidden="true" />
            Upload your own STL
          </Link>
        </label>
        <input
          id="turntable-slider"
          type="range"
          min={-45}
          max={45}
          value={angle}
          onChange={(e) => setAngle(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-[var(--c)]"
        />
      </div>
    </div>
  );
}
