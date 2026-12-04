"use client";

import Link from "next/link";
import { type FocusEvent, type FormEvent, useState } from "react";
import { Field, FormAlert, SubmitButton, fieldA11y, inputClass } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { toast } from "@/components/toaster";
import { emailError, MIN_PASSWORD, nameError, newPasswordErrors } from "@/domain/credentials";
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

type FieldName = "name" | "email" | "password" | "confirmPassword";
type Errors = Partial<Record<FieldName, string>>;

// Las reglas (email, largo y confirmación de contraseña) viven en domain/credentials.ts: las comparten
// el registro, el inicio de sesión y restablecer contraseña.
function validate(values: Record<FieldName, string>, isSignUp: boolean): Errors {
  const errors: Errors = {};
  const badName = isSignUp ? nameError(values.name) : undefined; // Misma regla que aplica el servidor
  if (badName) errors.name = badName;
  errors.email = emailError(values.email);
  if (isSignUp) {
    Object.assign(errors, newPasswordErrors(values.password, values.confirmPassword));
  } else if (!values.password) {
    // Al INICIAR sesión no exigimos el largo: si la contraseña es incorrecta, lo dirá el servidor.
    errors.password = "Escribe tu contraseña";
  }
  // Quitamos las claves sin error (emailError devuelve undefined si está bien).
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as Errors;
}

function readValues(form: HTMLFormElement): Record<FieldName, string> {
  const data = new FormData(form);
  const get = (name: FieldName) => String(data.get(name) ?? "");
  return { name: get("name"), email: get("email"), password: get("password"), confirmPassword: get("confirmPassword") };
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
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
    if (isSignUp) toast.afterReload(`¡Bienvenido a SalusVet, ${data.user.name.split(" ")[0]}!`, "Ya puedes registrar a tu mascota.");

    // NAVEGACIÓN COMPLETA, no router.push(). El router de Next guarda en el navegador las rutas que
    // fue precargando, y algunas se precargaron SIN sesión (los botones "Agendar cita" de la portada
    // apuntan a /appointments): para ellas guardó "redirige al login". Con router.push esa caché
    // sobrevive y, al hacer clic en "Citas", el usuario volvía al login aunque ya hubiera entrado.
    // Cambiar de identidad = empezar de cero: la página se carga entera y la caché se descarta.
    // Elegir a dónde ir según el rol es solo COMODIDAD: cada página vuelve a verificarlo.
    window.location.assign(homePathFor(data.user.role));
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
        <PasswordInput
          // Ayuda a los gestores de contraseñas a guardar o autocompletar correctamente
          autoComplete={isSignUp ? "new-password" : "current-password"}
          // El placeholder NO reemplaza a la etiqueta (desaparece al escribir): solo da una pista.
          placeholder={isSignUp ? `Mínimo ${MIN_PASSWORD} caracteres` : "Tu contraseña"}
          {...control("password")}
        />
      </Field>

      {/* Fuera del <label> a propósito: un enlace dentro de una etiqueta hace que tocar el texto
          "Contraseña" también lo active. Va justo debajo del campo, donde se busca. */}
      {!isSignUp && (
        <Link href="/forgot-password" className="link-underline -mt-2 self-end text-sm text-brand">
          ¿Olvidaste tu contraseña?
        </Link>
      )}

      {isSignUp && (
        <Field label="Confirmar contraseña" htmlFor="confirmPassword" errors={visible("confirmPassword")}>
          <PasswordInput autoComplete="new-password" placeholder="Repite la contraseña" {...control("confirmPassword")} />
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
