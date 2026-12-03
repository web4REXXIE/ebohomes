import { noindexHeaderRules } from './lib/private-routes.mjs'

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        // Safe security headers for every page. No Content-Security-Policy yet: it needs testing against
        // Cloudinary, Supabase, Paystack, map tiles and push before it can be switched on.
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self), payment=(self)' },
        ],
      },
      {
        // The service worker must never be cached, so updates reach people quickly
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      // Stage 19a: private and signed-in pages are kept out of search results. See lib/private-routes.mjs.
      ...noindexHeaderRules(),
    ]
  },
  async redirects() {
    return [
      { source: '/admin/disputes', destination: '/admin/holds#take-offline', permanent: true },
      { source: '/admin/trust', destination: '/admin/verify-landlords', permanent: true },
    ]
  },
}

export default nextConfig
