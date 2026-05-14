/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.mindsetmingle.com',
          },
        ],
        destination: 'https://mindsetmingle.com/:path*',
        permanent: true,
      },
    ];
  },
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
        pathname: '/**',
      },
    ],
  },
};

module.exports = nextConfig;
