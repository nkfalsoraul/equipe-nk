/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    // AVISO: Isso permite builds de produção mesmo se houver erros de tipo.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;