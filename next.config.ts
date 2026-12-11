import type { NextConfig } from "next";

// Nagłówki bezpieczeństwa wysyłane z każdą odpowiedzią (strony i API).
// Konfiguracja headers(): https://nextjs.org/docs/app/api-reference/config/next-config-js/headers
// Opis nagłówków: https://owasp.org/www-project-secure-headers/
const securityHeaders = [
  // Przeglądarka nie „zgaduje” typu pliku (MIME sniffing) – np. nie wykona tekstu jako skryptu.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Strony nie da się osadzić w <iframe> na cudzej witrynie (ochrona przed clickjackingiem).
  // Starszy nagłówek – dla przeglądarek, które nie znają frame-ancestors z CSP niżej.
  { key: "X-Frame-Options", value: "DENY" },
  // Przy przejściu na inną domenę wysyłamy tylko adres strony głównej, bez ścieżki i parametrów
  // (w URL są np. frazy wyszukiwania).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Aplikacja nie korzysta z kamery, mikrofonu ani lokalizacji – wyłączamy je całkowicie.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Ograniczona CSP: zakaz osadzania w ramkach, zmiany <base>, wysyłania formularzy na obce adresy
  // i wtyczek (<object>). Celowo BEZ script-src: Next.js wstawia skrypty inline, więc pełna CSP
  // wymagałaby nonce generowanego w proxy.ts dla każdego żądania (i rezygnacji ze stron statycznych).
  // https://nextjs.org/docs/app/guides/content-security-policy
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
];

const nextConfig: NextConfig = {
  // better-sqlite3 to natywny moduł Node.js – nie może być bundlowany, ładujemy go z node_modules.
  serverExternalPackages: ["better-sqlite3"],

  // Tryb "standalone": build zawiera minimalny serwer (server.js) i tylko potrzebne pliki z node_modules –
  // obraz Dockera jest dzięki temu kilka razy mniejszy. Włączany tylko w Dockerfile (BUILD_STANDALONE=1),
  // bo przy nim `next start` (lokalnie, w testach i CI) wypisuje ostrzeżenie, że należy używać server.js.
  // https://nextjs.org/docs/app/api-reference/config/next-config-js/output
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,

  // Bez nagłówka „X-Powered-By: Next.js” – nie zdradzamy, na czym działa aplikacja.
  poweredByHeader: false,

  async headers() {
    // "/:path*" = każda ścieżka, także "/" i /api/...
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
