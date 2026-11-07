import { Icon } from "../Icon";
import { eyebrow, Option, Panel, Tag } from "../kit";
import type { QuickFix } from "./quickFixes";

interface Props {
  title: string;
  detail: string;
  fixes: QuickFix[];
}

/** Explains why the tournament can't be built and offers one-click fixes. */
export function ProblemPanel({ title, detail, fixes }: Props) {
  return (
    <Panel as="section" role="alert" className="border-danger bg-danger-soft">
      <div className="flex items-center gap-2.5">
        <Tag tone="danger">Can’t build</Tag>
        <b>{title}</b>
      </div>
      <span>{detail}</span>
      {fixes.length ? (
        <div className="flex flex-col gap-2">
          <span className={eyebrow}>Quick fixes</span>
          {fixes.map((fix) => (
            <Option key={fix.title} onClick={fix.run}>
              <span>
                <b>{fix.title}</b>
                {fix.recommended ? (
                  <Tag tone="accent" className="ml-2">
                    Recommended
                  </Tag>
                ) : null}
                <br />
                <span className="text-xs text-muted">{fix.detail}</span>
              </span>
              <Icon name="right" size={16} />
            </Option>
          ))}
        </div>
      ) : null}
    </Panel>
  );
}
