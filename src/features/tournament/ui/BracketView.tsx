import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Match, Resolved, Tournament } from "../model/types.ts";
import { buildLayout, CW, HEAD } from "./bracketLayout";
import { Icon } from "./Icon";
import { MatchCard } from "./MatchCard";
import { cn } from "./cn";
import { Chip, IconButton, Tag } from "./kit";
import { matchLabelCls } from "./matchStyles";

interface Props {
  t: Tournament;
  res: Map<string, Resolved>;
  follow: string | null;
  nextId: string | null;
  onOpen: (m: Match) => void;
  focus?: "all" | "W" | "L";
  height?: string;
  compact?: boolean;
}

interface View {
  x: number;
  y: number;
  k: number;
}

export function BracketView({
  t,
  res,
  follow,
  nextId,
  onOpen,
  focus = "all",
  height = "clamp(520px, 72svh, 920px)",
  compact,
}: Props) {
  const layout = useMemo(() => buildLayout(t, res), [t, res]);
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 16, y: 16, k: 1 });
  const [tip, setTip] = useState(true);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; startX: number; startY: number; view: View; dist: number } | null>(null);
  const suppress = useRef(false);

  const fit = useCallback(
    (target?: "all" | "W" | "L") => {
      const el = host.current;
      if (!el) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const sect = target && target !== "all" ? layout.sections[target] : null;
      const ch = sect ? sect.h : layout.h;
      const cy = sect ? sect.y : 0;
      const k = Math.min(1, Math.max(0.35, Math.min((vw - 32) / layout.w, (vh - 32) / ch)));
      const mobile = vw < 640;
      const kk = mobile ? Math.min(1, Math.max(0.6, (vw - 32) / (CW + 40))) : k;
      setView({
        x: mobile ? 16 : Math.max(16, (vw - layout.w * kk) / 2),
        y: mobile ? 16 - cy * kk : Math.max(16, (vh - ch * kk) / 2) - cy * kk,
        k: kk,
      });
    },
    [layout.w, layout.h, layout.sections],
  );

  const firstFit = useRef(true);
  useLayoutEffect(() => {
    if (firstFit.current) {
      fit(focus);
      firstFit.current = false;
    }
  }, [fit, focus]);

  useEffect(() => {
    if (!firstFit.current) fit(focus);
  }, [focus, fit]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        setView((v) => {
          const k = Math.min(1.8, Math.max(0.3, v.k * Math.exp(-e.deltaY * 0.01)));
          return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k };
        });
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = (factor: number) => {
    const el = host.current;
    if (!el) return;
    const px = el.clientWidth / 2;
    const py = el.clientHeight / 2;
    setView((v) => {
      const k = Math.min(1.8, Math.max(0.3, v.k * factor));
      return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k };
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const dist = pts.length === 2 ? Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y) : 0;
    gesture.current = { moved: false, startX: e.clientX, startY: e.clientY, view, dist };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    if (pts.length === 2 && g.dist > 0) {
      const el = host.current!;
      const rect = el.getBoundingClientRect();
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const cx = (pts[0]!.x + pts[1]!.x) / 2 - rect.left;
      const cy = (pts[0]!.y + pts[1]!.y) / 2 - rect.top;
      const k = Math.min(1.8, Math.max(0.3, g.view.k * (dist / g.dist)));
      setView({ k, x: cx - ((cx - g.view.x) / g.view.k) * k, y: cy - ((cy - g.view.y) / g.view.k) * k });
      g.moved = true;
      suppress.current = true;
      return;
    }
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) > 5) {
      g.moved = true;
      setDragging(true);
      host.current?.setPointerCapture(e.pointerId);
    }
    if (g.moved) {
      suppress.current = true;
      setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      setDragging(false);
      gesture.current = null;
      window.setTimeout(() => (suppress.current = false), 0);
    } else {
      const pts = [...pointers.current.values()];
      gesture.current = { moved: true, startX: pts[0]!.x, startY: pts[0]!.y, view, dist: 0 };
    }
  };

  const goTo = (x: number) => {
    setView((v) => ({ ...v, x: 16 - x * v.k }));
  };

  const open = (m: Match) => {
    if (suppress.current) return;
    onOpen(m);
  };

  return (
    <div className="flex min-h-0 flex-col">
      {layout.chips.length > 1 ? (
        <div
          role="tablist"
          aria-label="Jump to round"
          className="flex gap-2 overflow-x-auto border-b border-line bg-surface px-4 pt-2 pb-2.5"
        >
          {layout.chips.map((c) => (
            <Chip key={c.key} role="tab" aria-selected={c.current} on={c.current} onClick={() => goTo(c.x)}>
              {c.done ? <Icon name="check" size={14} stroke={3} /> : null}
              {c.label}
              {c.sub && !c.done ? ` · ${c.sub}` : ""}
            </Chip>
          ))}
        </div>
      ) : null}
      <div
        ref={host}
        className={cn(
          "relative touch-none overflow-hidden bg-page",
          "[background-image:radial-gradient(var(--color-dot)_1.2px,transparent_1.2px)]",
          "[background-size:20px_20px]",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ height }}
        role="application"
        aria-label="Bracket canvas. Drag to pan, pinch or use the zoom buttons to zoom."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: layout.w,
            height: layout.h,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          }}
        >
          <svg
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width={layout.w}
            height={layout.h}
            aria-hidden="true"
          >
            {layout.links.map((l, i) => {
              const mid = l.x0 + (l.x1 - l.x0) / 2;
              return (
                <path
                  key={i}
                  d={`M${l.x0} ${l.y0}H${mid}V${l.y1}H${l.x1}`}
                  fill="none"
                  className={l.bright ? "stroke-accent-ink opacity-90" : "stroke-line-strong"}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              );
            })}
          </svg>
          {layout.bands.map((b) => (
            <div key={b.label} className="absolute left-0 flex h-8 items-center gap-2.5" style={{ top: b.y }}>
              <Tag tone={b.tone} className="h-7 px-2.5 text-xs">
                {b.label}
              </Tag>
              <span className="text-xs font-semibold text-muted">{b.sub}</span>
            </div>
          ))}
          {layout.heads.map((h) => (
            <div
              key={h.key}
              className="absolute flex flex-col justify-center gap-0.5 border-b-2 border-line"
              style={{ left: h.x, top: h.y, width: CW, height: HEAD }}
            >
              <b className="font-display text-xl tracking-[.02em] uppercase">{h.name}</b>
              {h.sub ? <span className="text-xs text-muted">{h.sub}</span> : null}
            </div>
          ))}
          {layout.cards.map(({ m, x, y }) => {
            const r = res.get(m.id);
            if (!r || (r.winner?.k === "bye" && !r.isBye)) return null;
            return (
              <div key={m.id} className="absolute" style={{ left: x, top: y, width: CW }}>
                <div className={cn(matchLabelCls, "absolute right-0 bottom-[calc(100%+2px)] left-0.5 m-0")}>
                  {m.label}
                  {m.live && !m.res ? <Tag tone="live">● Live</Tag> : null}
                  {nextId === m.id ? <Tag tone="live">Up next</Tag> : null}
                </div>
                <MatchCard t={t} m={m} r={r} follow={follow} nextId={nextId} onOpen={open} />
              </div>
            );
          })}
        </div>

        {tip && !compact ? (
          <div
            className={cn(
              "absolute right-[76px] bottom-3.5 left-4 z-3 flex max-w-[460px] items-center",
              "gap-2.5 rounded-[14px] bg-fg py-1.5 pr-1 pl-3.5 text-body-sm font-semibold",
              "text-page",
            )}
            role="status"
          >
            <Icon name="hand" size={20} stroke={2} />
            <span className="flex-1">Drag to pan · pinch or ⌘/Ctrl-scroll to zoom · tap a match to open it</span>
            <button
              type="button"
              className={cn("flex size-11 items-center justify-center border-0 bg-transparent text-inherit")}
              aria-label="Dismiss tip"
              onClick={() => setTip(false)}
            >
              <Icon name="close" size={16} stroke={2.6} />
            </button>
          </div>
        ) : null}
        <div className="absolute right-4 bottom-3.5 z-3 flex flex-col gap-2" role="group" aria-label="Zoom">
          <IconButton className="size-12 rounded-[14px] shadow-pop" aria-label="Zoom in" onClick={() => zoomBy(1.2)}>
            <Icon name="plus" size={18} stroke={2.6} />
          </IconButton>
          <IconButton
            className="size-12 rounded-[14px] shadow-pop"
            aria-label="Zoom out"
            onClick={() => zoomBy(1 / 1.2)}
          >
            <Icon name="minus" size={18} stroke={2.6} />
          </IconButton>
          <IconButton
            className="size-12 rounded-[14px] shadow-pop"
            aria-label="Fit whole bracket"
            onClick={() => fit(focus)}
          >
            <Icon name="fit" size={18} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
