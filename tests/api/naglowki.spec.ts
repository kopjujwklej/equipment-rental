import { test, expect } from "@playwright/test";

// Nagłówki bezpieczeństwa z next.config.ts – SPEC.md §7.
// Sprawdzamy stronę i endpoint API, bo obie ścieżki mają dostawać te same nagłówki.

for (const sciezka of ["/", "/api/sprzet"]) {
  test(`odpowiedź ${sciezka} ma nagłówki bezpieczeństwa`, async ({ request }) => {
    const res = await request.get(sciezka);
    expect(res.status()).toBe(200);

    // Playwright zwraca nazwy nagłówków małymi literami.
    const headers = res.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    // poweredByHeader: false – aplikacja nie zdradza, że działa na Next.js.
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}
