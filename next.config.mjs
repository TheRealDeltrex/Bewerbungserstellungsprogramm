/** @type {import('next').NextConfig} */
const nextConfig = {
  // Die Seiten sind Druckerzeugnisse: kein Bild-Optimierer dazwischen, sonst
  // landet im PDF etwas anderes als in der Vorschau.
  images: { unoptimized: true },

  experimental: {
    // Bilder kommen über Server-Aktionen herein. Die Voreinstellung von 1 MB
    // reicht für ein Bewerbungsfoto nicht — ein Foto aus dem Fotostudio hat
    // schnell mehrere Megabyte, und heruntergerechnet wird bewusst nicht.
    serverActions: { bodySizeLimit: "30mb" },
  },
};

export default nextConfig;
