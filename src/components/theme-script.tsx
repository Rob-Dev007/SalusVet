// Script BLOQUEANTE que se ejecuta en <head>, ANTES de que el navegador pinte la página.
// Prepara dos cosas que, si esperaran a React, se verían "saltar": el tema y la barra colapsada.
//
// ¿Por qué no un useEffect? Porque useEffect corre DESPUÉS del primer pintado: el usuario que
// eligió oscuro vería un destello blanco en cada carga (el famoso "flash of unstyled theme").
//
// ¿Por qué no una cookie leída en el servidor? Porque leer cookies en el layout raíz vuelve
// dinámica TODA la app y perdemos el prerenderizado estático de cacheComponents.
//
// Es un string fijo, sin datos del usuario: no hay riesgo de inyección (XSS).
import { SIDEBAR_COOKIE } from "@/lib/sidebar-cookie";

export const THEME_STORAGE_KEY = "salusvet-theme";

const script = `(function () {
  try {
    var choice = localStorage.getItem("${THEME_STORAGE_KEY}");
    var dark = choice === "dark" ||
      (choice !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (e) {
    document.documentElement.dataset.theme = "light";
  }
  // Barra lateral colapsada (zona privada): el esqueleto y el margen del contenido la respetan
  // desde el primer pintado, sin esperar a que llegue la barra real.
  if (/(?:^|; )${SIDEBAR_COOKIE}=collapsed(?:;|$)/.test(document.cookie)) {
    document.documentElement.dataset.sidebar = "collapsed";
  }
})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
