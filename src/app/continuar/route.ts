import { type NextRequest, NextResponse } from "next/server";
import { homePathFor } from "@/lib/routes";
import { getOptionalUser } from "@/server/auth/session";

// A DÓNDE IR DESPUÉS DE GOOGLE. Al pedirle a Google que nos devuelva, todavía no sabemos el rol de
// la persona (puede ser un usuario nuevo), así que volvemos aquí y decidimos con la sesión ya creada:
// el veterinario a su panel, el dueño a sus mascotas. Sin sesión (algo falló), al login.
export async function GET(request: NextRequest) {
  const user = await getOptionalUser();
  return NextResponse.redirect(new URL(user ? homePathFor(user.role) : "/sign-in", request.url));
}
