import { useState } from "react";
import { LEAGUE_BRACKET } from "../data/bracketData";
import {
  buildBracket,
  type FirstRoundMatchInput,
} from "../data/buildBracket";
import type { BracketDefinition } from "../types/bracket";
import "./BracketSetup.css";

interface BracketSetupProps {
  onComplete: (bracket: BracketDefinition) => void;
}

const FIRST_ROUND_MATCH_COUNT =
  LEAGUE_BRACKET.rounds[0]?.matches.length ?? 8;

function createEmptyMatches(): FirstRoundMatchInput[] {
  return Array.from({ length: FIRST_ROUND_MATCH_COUNT }, () => ({
    teamA: "",
    teamB: "",
  }));
}

export function BracketSetup({ onComplete }: BracketSetupProps) {
  const [usePrefilled, setUsePrefilled] = useState(true);
  const [tournamentName, setTournamentName] = useState("");
  const [matches, setMatches] = useState<FirstRoundMatchInput[]>(
    createEmptyMatches,
  );

  const isValid =
    usePrefilled ||
    (tournamentName.trim().length > 0 &&
      matches.every(
        (match) => match.teamA.trim().length > 0 && match.teamB.trim().length > 0,
      ));

  function updateMatch(
    index: number,
    field: keyof FirstRoundMatchInput,
    value: string,
  ) {
    setMatches((prev) =>
      prev.map((match, i) =>
        i === index ? { ...match, [field]: value } : match,
      ),
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isValid) return;

    if (usePrefilled) {
      onComplete(structuredClone(LEAGUE_BRACKET));
      return;
    }

    onComplete(buildBracket(tournamentName.trim(), matches));
  }

  return (
    <div className="bracket-setup">
      <div className="bracket-setup__intro">
        <h1 className="bracket-setup__title">Create your bracket</h1>
        <p className="bracket-setup__subtitle">
          Configure your tournament in seconds, or start with our sample data.
        </p>
      </div>

      <div className="bracket-setup__card">
        <form className="bracket-setup__form" onSubmit={handleSubmit}>
          <label className="bracket-setup__prefill">
            <input
              type="checkbox"
              checked={usePrefilled}
              onChange={(event) => {
                const checked = event.target.checked;
                setUsePrefilled(checked);
                if (!checked) {
                  setMatches(createEmptyMatches());
                }
              }}
            />
            <span className="bracket-setup__prefill-text">
              <span className="bracket-setup__prefill-label">
                Use sample bracket
              </span>
              <span className="bracket-setup__prefill-hint">
                Pre-filled with 16 teams ready to play through
              </span>
            </span>
          </label>

          {!usePrefilled ? (
            <>
              <div className="bracket-setup__field">
                <label className="bracket-setup__label" htmlFor="tournament-name">
                  Tournament name
                </label>
                <input
                  id="tournament-name"
                  className="bracket-setup__input"
                  type="text"
                  value={tournamentName}
                  onChange={(event) => setTournamentName(event.target.value)}
                  placeholder="e.g. Summer Cup 2026"
                />
              </div>

              <section className="bracket-setup__matches">
                <h2 className="bracket-setup__section-title">Round of 16</h2>
                <div className="bracket-setup__match-list">
                  {matches.map((match, index) => (
                    <div key={index} className="bracket-setup__match">
                      <span className="bracket-setup__match-index">
                        Match {index + 1}
                      </span>
                      <input
                        className="bracket-setup__input"
                        type="text"
                        value={match.teamA}
                        onChange={(event) =>
                          updateMatch(index, "teamA", event.target.value)
                        }
                        placeholder="Team A"
                        aria-label={`Match ${index + 1} team A`}
                      />
                      <span className="bracket-setup__vs">vs</span>
                      <input
                        className="bracket-setup__input"
                        type="text"
                        value={match.teamB}
                        onChange={(event) =>
                          updateMatch(index, "teamB", event.target.value)
                        }
                        placeholder="Team B"
                        aria-label={`Match ${index + 1} team B`}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : null}

          <div className="bracket-setup__actions">
            <button
              className="bracket-setup__next"
              type="submit"
              disabled={!isValid}
            >
              Continue to bracket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
