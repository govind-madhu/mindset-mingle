/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
  images: {
    domains: [
      'www.creativetravelguide.com',
      'media.istockphoto.com',
      'source.unsplash.com',
      'images.unsplash.com',
      'via.placeholder.com',
      'sheencotraveldmc.com',
      'res.cloudinary.com',
      'storage.googleapis.com',
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'source.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
        pathname: '/mindset-mingle-uploads/**',
      },
    ],
  },
};

module.exports = nextConfig; 