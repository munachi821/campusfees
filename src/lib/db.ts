import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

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
  campusFeesDb?: DatabaseSync;
};

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('rep', 'student')),
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      reg_number TEXT,
      class_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      rep_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      school TEXT NOT NULL,
      department TEXT NOT NULL,
      level TEXT NOT NULL,
      class_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fees (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      amount REAL NOT NULL CHECK (amount > 0),
      deadline TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      fee_id TEXT NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      amount REAL NOT NULL CHECK (amount > 0),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
      tranzakt_invoice_id TEXT UNIQUE,
      tranzakt_payment_url TEXT,
      payment_method TEXT,
      receipt_code TEXT NOT NULL UNIQUE,
      paid_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (fee_id, student_id)
    );

    CREATE INDEX IF NOT EXISTS idx_users_class_id ON users(class_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_class_reg_unique
      ON users(class_id, reg_number COLLATE NOCASE)
      WHERE reg_number IS NOT NULL AND class_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_classes_rep_id ON classes(rep_id);
    CREATE INDEX IF NOT EXISTS idx_fees_class_id ON fees(class_id);
    CREATE INDEX IF NOT EXISTS idx_payments_class_id ON payments(class_id);
    CREATE INDEX IF NOT EXISTS idx_payments_fee_id ON payments(fee_id);
    CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);

    -- Stands in for Tranzakt's own invoice records when no API keys are set.
    CREATE TABLE IF NOT EXISTS sim_invoices (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid', 'cancelled')),
      payment_method TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function getDb(): DatabaseSync {
  if (globalForDb.campusFeesDb) {
    return globalForDb.campusFeesDb;
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "campusfees.db");
  const db = new DatabaseSync(dbPath);
  initSchema(db);

  globalForDb.campusFeesDb = db;
  return db;
}
