import { useState } from "react";
import Brand from "./Brand";

// A backend címe a .env fájlból: VITE_API_URL=https://...azurewebsites.net (záró perjel, /swagger, /api nélkül)
const API_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

// A backend hibaüzenetét olvashatóvá teszi (a validációs hibák { errors: { mezo: [...] } } formában jönnek)
async function errorText(res) {
    let detail = "";
    try {
        const text = await res.text();
        try {
            const j = JSON.parse(text);
            detail = j.errors
                ? Object.entries(j.errors)
                    .map(([k, v]) => `${k}: ${[].concat(v).join(", ")}`)
                    .join(" · ")
                : j.message ?? j.title ?? j.detail ?? j.error ?? text;
        } catch {
            detail = text;
        }
    } catch {
        /* nincs törzs */
    }
    return `A regisztráció nem sikerült (HTTP ${res.status})${detail ? ": " + String(detail).slice(0, 300) : ""}`;
}

const EMPTY = { firstName: "", lastName: "", email: "", phoneNumber: "", password: "", password2: "" };

export default function Register({ onRegistered, onSwitch }) {
    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const set = (name) => (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }));

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (form.password !== form.password2) {
            setError("A két jelszó nem egyezik.");
            return;
        }

        setBusy(true);
        try {
            const res = await fetch(`${API_URL}/api/Auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                // RegisterDTO: email, password, firstName, lastName, phoneNumber
                body: JSON.stringify({
                    email: form.email,
                    password: form.password,
                    firstName: form.firstName,
                    lastName: form.lastName,
                    phoneNumber: form.phoneNumber,
                }),
            });

            if (!res.ok) {
                setError(await errorText(res));
                return;
            }
            onRegistered(); // → vissza a bejelentkezéshez, sikerüzenettel
        } catch (err) {
            setError(`Nem érem el a szervert: ${err.message}`);
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="login">
            <Brand />
            <form className="login__card" onSubmit={handleSubmit}>
                <h1>Regisztráció</h1>

                <label htmlFor="lastName">Vezetéknév</label>
                <input id="lastName" type="text" autoComplete="family-name" value={form.lastName} onChange={set("lastName")} required />

                <label htmlFor="firstName">Keresztnév</label>
                <input id="firstName" type="text" autoComplete="given-name" value={form.firstName} onChange={set("firstName")} required />

                <label htmlFor="email">E-mail cím</label>
                <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />

                <label htmlFor="phoneNumber">Telefonszám</label>
                <input id="phoneNumber" type="tel" autoComplete="tel" value={form.phoneNumber} onChange={set("phoneNumber")} />

                <label htmlFor="password">Jelszó</label>
                <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} required />

                <label htmlFor="password2">Jelszó újra</label>
                <input id="password2" type="password" autoComplete="new-password" value={form.password2} onChange={set("password2")} required />

                {error && <p className="note note--error" role="alert">{error}</p>}

                <button type="submit" disabled={busy}>
                    {busy ? "Regisztráció…" : "Regisztráció"}
                </button>

                <p className="login__switch">
                    Már van fiókod?{" "}
                    <button type="button" className="link-btn" onClick={onSwitch}>
                        Bejelentkezés
                    </button>
                </p>
            </form>
        </main>
    );
}
