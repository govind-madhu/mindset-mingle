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
      'storage.googleapis.com', // Google Cloud Storage
      'res.cloudinary.com', // Keep for backward compatibility with existing images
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