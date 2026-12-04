import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export type UserRole = "rep" | "student";
export type PaymentStatus = "pending" | "paid" | "failed";

export interface UserRow {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  password_hash: string;
  reg_number: string | null;
  class_id: string | null;
  created_at: string;
}

export interface ClassRow {
  id: string;
  rep_id: string;
  school: string;
  department: string;
  level: string;
  class_code: string;
  created_at: string;
}

export interface FeeRow {
  id: string;
  class_id: string;
  title: string;
  description: string | null;
  amount: number;
  deadline: string;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  fee_id: string;
  student_id: string;
  class_id: string;
  amount: number;
  status: PaymentStatus;
  tranzakt_invoice_id: string | null;
  tranzakt_payment_url: string | null;
  payment_method: string | null;
  receipt_code: string;
  paid_at: string | null;
  created_at: string;
}

const globalForDb = globalThis as unknown as {
  campusFeesSql?: NeonQueryFunction<false, false>;
  campusFeesSchemaReady?: Promise<void>;
};

export function getSql(): NeonQueryFunction<false, false> {
  if (globalForDb.campusFeesSql) {
    return globalForDb.campusFeesSql;
  }

  const connectionString =
    process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Connect Neon Postgres in Vercel Storage or add DATABASE_URL to .env.local."
    );
  }

  const sql = neon(connectionString);
  globalForDb.campusFeesSql = sql;
  return sql;
}

async function runSchemaInit(): Promise<void> {
  const sql = getSql();

  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('rep', 'student')),
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      reg_number TEXT,
      class_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email))`,
    `CREATE INDEX IF NOT EXISTS idx_users_class_id ON users (class_id)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_class_reg_unique
      ON users (class_id, LOWER(reg_number))
      WHERE reg_number IS NOT NULL AND class_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      rep_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      school TEXT NOT NULL,
      department TEXT NOT NULL,
      level TEXT NOT NULL,
      class_code TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_classes_code_lower ON classes (LOWER(class_code))`,
    `CREATE INDEX IF NOT EXISTS idx_classes_rep_id ON classes (rep_id)`,

    `CREATE TABLE IF NOT EXISTS fees (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
      deadline TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_fees_class_id ON fees (class_id)`,

    `CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      fee_id TEXT NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
      tranzakt_invoice_id TEXT UNIQUE,
      tranzakt_payment_url TEXT,
      payment_method TEXT,
      receipt_code TEXT NOT NULL UNIQUE,
      paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (fee_id, student_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_payments_class_id ON payments (class_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payments_fee_id ON payments (fee_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments (student_id)`,

    `CREATE TABLE IF NOT EXISTS sim_invoices (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid', 'cancelled')),
      payment_method TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  ];

  for (const stmt of statements) {
    await sql.query(stmt);
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalForDb.campusFeesSchemaReady) {
    globalForDb.campusFeesSchemaReady = runSchemaInit().catch((err) => {
      globalForDb.campusFeesSchemaReady = undefined;
      throw err;
    });
  }
  await globalForDb.campusFeesSchemaReady;
}

export async function queryRows<T>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(text, params);
  return rows as unknown as T[];
}

export async function queryOne<T>(
  text: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await queryRows<T>(text, params);
  return rows[0];
}

export async function execute(
  text: string,
  params: unknown[] = []
): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql.query(text, params);
}
