/** @type {import('next').NextConfig} */
const basePath = process.env.BASE_PATH || '';

const nextConfig = {
  basePath,
  output: 'export',          // static export: deploy anywhere (Vercel, Netlify, GitHub Pages)
  reactStrictMode: true,
  images: { unoptimized: true },
  transpilePackages: ['three'],
};
export default nextConfig;
