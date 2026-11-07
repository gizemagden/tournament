import { useEffect } from "react";
import { matchRoundLabel } from "../model/core.ts";
import type { Match, Resolved, Result, Tournament } from "../model/types.ts";
import { Button, Dialog, DialogActions, display, eyebrow, Note, Tag } from "./kit";
import { describeResult, sideName } from "./matchVm";

interface Props {
  t: Tournament;
  m: Match;
  r: Resolved;
  next: Result;
  reset: Match[];
  resolvedBefore: Map<string, Resolved>;
  onConfirm: () => void;
  onCancel: () => void;
}

export function EditConfirm({ t, m, r, next, reset, resolvedBefore, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const oldWinner = m.res ? (m.res.w === "a" ? sideName(r.a) : sideName(r.b)) : "";
  const newWinner = next.w === "a" ? sideName(r.a) : next.w === "b" ? sideName(r.b) : "";
  const winnerChanged = oldWinner !== newWinner && next.w !== "d";
  const title = winnerChanged ? `Change ${m.label} winner?` : `Update ${m.label} result?`;

  return (
    <Dialog role="alertdialog" labelledBy="ec-t" onClose={onCancel}>
      <h2 id="ec-t" className={`${display} text-title-lg`}>
        {title}
      </h2>
      {winnerChanged ? (
        <p className="text-muted">
          {newWinner} would go through instead of {oldWinner}.
          {reset.length ? " Matches that depend on this result will be cleared." : ""}
        </p>
      ) : (
        <p className="text-muted">The result of {m.label} will be replaced.</p>
      )}
      <div className="grid grid-cols-[56px_1fr] items-center gap-2">
        <span className={eyebrow}>Now</span>
        <Note>{m.res ? describeResult(r, m.res) : ""}</Note>
        <span className={eyebrow}>New</span>
        <Note tone="accent">{describeResult(r, next)}</Note>
      </div>
      {reset.length ? (
        <div className="flex flex-col gap-1.5">
          <b>
            {reset.length} later match{reset.length === 1 ? "" : "es"} will be reset
          </b>
          {reset.map((x) => {
            const rr = resolvedBefore.get(x.id);
            return (
              <div key={x.id} className="flex items-center gap-2.5 rounded-[10px] bg-warn-soft px-2.5 py-2">
                <Tag tone="warn">Reset</Tag>
                <span className="min-w-0 flex-1">
                  <b>{x.label}</b>
                  {rr ? ` · ${sideName(rr.a)} v ${sideName(rr.b)}` : ""}
                  <span className="block text-xs text-muted">
                    {matchRoundLabel(t, x)}
                    {x.res ? ` · score ${x.res.a ?? "–"}–${x.res.b ?? "–"} removed` : ""}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
      <span className="text-xs text-muted">You can undo for 10 seconds after saving.</span>
      <DialogActions column>
        <Button variant="primary" onClick={onConfirm}>
          {reset.length ? `Change and reset ${reset.length} match${reset.length === 1 ? "" : "es"}` : "Save change"}
        </Button>
        <Button onClick={onCancel}>Keep current result</Button>
      </DialogActions>
    </Dialog>
  );
}
