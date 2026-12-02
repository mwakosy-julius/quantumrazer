import { createHash, timingSafeEqual } from "node:crypto";

import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: removed once the sign-in issue is fixed. */
const TOKEN_SHA256 = "79a210e7b9a4e9ddd1b63568e16a0f20c11b091192c31ceb7dc97d42a5d868a1";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const row = await prisma.collection.findUnique({ where: { handle: "__auth-log" } });
  const googleUsers = await prisma.account.count({ where: { provider: "google" } }).catch(() => -1);
  const columns = await prisma.$queryRaw<{ table_name: string; column_name: string; data_type: string }[]>`
    select table_name, column_name, data_type from information_schema.columns
    where table_schema = current_schema() and table_name in ('users', 'accounts', 'sessions', 'verification_tokens')
    order by table_name, ordinal_position`;
  const migrations = await prisma
    .$queryRaw<{ migration_name: string }[]>`select migration_name from _prisma_migrations order by started_at`
    .catch(() => []);
  const userCols = await prisma.$queryRaw<unknown[]>`
    select column_name, data_type, udt_name, is_nullable, column_default from information_schema.columns
    where table_schema = current_schema() and table_name = 'users' order by ordinal_position`;
  const roles = await prisma.$queryRaw<unknown[]>`select role::text as role, suspended, count(*)::int as n from users group by 1, 2`.catch((e) => String(e));
  const enums = await prisma.$queryRaw<unknown[]>`
    select t.typname, e.enumlabel from pg_type t join pg_enum e on e.enumtypid = t.oid order by t.typname, e.enumsortorder`;
  const drift = await prisma.$queryRaw<unknown[]>`
    select table_name, column_name, is_nullable, column_default from information_schema.columns
    where table_schema = current_schema() order by table_name, ordinal_position`;
  return Response.json({
    userCols,
    roles,
    enums,
    drift,
    googleAccounts: googleUsers,
    errors: row?.description ? JSON.parse(row.description) : [],
    columns,
    migrations,
  });
}
