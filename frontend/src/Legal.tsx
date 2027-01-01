import { useState } from "react";

// Completa estos datos antes de operar con clientes reales
const owner = "[Axel Alfredo Mora Estrada]";
const ruc = "[No Aplica]";
const address = "[LIMA, PERÚ]";
const email = "[moraaxel16ing@gmail.com]";

export const docs = {
  terms: {
    title: "Términos y Condiciones de Uso",
    sections: [
      ["Quiénes somos", `FoodJet es operado por ${owner}, RUC ${ruc}, con domicilio en ${address}. Contacto: ${email}.`],
      ["Servicio", "Permite pedir comida a domicilio en las zonas de Lima que atendamos. Este sitio es un proyecto en desarrollo."],
      ["Cuenta", "Debes ser mayor de 18 años, dar datos verdaderos y cuidar tu contraseña."],
      ["Precios y pago", "Los precios están en soles. El delivery cuesta S/ 5.00 y se muestra antes de confirmar. Puedes pagar al recibir o en línea con Mercado Pago o Stripe (actualmente en modo de prueba)."],
      ["Cambios y cancelaciones", `Para cancelar, escribe a ${email} antes de que el pedido pase a preparación. Si llega incompleto, errado o en mal estado, avísanos para reponerlo o devolver lo pagado. Esto no limita tus derechos como consumidor (Ley N.° 29571).`],
      ["Alergias", "Consulta los ingredientes antes de pedir si tienes alergias."],
      ["Uso permitido", "No puedes hacer pedidos falsos, suplantar a otra persona ni intentar vulnerar el sistema."],
      ["Ley aplicable", "Se aplican las leyes del Perú."],
    ],
  },
  privacy: {
    title: "Política de Privacidad",
    sections: [
      ["Responsable", `${owner}, RUC ${ruc}, ${address}. Contacto: ${email}. Aplicamos la Ley N.° 29733 y su Reglamento (D.S. 016-2024-JUS).`],
      ["Datos que tratamos", "Nombre, correo, contraseña (guardada cifrada con hash), celular, dirección, referencia e historial de pedidos."],
      ["Inicio con Google", "Si entras con Google, recibimos tu nombre, correo e identificador de cuenta. No recibimos tu contraseña de Google."],
      ["Finalidad", "Gestionar tu cuenta, preparar y entregar pedidos, y atender consultas. No usamos tus datos para publicidad."],
      ["Obligatoriedad", "Los datos marcados como obligatorios son necesarios: sin ellos no podemos crear la cuenta ni entregar el pedido."],
      ["Conservación", "Mientras tu cuenta esté activa y, después, el tiempo que exijan las obligaciones legales."],
      ["Destinatarios y terceros", "No vendemos tus datos. Si pagas en línea, los datos de pago se ingresan en Mercado Pago o Stripe; FoodJet no recibe tu tarjeta. Las fuentes (Google Fonts) y algunas imágenes se cargan desde servidores externos, que pueden estar fuera del Perú y reciben tu dirección IP."],
      ["Tus derechos", `Puedes pedir información, acceso, rectificación, cancelación u oposición, y revocar tu consentimiento, escribiendo a ${email} con tu nombre y solicitud. Responderemos en los plazos legales. También puedes reclamar ante la Autoridad Nacional de Protección de Datos Personales (MINJUSDH).`],
    ],
  },
  cookies: {
    title: "Política de Cookies",
    sections: [
      ["Qué usamos", "FoodJet no instala cookies propias de publicidad ni de analítica."],
      ["Almacenamiento del navegador", "Guardamos tu carrito (localStorage), tu sesión mientras la pestaña esté abierta (sessionStorage) y que cerraste este aviso (localStorage). Son necesarios para que la web funcione."],
      ["Terceros", "El botón de Google carga un servicio de Google que puede usar sus propias cookies, según la política de privacidad de Google."],
      ["Cómo borrarlo", "Desde la configuración de tu navegador, borrando los datos de este sitio."],
      ["Cambios", "Si agregamos analítica, publicidad o inicio de sesión de terceros, actualizaremos esta política y pediremos tu permiso cuando corresponda."],
    ],
  },
};

export function LegalFooter() {
  const [open, setOpen] = useState<keyof typeof docs | null>(null);
  const [notice, setNotice] = useState(() => !localStorage.getItem("notice"));
  return (
    <>
      <footer className="legal">
        {(Object.keys(docs) as (keyof typeof docs)[]).map((k) => (
          <button key={k} onClick={() => setOpen(k)}>{docs[k].title}</button>
        ))}
      </footer>
      {notice && (
        <div className="notice">
          <span>Guardamos tu carrito y sesión en este navegador para que la web funcione. Sin cookies de publicidad.</span>
          <button onClick={() => setOpen("cookies")}>Saber más</button>
          <button onClick={() => { localStorage.setItem("notice", "1"); setNotice(false); }}>Entendido</button>
        </div>
      )}
      {open && (
        <div className="overlay legal-view">
          <aside aria-label={docs[open].title}>
            <button className="close" onClick={() => setOpen(null)}>Cerrar</button>
            <h2>{docs[open].title}</h2>
            <small>Última actualización: 30/12/2026</small>
            {docs[open].sections.map(([title, body]) => <section key={title}><h3>{title}</h3><p>{body}</p></section>)}
          </aside>
        </div>
      )}
    </>
  );
}
