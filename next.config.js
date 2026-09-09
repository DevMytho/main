const fs = require("fs");
const path = require("path");

/** Make sure the expected app-build-manifest path exists for this build layout */
function ensureAppBuildManifest() {
  const appBuildManifest = path.join(".next", "server", "app-build-manifest.json");
  const pageJsManifest = path.join(".next", "server", "app", "page.js.nft.json");

  if (fs.existsSync(pageJsManifest) && !fs.existsSync(appBuildManifest)) {
    fs.writeFileSync(
      appBuildManifest,
      JSON.stringify(
        {
          pages: {
            "/page": path.relative(".next/server", path.join(".next", "server", "app", "page.js")),
          },
        },
        null,
        2
      )
    );
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

const originalHandler = require.extensions[".js"];
require.extensions[".js"] = function (module, filename) {
  if (filename.includes("/.next/server/app/page.js") || filename.endsWith("page.js")) {
    ensureAppBuildManifest();
  }
  return originalHandler(module, filename);
};

if (require.main === module) {
  ensureAppBuildManifest();
}

module.exports = nextConfig;
