import { useState } from "react";
import { copies, type Day, rupees } from "./api";

const day = (date: string) => new Date(`${date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** A round number at or above the best day, so the top line reads cleanly. */
function ceiling(max: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return [1, 2, 2.5, 5, 10].map((n) => n * step).find((n) => n >= max)!;
}

export function SalesChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number>();
  const top = ceiling(Math.max(...days.map((d) => d.revenue)));
  const shown = active === undefined ? undefined : days[active];
  return (
    <figure className="chart">
      <figcaption>
        <span>Sales by day</span>
        <span aria-hidden="true">{shown && `${day(shown.date)}: ${rupees(shown.revenue)}, ${copies(shown.units)}`}</span>
      </figcaption>
      <div className="chart__plot" aria-hidden="true" onPointerLeave={() => setActive(undefined)}>
        <span className="chart__line" style={{ bottom: "100%" }}>
          {rupees(top)}
        </span>
        <span className="chart__line" style={{ bottom: "50%" }}>
          {rupees(top / 2)}
        </span>
        {days.map((d, i) => (
          <span key={d.date} className={i === active ? "bar is-active" : "bar"} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
            <span style={{ height: `${(d.revenue / top) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="chart__axis" aria-hidden="true">
        <span>{day(days[0].date)}</span>
        <span>{day(days[Math.floor(days.length / 2)].date)}</span>
        <span>Today</span>
      </div>
      <details>
        <summary>See the numbers</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className="num">Copies</th>
              <th scope="col" className="num">Sales</th>
            </tr>
          </thead>
          <tbody>
            {days.filter((d) => d.units > 0).reverse().map((d) => (
              <tr key={d.date}>
                <td>{day(d.date)}</td>
                <td className="num">{d.units}</td>
                <td className="num">{rupees(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">Days without a sale are left out.</p>
      </details>
    </figure>
  );
}
