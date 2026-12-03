import { useEffect, useState } from "react";

// A backend címe a .env fájlból: VITE_API_URL=https://...azurewebsites.net
const API_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

// Egy cella értékének olvasható szöveggé alakítása
function formatCell(value) {
  if (value === null || value === undefined) return "–";
  if (typeof value === "boolean") return value ? "igen" : "nem";
  if (typeof value === "string" && ISO_DATE.test(value)) {
    const d = new Date(value);
    if (!isNaN(d)) return d.toLocaleString("hu-HU", { dateStyle: "short", timeStyle: "short" });
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// "firstName" → "First name", "credit_ledger_id" → "Credit ledger id"
function label(key) {
  const text = key.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Egy adatbázistábla adatait tölti le és jeleníti meg külön szekcióban.
export default function TableSection({ id, title, table, endpoint, hiddenColumns = [], token, onUnauthorized }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ok | missing | error
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        setStatus("loading");
        const res = await fetch(`${API_URL}${endpoint}`, {
          signal: controller.signal,
          headers: token ? { Authorization: "Bearer " + token } : {},
        });
        console.log("Lekért cím:", `${API_URL}${endpoint}`, "→ státusz:", res.status);

        if (res.status === 401) {
          onUnauthorized?.(); // lejárt vagy érvénytelen token → vissza a bejelentkezéshez
          return;
        }
        if (res.status === 404) {
          setStatus("missing"); // ehhez a táblához még nincs végpont a backendben
          return;
        }
        if (res.status === 403) throw new Error("nincs jogosultságod ehhez az adathoz (403)");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const json = await res.json();
        setRows(Array.isArray(json) ? json : json.data ?? []);
        setStatus("ok");
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message);
        setStatus("error");
      }
    }

    load();
    return () => controller.abort();
  }, [endpoint, token]); //

  const columns =
      rows.length > 0 ? Object.keys(rows[0]).filter((c) => !hiddenColumns.includes(c)) : [];

  return (
      <section className="card" id={id}>
        <header className="card__head">
          <h2>{title}</h2>
          <span className="card__table">{table}</span>
          {status === "ok" && <span className="card__count">{rows.length} sor</span>}
        </header>

        {status === "loading" && <p className="note">Adatok betöltése…</p>}

        {status === "missing" && (
            <p className="note">
              Ehhez a táblához még nincs elérhető végpont a backendben ({endpoint}).
            </p>
        )}

        {status === "error" && (
            <p className="note note--error">
              Nem sikerült betölteni: {error}
            </p>
        )}

        {status === "ok" && rows.length === 0 && <p className="note">Ebben a táblában még nincs adat.</p>}

        {status === "ok" && rows.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                <tr>
                  {columns.map((col) => (
                      <th key={col}>{label(col)}</th>
                  ))}
                </tr>
                </thead>
                <tbody>
                {rows.map((row, i) => (
                    <tr key={row.id ?? i}>
                      {columns.map((col) => (
                          <td key={col}>{formatCell(row[col])}</td>
                      ))}
                    </tr>
                ))}
                </tbody>
              </table>
            </div>
        )}
      </section>
  );
}
