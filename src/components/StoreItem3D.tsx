import { useEffect, useRef } from 'react';
import type { StoreCategory } from '../types';
import { registerStorePreview, type PreviewHandle } from '../lib/store3dEngine';

interface StoreItem3DProps {
  category: StoreCategory;
  kind: string;
  accent: string;
  secondary: string;
  className?: string;
  autoRotate?: boolean;
  interactive?: boolean;
  allowZoom?: boolean;
  handleRef?: React.MutableRefObject<PreviewHandle | null>;
}

export function StoreItem3D({
  category,
  kind,
  accent,
  secondary,
  className = 'w-full h-full',
  autoRotate = true,
  interactive = true,
  allowZoom = false,
  handleRef,
}: StoreItem3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localHandleRef = useRef<PreviewHandle | null>(null);
  const dragStateRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const handle = registerStorePreview(
      canvas,
      category,
      kind,
      accent,
      secondary,
      rect.width || 220,
      rect.height || 180,
      autoRotate
    );
    localHandleRef.current = handle;
    if (handleRef) handleRef.current = handle;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        handle.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          handle.setVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    return () => {
      ro.disconnect();
      io.disconnect();
      handle.dispose();
      localHandleRef.current = null;
      if (handleRef) handleRef.current = null;
    };
  }, [category, kind, accent, secondary]);

  useEffect(() => {
    localHandleRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.stopPropagation();
    dragStateRef.current = { active: true, x: e.clientX, y: e.clientY };
    localHandleRef.current?.setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.x;
    const dy = e.clientY - dragStateRef.current.y;
    dragStateRef.current.x = e.clientX;
    dragStateRef.current.y = e.clientY;
    localHandleRef.current?.orbitBy(-dx * 0.013, dy * 0.008);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    localHandleRef.current?.setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!allowZoom) return;
    e.preventDefault();
    localHandleRef.current?.zoomBy(e.deltaY > 0 ? 0.1 : -0.1);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onWheel={onWheel}
      className={`relative select-none touch-none ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
