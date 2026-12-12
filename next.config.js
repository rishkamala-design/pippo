// In development, /api calls are forwarded to the FastAPI server on port 8000.
module.exports = {
  reactStrictMode: true,
  turbopack: { root: __dirname },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
      ],
    }];
  },
  async rewrites() {
    return process.env.NODE_ENV === "production" ? [] : [{ source: "/api/:path*", destination: "http://127.0.0.1:8000/api/:path*" }];
  },
};
