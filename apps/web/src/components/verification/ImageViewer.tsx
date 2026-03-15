'use client';

import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ImageViewerProps {
  src: string;
  alt?: string;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const SCALE_STEP = 0.3;

export function ImageViewer({ src, alt = 'Document' }: ImageViewerProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

  const zoomIn = () => setScale((s) => clampScale(s + SCALE_STEP));
  const zoomOut = () => setScale((s) => clampScale(s - SCALE_STEP));
  const reset = () => { setScale(1); setOffset({ x: 0, y: 0 }); };

  // ── Mouse pan ──────────────────────────────────────────────────────────────
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (scale <= 1) return;
    setIsPanning(true);
    lastPointer.current = { x: e.clientX, y: e.clientY };
  }, [scale]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning || !lastPointer.current) return;
    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    setOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  }, [isPanning]);

  const onMouseUp = useCallback(() => {
    setIsPanning(false);
    lastPointer.current = null;
  }, []);

  // ── Scroll to zoom ─────────────────────────────────────────────────────────
  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -SCALE_STEP : SCALE_STEP;
    setScale((s) => clampScale(s + delta));
  }, []);

  // ── Touch pan ─────────────────────────────────────────────────────────────
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      lastPointer.current = { x: t.clientX, y: t.clientY };
      setIsPanning(true);
    }
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isPanning || !lastPointer.current || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - lastPointer.current.x;
    const dy = t.clientY - lastPointer.current.y;
    lastPointer.current = { x: t.clientX, y: t.clientY };
    setOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  }, [isPanning]);

  const onTouchEnd = useCallback(() => {
    setIsPanning(false);
    lastPointer.current = null;
  }, []);

  const isPdf = src.includes('application/pdf') || src.endsWith('.pdf');

  return (
    <div className="flex flex-col h-full bg-gray-900 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2 bg-gray-800 border-b border-gray-700">
        <button
          onClick={zoomOut}
          disabled={scale <= MIN_SCALE}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-40 transition"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs text-gray-400 w-10 text-center">{Math.round(scale * 100)}%</span>
        <button
          onClick={zoomIn}
          disabled={scale >= MAX_SCALE}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-40 transition"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="flex-1" />
        <button
          onClick={reset}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition"
          aria-label="Reset view"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700 transition"
          aria-label="Open in new tab"
        >
          <Maximize2 className="w-4 h-4" />
        </a>
      </div>

      {/* Viewport */}
      <div
        ref={containerRef}
        className={cn(
          'flex-1 overflow-hidden flex items-center justify-center select-none',
          isPanning ? 'cursor-grabbing' : scale > 1 ? 'cursor-grab' : 'cursor-default',
        )}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {isPdf ? (
          <iframe
            src={src}
            className="w-full h-full"
            title="Document preview"
          />
        ) : (
          <div
            style={{
              transform: `scale(${scale}) translate(${offset.x / scale}px, ${offset.y / scale}px)`,
              transition: isPanning ? 'none' : 'transform 0.1s ease',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              draggable={false}
              className="max-w-full max-h-full object-contain rounded"
              style={{ maxHeight: '70vh', maxWidth: '100%' }}
            />
          </div>
        )}
      </div>

      <p className="text-center text-xs text-gray-500 py-1.5">
        Scroll to zoom · Drag to pan
      </p>
    </div>
  );
}
