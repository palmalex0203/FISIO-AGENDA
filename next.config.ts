import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Le pagine già viste restano in memoria sul telefono per un po':
    // tornare su una scheda è istantaneo. Ogni salvataggio le rinfresca comunque subito.
    staleTimes: {
      dynamic: 60,
      static: 120,
    },
  },
};

export default nextConfig;
