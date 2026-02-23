import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['sharp', 'onnxruntime-node'],
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
