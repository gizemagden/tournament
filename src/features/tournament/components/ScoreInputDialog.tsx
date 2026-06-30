import { useEffect, useRef, useState } from "react";
import type { ScoreRequest } from "../types/engine";
import "./ScoreInputDialog.css";

interface ScoreInputDialogProps {
  request: ScoreRequest;
  onConfirm: (scoreA: number, scoreB: number) => void;
  onCancel: () => void;
}

export function ScoreInputDialog({
  request,
  onConfirm,
  onCancel,
}: ScoreInputDialogProps) {
  const { teamA, teamB, side } = request;

  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");

  const inputARef = useRef<HTMLInputElement>(null);
  const inputBRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ref = side === "A" ? inputARef : inputBRef;
    ref.current?.focus();
    ref.current?.select();
  }, [side]);

  const parsedA = parseInt(scoreA, 10);
  const parsedB = parseInt(scoreB, 10);
  const valid =
    scoreA !== "" &&
    scoreB !== "" &&
    !isNaN(parsedA) &&
    !isNaN(parsedB) &&
    parsedA >= 0 &&
    parsedB >= 0 &&
    parsedA !== parsedB;

  function handleConfirm() {
    if (!valid) return;
    onConfirm(parsedA, parsedB);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleConfirm();
    if (e.key === "Escape") onCancel();
  }

  const aWins =
    scoreA !== "" &&
    scoreB !== "" &&
    !isNaN(parsedA) &&
    !isNaN(parsedB) &&
    parsedA > parsedB;
  const bWins =
    scoreA !== "" &&
    scoreB !== "" &&
    !isNaN(parsedA) &&
    !isNaN(parsedB) &&
    parsedB > parsedA;

  return (
    <div className="score-dialog-backdrop" onClick={onCancel}>
      <div
        className="score-dialog"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <p className="score-dialog__label">Enter match score</p>

        <div className="score-dialog__rows">
          <div
            className={`score-dialog__row${aWins ? " score-dialog__row--winner" : ""}`}
          >
            <span className="score-dialog__team">{teamA ?? "TBD"}</span>
            <input
              ref={inputARef}
              className="score-dialog__input"
              type="number"
              min={0}
              value={scoreA}
              onChange={(e) => setScoreA(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="score-dialog__vs">vs</div>

          <div
            className={`score-dialog__row${bWins ? " score-dialog__row--winner" : ""}`}
          >
            <span className="score-dialog__team">{teamB ?? "TBD"}</span>
            <input
              ref={inputBRef}
              className="score-dialog__input"
              type="number"
              min={0}
              value={scoreB}
              onChange={(e) => setScoreB(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        {scoreA !== "" &&
          scoreB !== "" &&
          !isNaN(parsedA) &&
          !isNaN(parsedB) &&
          parsedA === parsedB && (
            <p className="score-dialog__error">
              Scores must be different to determine a winner.
            </p>
          )}

        <div className="score-dialog__actions">
          <button
            className="score-dialog__btn score-dialog__btn--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="score-dialog__btn score-dialog__btn--confirm"
            onClick={handleConfirm}
            disabled={!valid}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
