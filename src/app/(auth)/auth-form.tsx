"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FocusEvent, type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { toast } from "@/components/toaster";
import { authClient } from "@/lib/auth-client";
import { homePathFor } from "@/lib/routes";

// Traducimos los CÓDIGOS de error de Better Auth a mensajes nuestros.
// Nunca mostramos error.message tal cual: no lo escribimos nosotros (ver la lección de error.tsx).
const errorMessages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email o contraseña incorrectos", // Genérico a propósito: no revela cuál falló
  USER_ALREADY_EXISTS: "No pudimos crear la cuenta con ese email",
  PASSWORD_TOO_SHORT: "La contraseña debe tener al menos 10 caracteres",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga",
  INVALID_EMAIL: "El email no es válido",
};
const fallbackError = "No pudimos completar la operación. Inténtalo de nuevo.";

const MIN_PASSWORD = 10; // Igual que minPasswordLength en lib/auth.ts

type FieldName = "name" | "email" | "password" | "confirmPassword";
type Errors = Partial<Record<FieldName, string>>;

// VALIDACIÓN EN EL NAVEGADOR. Es solo COMODIDAD: avisa al instante, sin esperar al servidor.
// La validación que PROTEGE sigue en el servidor (Better Auth), porque esta se puede saltar
// enviando la petición a mano. Por eso las reglas son las mismas: no prometemos algo que el
// servidor después rechace.
function validate(values: Record<FieldName, string>, isSignUp: boolean): Errors {
  const errors: Errors = {};
  if (isSignUp && !values.name.trim()) errors.name = "Escribe tu nombre";

  if (!values.email.trim()) errors.email = "Escribe tu email";
  // Regex SENCILLA a propósito: "algo@algo.algo". Las regex "perfectas" de email son enormes y
  // aun así fallan; la prueba real de que un email existe es enviarle un correo.
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Revisa el email, parece incompleto";

  if (!values.password) errors.password = "Escribe tu contraseña";
  else if (isSignUp && values.password.length < MIN_PASSWORD)
    errors.password = `Faltan ${MIN_PASSWORD - values.password.length} caracteres (mínimo ${MIN_PASSWORD})`;

  // CONFIRMAR CONTRASEÑA: es una ayuda contra TYPOS (en un campo de puntos no ves lo que escribes),
  // no una regla de seguridad. Por eso se comprueba solo aquí y "confirmPassword" NO se envía.
  if (isSignUp) {
    if (!values.confirmPassword) errors.confirmPassword = "Repite la contraseña";
    else if (values.confirmPassword !== values.password) errors.confirmPassword = "Las contraseñas no coinciden";
  }
  return errors;
}

function readValues(form: HTMLFormElement): Record<FieldName, string> {
  const data = new FormData(form);
  const get = (name: FieldName) => String(data.get(name) ?? "");
  return { name: get("name"), email: get("email"), password: get("password"), confirmPassword: get("confirmPassword") };
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const isSignUp = mode === "sign-up";
  const [errors, setErrors] = useState<Errors>({});
  // Campos que el usuario ya visitó y abandonó. Solo esos muestran error: marcar en rojo un campo
  // que todavía no tocaste ("¡Escribe tu email!" al abrir la página) es agresivo.
  const [touched, setTouched] = useState<ReadonlySet<FieldName>>(() => new Set());
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Al SALIR de un campo (blur) se valida. El evento burbujea hasta el <form>: un solo manejador.
  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    // El foco también sale de botones y enlaces: solo nos interesan los <input>. instanceof lo
    // comprueba EN EJECUCIÓN (un "as HTMLInputElement" solo calla a TypeScript, no verifica nada).
    if (!(event.target instanceof HTMLInputElement)) return;
    const name = event.target.name as FieldName;
    if (!name) return;
    const nextTouched = new Set(touched).add(name);
    setTouched(nextTouched);
    setErrors(validate(readValues(event.currentTarget), isSignUp));
  }

  // Mientras escribe, solo se REVALIDA si ese campo ya mostraba error: así el mensaje desaparece en
  // cuanto lo corrige (sin esperar al blur), pero no aparece uno nuevo a mitad de escribir.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    setServerError(null);
    const name = (event.target as HTMLInputElement).name as FieldName;
    if (touched.has(name) || (name === "password" && touched.has("confirmPassword"))) {
      setErrors(validate(readValues(event.currentTarget), isSignUp));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readValues(form);

    // Al enviar, TODOS los campos cuentan como tocados: se muestran todos los errores a la vez.
    const allErrors = validate(values, isSignUp);
    setTouched(new Set<FieldName>(["name", "email", "password", "confirmPassword"]));
    setErrors(allErrors);
    const firstInvalid = (Object.keys(allErrors) as FieldName[])[0];
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setServerError(null);
    setPending(true);

    // El cliente llama a /api/auth/*. La validación que importa ocurre en el servidor;
    // aquí solo recogemos el resultado. Fíjate: no enviamos "role". Y si lo enviáramos,
    // el servidor lo ignoraría (input: false en lib/auth.ts).
    const { data, error } = isSignUp
      ? await authClient.signUp.email({ email: values.email.trim(), password: values.password, name: values.name.trim() })
      : await authClient.signIn.email({ email: values.email.trim(), password: values.password });

    if (error) {
      setPending(false);
      setServerError((error.code && errorMessages[error.code]) || fallbackError);
      return;
    }

    // Éxito. pending se queda en TRUE a propósito: entre este momento y la carga de la página
    // siguiente pasan unos instantes, y si el botón volviera a habilitarse, un segundo clic
    // enviaría todo otra vez. La página nueva desmonta este formulario y el spinner se va solo.
    if (isSignUp) toast.success(`¡Bienvenido a SalusVet, ${data.user.name.split(" ")[0]}!`, "Ya puedes registrar a tu mascota.");

    // Elegir a dónde ir según el rol es solo COMODIDAD: cada página vuelve a verificarlo.
    router.push(homePathFor(data.user.role));
    router.refresh(); // Re-renderiza los Server Components, que ahora ven la sesión
  }

  // Error visible de un campo: solo si ya fue tocado.
  const visible = (name: FieldName) => (touched.has(name) && errors[name] ? [errors[name]] : undefined);
  const control = (name: FieldName) => ({
    id: name,
    name,
    className: inputClass(!!visible(name)),
    ...fieldA11y(name, visible(name)),
  });

  return (
    // noValidate: apagamos las burbujas nativas del navegador ("Completa este campo"), que cambian
    // de aspecto en cada navegador y no se pueden traducir ni estilizar. Validamos nosotros.
    <form onSubmit={handleSubmit} onBlur={handleBlur} onChange={handleChange} className="flex flex-col gap-4" noValidate>
      <FormAlert message={serverError} />

      {isSignUp && (
        <Field label="Nombre" htmlFor="name" errors={visible("name")}>
          <input autoComplete="name" placeholder="Ej. Ana Torres" {...control("name")} />
        </Field>
      )}

      <Field label="Email" htmlFor="email" errors={visible("email")}>
        <input type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" {...control("email")} />
      </Field>

      <Field
        label="Contraseña"
        htmlFor="password"
        errors={visible("password")}
        hint={isSignUp ? `Mínimo ${MIN_PASSWORD} caracteres` : undefined}
      >
        <input
          type="password"
          // Ayuda a los gestores de contraseñas a guardar o autocompletar correctamente
          autoComplete={isSignUp ? "new-password" : "current-password"}
          // El placeholder NO reemplaza a la etiqueta (desaparece al escribir): solo da una pista.
          placeholder={isSignUp ? `Mínimo ${MIN_PASSWORD} caracteres` : "Tu contraseña"}
          {...control("password")}
        />
      </Field>

      {isSignUp && (
        <Field label="Confirmar contraseña" htmlFor="confirmPassword" errors={visible("confirmPassword")}>
          <input type="password" autoComplete="new-password" placeholder="Repite la contraseña" {...control("confirmPassword")} />
        </Field>
      )}

      <SubmitButton pending={pending} pendingLabel={isSignUp ? "Creando cuenta…" : "Ingresando…"} className="mt-2 w-full">
        {isSignUp ? "Crear cuenta" : "Iniciar sesión"}
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        {isSignUp ? "¿Ya tienes cuenta? " : "¿Primera vez aquí? "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="link-underline font-medium text-brand">
          {isSignUp ? "Inicia sesión" : "Crea una cuenta"}
        </Link>
      </p>
    </form>
  );
}
