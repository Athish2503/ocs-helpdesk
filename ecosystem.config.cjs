const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

// Resolve environment variables from .env.production, root .env, or apps/api/.env
const rootProdEnv = path.join(__dirname, ".env.production");
const rootEnv = path.join(__dirname, ".env");
const apiEnv = path.join(__dirname, "apps/api/.env");

let parsedEnv = {};
if (fs.existsSync(rootProdEnv)) {
  parsedEnv = dotenv.config({ path: rootProdEnv }).parsed || {};
} else if (fs.existsSync(rootEnv)) {
  parsedEnv = dotenv.config({ path: rootEnv }).parsed || {};
} else if (fs.existsSync(apiEnv)) {
  parsedEnv = dotenv.config({ path: apiEnv }).parsed || {};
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
