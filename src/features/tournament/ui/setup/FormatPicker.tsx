import { countMatches } from "../../model/core.ts";
import type { Format } from "../../model/types.ts";
import { FormatGlyph, Icon } from "../Icon";
import { FORMAT_BLURB, FORMAT_FULL, FORMATS } from "../labels";
import { Button, display, IconButton, Page, Spacer, Step, StickyFooter, Tag, Topbar } from "../kit";
import { cn } from "../cn";

interface Props {
  value: Format;
  onPick: (f: Format) => void;
  onNext: () => void;
  onBack: () => void;
  themeToggle: React.ReactNode;
}

const SAMPLE_N: Record<Format, number> = { single: 8, double: 8, roundrobin: 6, groups: 16, swiss: 8 };

function stat(f: Format): string {
  const n = SAMPLE_N[f];
  const cfg = {
    format: f,
    thirdPlace: false,
    bracketReset: true,
    homeAway: false,
    topTwoFinal: false,
    swissRounds: 3,
    groupCount: 4,
    advance: 2,
    wildcards: 0,
  } as never;
  const c = countMatches(n, cfg);
  return `${n} teams · ${c.min === c.max ? c.min : `${c.min}–${c.max}`} matches`;
}

export function FormatPicker({ value, onPick, onNext, onBack, themeToggle }: Props) {
  return (
    <>
      <Topbar>
        <IconButton aria-label="Back" onClick={onBack}>
          <Icon name="back" size={20} stroke={2.2} />
        </IconButton>
        <div className="font-extrabold">New tournament</div>
        <Spacer />
        <span className="text-xs font-semibold text-muted mobile:hidden">Step 1 of 2</span>
        {themeToggle}
      </Topbar>
      <Page>
        <nav aria-label="Setup steps" className="flex min-w-50 flex-[0_1_220px] flex-col gap-1 mobile:hidden">
          <Step state="cur" badge="1" aria-current="step">
            <span className="font-bold">Format</span>
          </Step>
          <Step badge="2">
            <span className="font-bold">Teams &amp; settings</span>
          </Step>
        </nav>
        <main className="flex max-w-[760px] min-w-0 flex-[999_1_560px] flex-col gap-3.5">
          <div>
            <h1 className={`${display} text-[clamp(34px,6vw,48px)]`}>Pick a format</h1>
            <p className="mt-2 text-muted">
              You can change it until the first match is played. Not sure? Single elimination is the quickest to run.
            </p>
          </div>
          <div role="radiogroup" aria-label="Tournament format" className="flex flex-col gap-2.5">
            {FORMATS.map((f) => {
              const on = value === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={cn(
                    "flex min-h-[92px] w-full items-center gap-4 rounded-2xl border border-line",
                    "bg-surface p-3.5 text-left text-fg",
                    on && "border-2 border-accent bg-accent-soft p-[13px]",
                  )}
                  onClick={() => onPick(f)}
                >
                  <span
                    className={cn(
                      "flex h-[60px] w-[76px] flex-none items-center justify-center rounded-[10px]",
                      "bg-surface-2 text-muted",
                      on && "text-accent-ink",
                    )}
                  >
                    <FormatGlyph format={f} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold">{FORMAT_FULL[f]}</span>
                      {f === "single" ? <Tag>Default</Tag> : null}
                    </span>
                    <span className="text-body-sm text-muted">{FORMAT_BLURB[f]}</span>
                    <span className="text-xs font-semibold text-muted mobile:hidden">{stat(f)}</span>
                  </span>
                  <span
                    className={cn(
                      "flex size-6 flex-none items-center justify-center rounded-full border-2",
                      "border-line-strong text-transparent",
                      on && "border-accent bg-accent text-on-accent",
                    )}
                  >
                    <Icon name="check" size={14} stroke={3.5} />
                  </span>
                </button>
              );
            })}
          </div>
          <StickyFooter>
            <div className="flex justify-between text-xs text-muted">
              <span>
                {FORMAT_FULL[value]} · {stat(value)}
              </span>
              <span>Random seeding · defaults applied</span>
            </div>
            <Button variant="primary" size="lg" block onClick={onNext}>
              Continue with {FORMAT_FULL[value].toLowerCase()}
              <Icon name="right" size={18} stroke={2.6} />
            </Button>
          </StickyFooter>
        </main>
      </Page>
    </>
  );
}
