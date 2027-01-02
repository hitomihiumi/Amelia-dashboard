/** @type {import('next').NextConfig} */
import withMDX from "@next/mdx";

const withMDXConfig = withMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

/**
 * The policy names only what cannot break a page: nobody may put the site in a frame (a hidden
 * dashboard under somebody else's buttons), change the base of its links, embed plugins or send its
 * forms elsewhere.
 */
const contentPolicy = {
  key: "Content-Security-Policy",
  value:
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://discord.com",
};

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig = {
  poweredByHeader: false,
  // AGENTS.md is written by hand: stop `next dev` from adding its own blocks to it.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Not for the API: headers set here replace those of a route, and the routes that serve
      // pictures set a stricter policy of their own.
      { source: "/((?!api/).*)", headers: [contentPolicy] },
    ];
  },
  allowedDevOrigins: ["192.168.88.200"],
  sassOptions: {
    compiler: "modern",
    silenceDeprecations: ["legacy-js-api"],
  },
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  transpilePackages: ["next-mdx-remote"],
  images: {
    qualities: [75, 90, 100],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "media.discordapp.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images-ext-1.discordapp.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images-ext-2.discordapp.net",
        pathname: "/**",
      },
    ],
  },
};

export default withMDXConfig(nextConfig);
