# CampusFees

**Class-level payment tracking and verification for university non-tuition collections.**

CampusFees eliminates manual reconciliation, WhatsApp payment screenshot chaos, lost receipts, and forged payment proofs for departmental dues, handouts, lab manuals, and project levies.

---

## Core Architecture ("Google Classroom for Payments")

- **One Class Code per Semester**: A Class Rep registers their School, Department, and Level and receives a unique short code (e.g., `CSC300-4K9`) to share once in the class WhatsApp group.
- **Instant Student Onboarding**: Students join with Full Name, Reg/Matric Number, Email, Password, and the Class Code — no email confirmation friction.
- **Real Checkout + Server-Side Verification**: Integrated with **Paystack Test Mode** (official in-page inline checkout modal + server-side `/transaction/verify/:reference` verification and HMAC-SHA512 webhook support).
- **Automatic Reconciliation & CSV Clearance**: Every joined student automatically starts as **Unpaid** for each posted fee and flips to **Paid** once server verification clears. Reps filter by Paid/Unpaid per fee, search by Reg Number, and export a clean CSV clearance sheet.
- **Permanent Digital QR Receipts**: Paid fees unlock an official digital receipt modal with a scannable QR code and one-click PNG download.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript, Tailwind CSS 4)
- **Database**: Local SQLite via Node 24's built-in `node:sqlite` (`data/campusfees.db`) — zero external DB setup
- **Auth**: Custom `bcryptjs` password hashing + `jose` signed HTTP-only JWT session cookies + Next.js 16 `src/proxy.ts` route protection
- **Payments**: Paystack InlineJS v2 + Paystack REST API (with built-in sandbox simulator fallback when keys are absent)
- **Receipts**: `qrcode` + HTML5 Canvas PNG renderer

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.local.example .env.local
# Add your Paystack Test Keys (PAYSTACK_SECRET_KEY & NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY)

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database (`data/campusfees.db`) is created automatically on first request.

---

## Hackathon Demo Flow

1. **Class Rep** signs up at `/signup/rep` (e.g., *Computer Science – 300L*) → receives Class Code `CSC300-XXX` → copies WhatsApp invite → clicks **Post New Fee** (e.g., *Departmental Dues — ₦3,500*).
2. **Student** opens `/signup/student` in a second tab/incognito window → joins using the Class Code & Reg Number → sees the fee card as **Unpaid**.
3. **Student** clicks **Pay ₦3,500** → completes Paystack's Test Mode popup modal → server verifies with Paystack → card flips to **Paid**.
4. **Student** clicks **View Receipt** → inspects the QR receipt → clicks **Download Receipt (PNG)**.
5. **Class Rep** clicks **Refresh Live Data** → sees **Total Collected** update and student flip to **Paid** → filters **Paid / Unpaid**, searches by Reg Number, and clicks **Export CSV**.
