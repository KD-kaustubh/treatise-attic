import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, type Ledger as LedgerData, type Movement, rupees, useApi } from "../api";
import { Problem } from "../parts";
import { useShop } from "../shop";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default function Ledger() {
  const { version, changed } = useShop();
  const { data, error, retry } = useApi<LedgerData>("/owner/movements", version);
  const [older, setOlder] = useState<LedgerData>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ApiError>();
  useEffect(() => setOlder(undefined), [data]);

  if (error) return <Problem error={error} retry={retry} />;
  if (!data) return <p role="status">Turning to the last page</p>;
  const rows: Movement[] = [...data.movements, ...(older?.movements ?? [])];
  const more = (older ?? data).more;

  return (
    <>
      <h1>Ledger</h1>
      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Book</th>
            <th scope="col">Entry</th>
            <th scope="col" className="num">Money in</th>
            <th scope="col" className="num">Money out</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id}>
              <td className="ledger__date">{when(m.created_at)}</td>
              <td>
                <Link to={`/books/${m.isbn}`}>{m.title}</Link>
              </td>
              <td>
                {m.kind === "sale" ? "Sold" : "Bought"} {m.qty}
              </td>
              <td className="num in">{m.kind === "sale" && rupees(m.qty * m.unit_price)}</td>
              <td className="num out">{m.kind === "purchase" && rupees(m.qty * m.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {problem && <Problem error={problem} />}
      {more && (
        <button
          className="btn btn--quiet"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setProblem(undefined);
            try {
              const next = await api<LedgerData>(`/owner/movements?before=${rows.at(-1)!.id}`);
              setOlder({ movements: [...(older?.movements ?? []), ...next.movements], more: next.more });
            } catch (e) {
              setProblem(e as ApiError);
              if ((e as ApiError).status === 401) changed();
            }
            setBusy(false);
          }}
        >
          {busy ? "Turning back" : "Show older entries"}
        </button>
      )}
    </>
  );
}
