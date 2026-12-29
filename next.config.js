/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['scontent-fitm1-1.xx.fbcdn.net', 'scontent-iad3-1.xx.fbcdn.net', 'scontent-iad3-2.xx.fbcdn.net'],// Facebook
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
        ]
      }
    ]
  },
}

module.exports = nextConfig
