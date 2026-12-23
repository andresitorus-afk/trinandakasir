# Project Brief & PRD — TrinandaKasir
**Offline-First POS & B2B License Distribution Platform**

---

## 1. Executive Summary
**TrinandaKasir** is an *offline-first* Point of Sale (POS) ecosystem tailored for Indonesian retail and service SMEs—specifically **Building Materials (Material)**, **Automotive Workshops (Bengkel)**, and **Pharmacies (Apotek)**. It solves two critical pain points: unstable internet connectivity and recurring cloud subscription costs.

The platform consists of two integrated pillars:
1. **B2B Storefront & Owner Portal (Web):** For discovering industry variants, purchasing device licenses via Midtrans, managing hardware bindings, and downloading installers.
2. **Standalone Cashier App (Desktop PWA & Android APK):** A 100% offline-capable POS terminal powered by local SQLite/IndexedDB storage, supporting thermal receipt printing (58mm/80mm) with zero server latency.

---

## 2. Target Personas
| Persona | Role & Goals | Primary Surface |
| :--- | :--- | :--- |
| **Store Owner (Pengelola)** | Purchases licenses, monitors active terminals, downloads PWA/APK installers, performs self-service hardware unbinding (max 3x/license), and reviews Midtrans invoices. | Web Storefront & Owner Dashboard (`/`, `/products`, `/checkout`, `/login`, `/account`) |
| **Cashier / Staff (Kasir)** | Processes daily sales offline, manages unit conversions (Sak, Dus, Batang, Pail), tracks customer credit (*piutang*), opens/closes shifts, and prints thermal receipts. | Offline Cashier App (`/pos/:variant` Desktop PWA, `/app/:variant` Android APK) |

---

## 3. End-to-End User Journey
1. **Awareness & Consideration:** Visitors explore the **Landing Page** (`/`) and **Variant Catalog** (`/products`) to compare industry-specific features (Material, Bengkel, Apotek).
2. **Purchase:** Owners select a license tier, enter store details, and complete payment via **Midtrans Snap** (QRIS, Virtual Account, or Retail Outlets).
3. **Delivery:** Upon *Settlement*, a **16-character License Key** (e.g., `TRN8-MAT7-9921-KP94`) is issued in a success modal and stored in the **Owner Dashboard**.
4. **Activation & Hardware Binding:** The owner installs the PWA/APK, enters the license key, and locks it to the device via **SHA-256 Hardware Lock**.
5. **Daily Operation (Offline):** Cashiers log in via **6-digit PIN & Shift Opening** (setting initial cash float + printing shift-open slip), then operate the **POS Workspace** offline.
6. **Retention & Advocacy:** Every printed 58mm thermal receipt includes the mandatory footer `--- POS powered by Trinanda ---` as an organic acquisition channel.

---

## 4. Core Functional Requirements

### 4.1 Storefront & Catalog (`/`, `/products`)
- **Hero & Offline Simulator:** Highlights key metrics (*100% Offline, 0s Latency, SHA-256 Lock*) with a real-time receipt simulation.
- **3 Industry Variants:**
  - **Material:** Unit conversion (Sak/Ton, Dus/m², Batang/Meter), contractor credit (*piutang*) tracking.
  - **Bengkel:** Service labor + spare parts billing, vehicle license plate history.
  - **Apotek:** Expiration date tracking, batch numbers, and prescription handling.
- **Download Matrix:** Direct **Desktop (PWA)** installation and **Android (.APK)** download per variant.

### 4.2 Licensing & Checkout (`/checkout/:planId`)
- **Pricing Tiers (Source of Truth):**
  - **Monthly:** Rp 49.000 / 30 days
  - **Annual:** Rp 490.000 / year *(Save 17% + Free Android Tablet License Promo)*
  - **Perpetual (One-Time):** Rp 499.000 *(Lifetime license for 1 device)*
- **Payment & Fulfillment:** Midtrans Snap integration with SHA-512 webhook verification and instant 16-character key generation.

### 4.3 Owner Portal (`/login`, `/account`)
- **Dual Authentication:** Business Email / WhatsApp + Master Password, or **Quick License Lookup** using the 16-digit key.
- **Owner Dashboard (Side Navbar):** KPI overview (total licenses, bound terminals, receipts printed), license & device management (QR binding, 3x self-service hardware reset), Midtrans invoice history, and 24/7 WhatsApp technician support.

### 4.4 Offline Cashier App (`/pos/:variant`, `/app/:variant`)
- **Cashier Login & Shift Opening:** Staff profile selection, **Cash Float** input with quick-amount chips, touch-friendly **6-digit PIN keypad**, and **Shift-Open Slip Print Modal** (58mm thermal preview with Cashier & Supervisor signature lines).
- **POS Workspace:** Local SQLite/IndexedDB engine, barcode/quick search (`[F2]`), dynamic unit conversion, credit (*piutang*) & 11% VAT calculation, quick-pay buttons, and thermal receipt printing (`[F10]`).

---

## 5. Non-Functional & Design Standards
- **Offline-First Reliability:** Full POS functionality (search, cart, calculation, transaction storage, receipt printing) without internet access.
- **Security:** SHA-256 device hardware locking to prevent unauthorized license duplication.
- **Design System:** **Corporate Precision POS** — Primary Navy (`#00288e`), Emerald (`#10B981`), *Plus Jakarta Sans* (UI) & *JetBrains Mono* (license keys/codes).
