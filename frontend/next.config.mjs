/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["localhost", "timret-media.s3.amazonaws.com"],
    formats: ["image/webp"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
  poweredByHeader: false,
};

export default nextConfig;
