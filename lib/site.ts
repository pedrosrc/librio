export const siteName = "Librio";

export const siteTagline = "Leitura calma e sem distrações para os seus PDFs";

export const siteDescription =
  "Transforme livros em PDF numa leitura confortável e personalizável. Tudo é processado no seu navegador: seus livros nunca saem do seu dispositivo.";

export const siteThemeColors = {
  light: "#f7f5f0",
  dark: "#171815",
  brand: "#6f7758",
} as const;

function resolveSiteUrl() {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);

  return new URL(configuredUrl || "http://localhost:3000");
}

export const siteUrl = resolveSiteUrl();
