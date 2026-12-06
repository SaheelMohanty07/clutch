import { Icon } from "@/components/Icon";

export interface CutRowItem {
  id: string;
  name: string;
  detail: string;
  dropped: boolean;
}

export interface MarksRiskItem {
  id: string;
  label: string;
  value: string;
}

export function TradeOffCheck({
  hasCuts,
  title,
  emptyMessage,
  rows,
  moreCount,
  marksRiskRows,
}: {
  hasCuts: boolean;
  title: string;
  emptyMessage: string;
  rows: CutRowItem[];
  moreCount: number;
  marksRiskRows: MarksRiskItem[];
}) {
  return (
    <section className={`panel sacrifice-panel ${hasCuts ? "active" : ""}`}>
      <div className="sacrifice-title">
        <span>
          <Icon name="bolt" />
        </span>
        <div>
          <p className="eyebrow">TRADE-OFF CHECK</p>
          <h3>{title}</h3>
        </div>
      </div>

      {hasCuts ? (
        <>
          {rows.map((row) => (
            <div
              className={`cut-row ${row.dropped ? "dropped" : ""}`.trim()}
              key={row.id}
            >
              <span>{row.name}</span>
              <strong>{row.detail}</strong>
            </div>
          ))}
          {moreCount > 0 && (
            <div className="cut-row">
              <span>+{moreCount} more</span>
              <strong />
            </div>
          )}
          {marksRiskRows.map((row) => (
            <div className="marks-risk" key={row.id}>
              <span>{row.label}</span>
              <strong>{row.value}</strong>
            </div>
          ))}
        </>
      ) : (
        <p>{emptyMessage}</p>
      )}
    </section>
  );
}
