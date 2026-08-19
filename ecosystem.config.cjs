const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

// Candidate environment files in order of priority (first takes precedence)
const candidateEnvPaths = [
  path.join(__dirname, ".env.production"),
  path.join(__dirname, ".env"),
  path.join(__dirname, "apps/api/.env.production"),
  path.join(__dirname, "apps/api/.env"),
  path.join(__dirname, "apps/web/.env.production"),
  path.join(__dirname, "apps/web/.env")
];

let parsedEnv = {};
// Read in reverse order so higher priority files overwrite lower priority
for (let i = candidateEnvPaths.length - 1; i >= 0; i--) {
  const envPath = candidateEnvPaths[i];
  if (fs.existsSync(envPath)) {
    const res = dotenv.config({ path: envPath }).parsed || {};
    parsedEnv = { ...parsedEnv, ...res };
  }
}

module.exports = {
  apps: [
    // -------------------------------------------------------------------------
    // Backend Express API Process
    // -------------------------------------------------------------------------
    {
      name: "ocs-api",
      cwd: path.join(__dirname, "apps/api"),
      script: "dist/server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 4000,
        ...parsedEnv
      },
      error_file: path.join(__dirname, "logs/api-error.log"),
      out_file: path.join(__dirname, "logs/api-out.log"),
      log_date_format: "YYYY-MM-DD HH:mm:ss Z"
    },

    // -------------------------------------------------------------------------
    // Frontend Next.js Process
    // -------------------------------------------------------------------------
    {
      name: "ocs-web",
      cwd: path.join(__dirname, "apps/web"),
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3001",
      instances: "max", // Cluster mode across CPU cores
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
        ...parsedEnv
      },
      error_file: path.join(__dirname, "logs/web-error.log"),
      out_file: path.join(__dirname, "logs/web-out.log"),
      log_date_format: "YYYY-MM-DD HH:mm:ss Z"
    }
  ]
};
