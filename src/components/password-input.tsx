"use client";

import { type InputHTMLAttributes, useState } from "react";

// CAMPO DE CONTRASEÑA CON "OJO": un botón dentro del campo alterna entre ver y ocultar lo escrito.
// En el móvil es fácil equivocarse con una letra: verla antes de enviar ahorra un "contraseña
// incorrecta" (o una cuenta creada con una contraseña que no es la que creías).
//
// Recibe los mismos props que un <input> (id, name, autoComplete, className, aria-*...), menos
// `type`: ese lo decide el ojo.
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {/* pr-11: deja sitio a la derecha para que el texto no quede debajo del botón. */}
      <input {...props} type={visible ? "text" : "password"} className={`${className} pr-11`} />
      <button
        type="button" // Sin esto, dentro de un <form> el botón ENVIARÍA el formulario
        onClick={() => setVisible((v) => !v)}
        // La etiqueta dice lo que HARÁ el botón: un lector de pantalla anuncia "Mostrar contraseña".
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        // aria-controls une el botón con su campo (útil cuando hay dos: contraseña y confirmación).
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="size-5"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {/* Ojo TACHADO mientras la contraseña se ve: el ícono muestra lo que pasará al tocarlo. */}
          {visible && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}
