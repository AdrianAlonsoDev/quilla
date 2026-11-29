"use client";
import { useState } from "react";
import { createAuthClient } from "better-auth/react";
import Link from "next/link";
const authClient = createAuthClient();
export function AuthForm({
  register = false,
  demo,
  journey,
}: {
  register?: boolean;
  demo?: string;
  journey?: string;
}) {
  const [email, setEmail] = useState(
    !register && demo
      ? demo === "team"
        ? "team@quilla.test"
        : "mira@quilla.test"
      : "",
  );
  const [password, setPassword] = useState(
    !register && demo ? "SetSail2026!" : "",
  );
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <div className="stack">
      {!register && (
        <div className="demo-picker">
          <p className="eyebrow">
            Entrar con una cuenta del negocio de ejemplo
          </p>
          <div className="row">
            <button
              type="button"
              className="button secondary small"
              aria-pressed={email === "team@quilla.test"}
              onClick={() => {
                setEmail("team@quilla.test");
                setPassword("SetSail2026!");
              }}
            >
              Entrar como administrador
            </button>
            <button
              type="button"
              className="button secondary small"
              aria-pressed={email === "mira@quilla.test"}
              onClick={() => {
                setEmail("mira@quilla.test");
                setPassword("SetSail2026!");
              }}
            >
              Entrar como cliente
            </button>
          </div>
          <p className="muted">
            {(email ? email === "team@quilla.test" : demo === "team")
              ? "Atiende lo pendiente, activa lo contratado y responde a tus clientes."
              : "Contrata paso a paso, consulta lo contratado y escribe al equipo."}
          </p>
        </div>
      )}
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          setError("");
          const data = new FormData(e.currentTarget);
          try {
            const result = register
              ? await authClient.signUp.email({
                  email,
                  password,
                  name: String(data.get("name")),
                })
              : await authClient.signIn.email({ email, password });
            if (result.error) {
              setError(
                result.error.status === 429
                  ? "Demasiados intentos. Espera un momento y vuelve a intentarlo."
                  : register
                    ? "No se ha podido crear la cuenta. Comprueba los datos; si ya tienes cuenta, inicia sesión."
                    : "No se ha podido iniciar sesión. Comprueba tu correo y contraseña.",
              );
              setPending(false);
            } else
              window.location.assign(
                register
                  ? "/portal"
                  : email !== "team@quilla.test" &&
                      ["bicycle", "maritime"].includes(journey ?? "")
                    ? `/portal/new?product=${journey}`
                    : "/desk",
              );
          } catch {
            setError(
              "No se pudo contactar con el servidor. Inténtalo otra vez.",
            );
            setPending(false);
          }
        }}
      >
        {register && (
          <label className="field">
            Tu nombre
            <input name="name" required maxLength={80} autoComplete="name" />
          </label>
        )}
        <label className="field">
          Correo electrónico
          <input
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="field">
          Contraseña
          <input
            type="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={10}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {register && (
          <p className="muted">
            Al menos 10 caracteres. Las nuevas cuentas acceden como clientes.
          </p>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={pending}>
          {pending ? "Un momento…" : register ? "Crear cuenta" : "Entrar"}
        </button>
      </form>
      <p className="muted">
        {register
          ? "¿Ya tienes una cuenta?"
          : "¿Quieres crear tu propia cuenta de prueba?"}{" "}
        <Link className="text-link" href={register ? "/login" : "/register"}>
          {register ? "Iniciar sesión" : "Crear cuenta"}
        </Link>
      </p>
    </div>
  );
}
export function SignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="stack">
      <button
        className="button secondary"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError("");
          try {
            const result = await authClient.signOut();
            if (result.error) throw new Error("No se pudo cerrar sesión");
            window.location.assign("/login");
          } catch {
            setError("No se pudo cerrar sesión. Inténtalo de nuevo.");
          } finally {
            setPending(false);
          }
        }}
      >
        Cerrar sesión
      </button>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
    </div>
  );
}
