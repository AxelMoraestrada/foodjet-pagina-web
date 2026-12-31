import { useEffect, useRef, useState } from "react";
import type { Session } from "./Auth";

export function GoogleButton({ onLogin }: { onLogin: (s: Session) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const accepted = useRef(false);
  const [clientId, setClientId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/config").then((r) => r.json()).then((c) => setClientId(c.googleClientId)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!clientId) return;
    const render = () => {
      const google = (window as any).google;
      if (!google || !box.current) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }: { credential: string }) => {
          setError("");
          try {
            const response = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential, accept: accepted.current }),
            });
            const data = await response.json();
            if (!response.ok) return setError(data.message);
            onLogin(data);
          } catch {
            setError("No se pudo conectar con Google. Inténtalo de nuevo.");
          }
        },
      });
      google.accounts.id.renderButton(box.current, { text: "continue_with", width: 320, locale: "es" });
    };
    // El script de Google solo se carga al abrir la ventana de acceso
    if ((window as any).google) return render();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = render;
    document.head.appendChild(script);
    return () => { script.onload = null; };
  }, [clientId]);

  if (!clientId) return null;
  return (
    <div className="google">
      <small>o</small>
      <div ref={box} />
      <label className="option">
        <input type="checkbox" onChange={(e) => (accepted.current = e.target.checked)} />
        <span>Si es mi primera vez, acepto los Términos y la Política de Privacidad.</span>
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}