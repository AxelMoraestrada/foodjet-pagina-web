import { GoogleButton } from "./GoogleButton";
import { useState, type FormEvent } from "react";

export type Session = { token: string; user: { id: number; name: string; role: "user" | "admin" } };

export function Auth({ onLogin, onClose }: { onLogin: (s: Session) => void; onClose: () => void }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch(`/api/auth/${register ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.message);
      onLogin(data);
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo en unos minutos.");
    }
  }

  return (
    <div className="overlay">
      <aside aria-label="Cuenta">
        <button className="close" onClick={onClose}>Cerrar</button>
        <h2>{register ? "Crear cuenta" : "Iniciar sesión"}</h2>

        <form onSubmit={submit}>
          {register && <label>Nombre<input name="name" autoComplete="name" required /></label>}
          <label>Correo<input name="email" type="email" autoComplete="email" required /></label>
          <label>Contraseña<input name="password" type="password" minLength={8} autoComplete={register ? "new-password" : "current-password"} required /></label>
          {register && (
            <label className="option">
              <input type="checkbox" name="accept" required />
              <span>Acepto los Términos y Condiciones y autorizo el tratamiento de mis datos según la Política de Privacidad.</span>
            </label>
          )}
          {register && <small>Puedes leer ambos documentos al final de la página (cierra esta ventana).</small>}
          {error && <p role="alert">{error}</p>}
          <button className="primary">{register ? "Crear cuenta" : "Entrar"}</button>
          <button type="button" onClick={() => { setRegister(!register); setError(""); }}>
            {register ? "Ya tengo cuenta" : "Crear una cuenta"}
          </button>
        </form>

        <GoogleButton onLogin={onLogin} />
      </aside>
    </div>
  );
}