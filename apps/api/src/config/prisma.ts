import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

type PrismaClientInstance = InstanceType<typeof PrismaClient>;

// Prevent multiple Prisma Client instances during hot-reload in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClientInstance };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnvironmentVariables() {
  if (process.env["DATABASE_URL"]) return;

  const candidatePaths = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), ".env.production"),
    path.resolve(process.cwd(), "../../.env"),
    path.resolve(process.cwd(), "../../.env.production"),
    path.resolve(__dirname, "../../.env"),
    path.resolve(__dirname, "../../.env.production"),
    path.resolve(__dirname, "../../../.env"),
    path.resolve(__dirname, "../../../.env.production")
  ];

  for (const envPath of candidatePaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      if (process.env["DATABASE_URL"]) break;
    }
  }
}

/**
 * Sanitizes and formats PostgreSQL DATABASE_URL connection strings.
 * Automatically URL-encodes special characters in passwords (like @, #, $, !, etc.)
 * that cause Prisma P1013 ("invalid port number in database URL") errors.
 */
function sanitizeDatabaseUrl(urlStr: string): string {
  let cleanUrl = urlStr.trim().replace(/^["']|["']$/g, "");

  // If missing port, default to 5432
  if (cleanUrl.match(/^postgres(ql)?:\/\/[^/]+\/[^/]+$/) && !cleanUrl.includes(":", 12)) {
    cleanUrl = cleanUrl.replace(/@([^/]+)\//, "@$1:5432/");
  }

  try {
    // Attempt standard URL parse
    new URL(cleanUrl);
    return cleanUrl;
  } catch (_err) {
    // If standard URL constructor failed, attempt regex auto-encoding for password
    const match = cleanUrl.match(/^(postgresql:\/\/|postgres:\/\/)([^:]+):(.+)@([^@\/:]+)(:\d+)?\/(.+)$/);
    if (match) {
      const [, protocol, user, pass, host, port = ":5432", rest] = match;
      const encodedPass = encodeURIComponent(pass);
      return `${protocol}${user}:${encodedPass}@${host}${port}/${rest}`;
    }
    return cleanUrl;
  }
}

function createPrismaClient(): PrismaClientInstance {
  loadEnvironmentVariables();

  const rawConnectionString = process.env["DATABASE_URL"];
  if (!rawConnectionString) {
    throw new Error(
      "DATABASE_URL environment variable is not set. Check your .env or .env.production file."
    );
  }

  const connectionString = sanitizeDatabaseUrl(rawConnectionString);

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log: process.env["NODE_ENV"] === "development" ? ["error", "warn"] : ["error"],
  } as ConstructorParameters<typeof PrismaClient>[0]);
}

export const prisma: PrismaClientInstance =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env["NODE_ENV"] !== "production") {
  globalForPrisma.prisma = prisma;
}
