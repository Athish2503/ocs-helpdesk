const path = require("path");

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
        PORT: 4000
      },
      env_file: path.join(__dirname, ".env.production"),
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
      args: "start -p 3000",
      instances: "max", // Cluster mode across CPU cores
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000
      },
      env_file: path.join(__dirname, ".env.production"),
      error_file: path.join(__dirname, "logs/web-error.log"),
      out_file: path.join(__dirname, "logs/web-out.log"),
      log_date_format: "YYYY-MM-DD HH:mm:ss Z"
    }
  ]
};
