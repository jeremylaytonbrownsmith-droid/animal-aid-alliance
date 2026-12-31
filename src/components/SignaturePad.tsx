"use client";

import { useRef, useState } from "react";

/** Touch/mouse/pen signature capture via Pointer Events — works on iPad,
 * phone, and desktop with the same handlers. Keeps a hidden input in
 * sync so it submits as a normal field in the surrounding native form
 * (this app's convention is server-rendered forms, not client-side
 * submit handlers). */
export function SignaturePad({ name, required }: { name: string; required?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const [isEmpty, setIsEmpty] = useState(true);

  function getContext() {
    const canvas = canvasRef.current;
    return canvas?.getContext("2d") ?? null;
  }

  function pointerPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = getContext();
    if (!ctx) return;
    drawing.current = true;
    const { x, y } = pointerPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    // Best-effort — some synthetic/CDP-driven pointer events don't carry
    // a capturable pointerId and this throws. Never let that stop the
    // stroke itself from being drawn.
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = getContext();
    if (!ctx) return;
    const { x, y } = pointerPos(e);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1a5c60";
    ctx.lineTo(x, y);
    ctx.stroke();
    setIsEmpty(false);
  }

  function handlePointerUp() {
    if (!drawing.current) return;
    drawing.current = false;
    if (hiddenInputRef.current && canvasRef.current) {
      hiddenInputRef.current.value = canvasRef.current.toDataURL("image/png");
    }
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = getContext();
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    if (hiddenInputRef.current) hiddenInputRef.current.value = "";
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={500}
        height={150}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full touch-none rounded-md border border-neutral-300 bg-white"
        style={{ aspectRatio: "500 / 150" }}
      />
      <div className="mt-1 flex items-center justify-between">
        <span className="text-xs text-neutral-400">Sign above with your finger, stylus, or mouse.</span>
        <button
          type="button"
          onClick={handleClear}
          disabled={isEmpty}
          className="tap text-xs font-medium text-brand-teal hover:underline disabled:text-neutral-300 disabled:no-underline"
        >
          Clear
        </button>
      </div>
      <input ref={hiddenInputRef} type="hidden" name={name} required={required} />
    </div>
  );
}
