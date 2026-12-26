"use client";
import { useRef } from "react";

type Props = { height: number; setHeight: (height: number) => void; className: string; fixed?: boolean };
export default function SheetHandle({ height, setHeight, className, fixed }: Props) {
  const drag = useRef<{ start: number; height: number; total: number; moved: boolean } | null>(null);
  return (
    <button
      type="button"
      className={className}
      aria-label={height > 50 ? "收起节点详情" : "展开节点详情"}
      aria-expanded={height > 50}
      onPointerDown={(event) => {
        const panel = event.currentTarget.closest("aside")!;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          start: event.clientY,
          height,
          total: fixed ? window.innerHeight : panel.parentElement!.clientHeight,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const gesture = drag.current;
        if (!gesture || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const dy = gesture.start - event.clientY;
        if (Math.abs(dy) > 4) gesture.moved = true;
        if (gesture.moved) setHeight(Math.min(74, Math.max(24, gesture.height + (dy * 100) / gesture.total)));
      }}
      onPointerUp={() => {
        if (drag.current?.moved) setHeight(height < 38 ? 24 : height > 62 ? 74 : 50);
      }}
      onPointerCancel={() => {
        if (drag.current) setHeight(drag.current.height);
        drag.current = null;
      }}
      onClick={(event) => {
        if (!event.detail || !drag.current?.moved) setHeight(height > 50 ? 50 : 74);
        drag.current = null;
      }}
    />
  );
}
