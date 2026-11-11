import fs from "fs";
import path from "path";
import pg from "pg";

function loadEnv(file) {
  const text = fs.readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function redact(message) {
  return String(message).replace(/postgres(?:ql)?:\/\/[^@\s]+@/gi, "postgres://***@");
}

const root = process.cwd();
loadEnv(path.join(root, ".env.local"));

const connectionString = process.env.POSTGRES_URL_NON_POOLING;
if (!connectionString) {
  console.error("POSTGRES_URL_NON_POOLING ausente em .env.local");
  process.exit(1);
}

const sql = fs.readFileSync(path.join(root, "supabase", "schema.sql"), "utf8");
const client = new pg.Client({
  connectionString: connectionString.replace(/([?&])sslmode=[^&]*/g, "$1").replace(/[?&]$/, ""),
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  await client.query(sql);
  const parts = await client.query("select count(*)::int as n from parts");
  const orders = await client.query("select count(*)::int as n from service_orders");
  console.log(
    `Schema ok. Peças: ${parts.rows[0].n}. Ordens: ${orders.rows[0].n}.`,
  );
} catch (error) {
  console.error(redact(error instanceof Error ? error.message : error));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
