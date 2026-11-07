import type { ScheduleConfig } from "../../model/types.ts";
import { Field, Input, Panel, panelHead } from "../kit";
import { SettingSwitch } from "./controls";

interface Props {
  schedule: ScheduleConfig;
  onChange: (s: ScheduleConfig) => void;
}

export function SchedulePanel({ schedule, onChange }: Props) {
  const set = (c: Partial<ScheduleConfig>) => onChange({ ...schedule, ...c });
  return (
    <Panel as="section" aria-labelledby="sch-h">
      <div className={panelHead}>
        <span id="sch-h">Schedule</span>
        <span className="text-xs font-semibold text-muted">Optional</span>
      </div>
      <SettingSwitch
        on={schedule.enabled}
        onChange={(enabled) => set({ enabled })}
        title="Plan times and pitches"
        help="Adds a Schedule tab with a time and pitch for every match"
      />
      {schedule.enabled ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
          <Field>
            Pitches
            <Input
              center
              type="number"
              min={1}
              max={8}
              value={schedule.pitches}
              onChange={(e) => set({ pitches: Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 1)) })}
            />
          </Field>
          <Field>
            First match
            <Input
              center
              type="time"
              value={schedule.start}
              onChange={(e) => set({ start: e.target.value || "10:00" })}
            />
          </Field>
          <Field>
            Minutes per slot
            <Input
              center
              type="number"
              min={5}
              step={5}
              value={schedule.slotMin}
              onChange={(e) => set({ slotMin: Math.max(5, parseInt(e.target.value, 10) || 45) })}
            />
          </Field>
        </div>
      ) : null}
    </Panel>
  );
}
