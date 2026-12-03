// Nombre de la cookie que recuerda si la barra lateral está colapsada.
// Vive en su PROPIO archivo, sin "use client", porque la usan los dos lados:
//   · sidebar.tsx (cliente) la ESCRIBE al colapsar.
//   · layout.tsx (servidor) la LEE para pintar la barra bien desde el primer instante.
// Si estuviera en sidebar.tsx, el servidor no recibiría el texto "sidebar": al importar algo que
// no es un componente desde un módulo "use client", llega una referencia de cliente, no el valor.
export const SIDEBAR_COOKIE = "sidebar";
