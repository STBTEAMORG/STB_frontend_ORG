import { useState } from "react";
import Brand from "./Brand";
import Login from "./Login";
import Register from "./Register";
import TableSection from "./TableSection";
import "./App.css";

const TOKEN_KEY = "stb_token";

// Mind a 6 adatbázistábla egy helyen. A végpontok a backend Swagger oldaláról vannak.

// a Swaggerben látottra javítani (az endpoint kis- és nagybetű között nem tesz különbséget).
const TABLES = [
    { id: "assets", short: "Eszközök", title: "Eszközök", table: "assets", endpoint: "/api/Assets" },
    { id: "rooms", short: "Termek", title: "Termek", table: "rooms", endpoint: "/api/Rooms" },
    {
        id: "users",
        short: "Felhasználók",
        title: "Felhasználók",
        table: "users",
        endpoint: "/api/Users",
        // Jelszó jellegű oszlopok elrejtése
        hiddenColumns: ["password", "password_hash", "passwordHash"],
    },
    { id: "bookings", short: "Foglalások", title: "Foglalások", table: "bookings", endpoint: "/api/Bookings" },
    { id: "credit-ledger", short: "Kreditnapló", title: "Kreditnapló", table: "credit_ledger", endpoint: "/api/CreditLedger" },
    {
        id: "deleted-records",
        short: "Archívum",
        title: "Törölt rekordok archívuma",
        table: "deleted_records_archive",
        endpoint: "/api/DeletedRecordsArchive",
    },
];

export default function App() {
    // A token a böngészőben marad, így frissítés után is bejelentkezve maradsz
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
    const [view, setView] = useState("login"); // login | register
    const [notice, setNotice] = useState("");

    function handleLogin(newToken) {
        localStorage.setItem(TOKEN_KEY, newToken);
        setNotice("");
        setToken(newToken);
    }

    function handleLogout() {
        localStorage.removeItem(TOKEN_KEY);
        setView("login");
        setToken(null);
    }

    // Nincs token → bejelentkezés vagy regisztráció, feltételes renderelés
    if (!token) {
        if (view === "register") {
            return (
                <Register
                    onRegistered={() => {
                        setNotice("Sikeres regisztráció! Most már bejelentkezhetsz.");

                        setView("login");
                    }}
                    onSwitch={() => setView("login")}
                />
            );
        }
        return (
            <Login
                notice={notice}
                onLogin={handleLogin}
                onSwitch={() => {
                    setNotice("");
                    setView("register");
                }}
            />
        );
    }

    return (
        <>
            <header className="topbar">
                <div className="topbar__inner">
                    <Brand />
                    <nav className="topbar__nav" aria-label="Szekciók">
                        {TABLES.map((t) => (
                            <a key={t.id} href={`#${t.id}`}>
                                {t.short}
                            </a>
                        ))}
                    </nav>
                    <button type="button" className="btn-secondary" onClick={handleLogout}>
                        Kijelentkezés
                    </button>
                </div>
            </header>

            <main className="page">
                <h1>Adatbázis áttekintés</h1>
                <p className="page__lead">Az STB rendszer adatbázistáblái egy helyen.</p>

                {TABLES.map((t) => (
                    <TableSection
                        key={t.id}
                        id={t.id}
                        title={t.title}
                        table={t.table}
                        endpoint={t.endpoint}
                        hiddenColumns={t.hiddenColumns}
                        token={token}
                        onUnauthorized={handleLogout}
                    />
                ))}
            </main>
        </>
    );
}
