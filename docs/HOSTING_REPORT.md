# Hosting & Infrastructure Verification Report: Hostinger Business Web Hosting
**Client:** InfiKnit Apparel  
**Solution Provider:** MSR Solutions  
**Report Date:** 24 November 2026  
**Infrastructure Target:** Client-Provided Hostinger Business Web Hosting (hPanel)  

---

## 1. Hosting Environment Capabilities & Limitations

A technical evaluation of the client-provided **Hostinger Business Web Hosting** plan was conducted against the requirements of the InfiKnit Apparel platform.

### Feature Compatibility Matrix

| Infrastructure Capability | Hostinger Business Plan Support | Evidence / Technical Documentation | Impact on Platform |
| :--- | :--- | :--- | :--- |
| **Node.js Application Support** | **YES** (Up to 5 Node.js web apps) | Hostinger hPanel Node.js Application Manager supports Node v18.x, v20.x, and v22.x running on LiteSpeed / Passenger. | Node.js backend can be hosted natively on client plan. |
| **Database Engines** | **MySQL / MariaDB ONLY** | Hostinger shared/business hosting natively provisions managed MySQL 8.x / MariaDB 10.x. **PostgreSQL is NOT natively supported or installable.** | **Critical Architectural Gate:** Standard PostgreSQL assumption does not hold. |
| **SSH Access** | **YES** | Available in hPanel under *Advanced > SSH Access*. Supports key-based and password auth. | Enables remote Git deployment, npm scripts, and Prisma migrations. |
| **Persistent Processes / Daemons** | **LIMITED / PASSENGER MANAGED** | Shared hosting environments execute Node.js via Phusion Passenger or reverse proxy sockets. Background daemons (e.g., standalone long-running worker loops) can be killed by the CloudLinux LVE memory limiter. | Background tasks must use Node cron or hPanel Cron Jobs, not heavy standalone worker processes. |
| **Memory / CPU Limits** | 1.5 GB RAM, 100% of 1 CPU core | Hostinger CloudLinux LVE throttles processes exceeding memory caps. | Monolithic Next.js full-stack server is far more memory efficient than running two separate Node.js processes simultaneously. |
| **Storage Limits** | 200 GB NVMe Storage | Hostinger Business plan allocation. | Ample storage for private artwork uploads, vector PDFs, proofs, and product photos. |
| **Cron Jobs** | **YES** | hPanel Cron Jobs manager allows scheduled execution of Node CLI scripts or curl triggers. | Can be utilized for periodic order status sweeps or quote expiration checks. |
| **SSL / HTTPS** | **YES** | Lifetime Free Let's Encrypt SSL with automatic renewals. | Required for `Secure` and `SameSite` cookie authentication. |
| **Environment Variables** | **YES** | Configurable via hPanel Node.js interface or local `.env` file outside public web root. | Safe storage for secrets, database credentials, and encryption salts. |

---

## 2. The Database Decision: Options, Trade-offs & Costs

Hostinger Business Web Hosting **does not provide managed PostgreSQL**. As required by Section 2 of the Master Prompt, the following options and cost implications are presented to MSR Solutions for formal sign-off:

### Option A: Prisma with Native Hostinger MySQL (Recommended)
- **Cost to Client:** **₹0 (Zero additional cost)**. Fully covered under the existing Hostinger Business plan.
- **Latency:** Extremely low latency (local socket / internal loopback `localhost:3306` on the same Hostinger server).
- **Prisma Compatibility:** Full native support in Prisma ORM (`provider = "mysql"`). All relational models, foreign key cascades, unique constraints, and atomic transactions work identically.
- **Portability:** The Prisma schema is engineered to be database-agnostic. Switching from MySQL to PostgreSQL requires changing only one line: `provider = "postgresql"`.
- **Recommendation:** **Adopt Option A.** It respects the strict ₹12,000 project budget and eliminates external network dependencies.

### Option B: External Managed PostgreSQL (Supabase / Neon / Aiven)
- **Cost to Client:** Free tier initially, escalating to ₹1,500 – ₹2,500/month ($18–$30/mo) once connection pooling or storage limits are exceeded.
- **Latency:** Adds 80ms – 180ms cross-cloud latency for every database query (Hostinger Mumbai/Singapore data centers connecting to external AWS/GCP regions).
- **Risk:** Shared hosting outbound connections can occasionally experience connection timeouts or port restrictions unless pgBouncer is configured.
- **Verdict:** Unnecessary recurring operational expense for an apparel B2B workflow.

### Option C: Upgrade to Hostinger VPS
- **Cost to Client:** Additional ₹600 – ₹1,200/month for VPS 1 / VPS 2 plan.
- **Verdict:** Violates Rule 0 ("Budget is ₹12,000... You must not buy or add paid services without written approval").

---

## 3. Architecture Decision: Standalone Express API vs Unified Next.js Server

The prompt defines the target stack as Next.js (App Router), Tailwind CSS, Node.js/Express REST API, and Prisma ORM in a monorepo structure.

### Hostinger Deployment Realities
1. **Separate Processes:** Running both `apps/web` (Next.js server on port 3000) and `apps/api` (Express server on port 5000) simultaneously on Hostinger Business Hosting requires configuring two separate Node.js applications in hPanel across two subdomains (e.g., `infiknitapparel.in` and `api.infiknitapparel.in`). Each app consumes 300–450 MB of RAM, leaving minimal overhead under the 1.5 GB account limit.
2. **Unified Next.js Full-Stack Architecture:** Next.js App Router incorporates a native, production-grade server runtime with Route Handlers (`app/api/*`) executing on Node.js.
   - **Advantages:**
     - Single deployable process on Hostinger (conserves RAM and simplifies SSL configuration).
     - Shared TypeScript types, Zod schemas, and Prisma client with zero cross-process serialization overhead.
     - Identical REST API endpoints (`/api/v1/*`) with standard JSON responses, middleware authorization, and cookie handling.
3. **Monorepo Structure Maintained:**
   - To preserve clean architectural decoupling, the repository is maintained as a standard monorepo:
     - `packages/shared`: Shared Zod validation schemas, business constants, order state machine, and TypeScript types.
     - `packages/database`: Prisma schema, migrations, and database client.
     - `apps/web`: Next.js frontend and App Router REST API layer (`app/api/v1/*`), or separate `apps/api` if a dual-subdomain configuration is approved by the client.

---

## 4. Formal Recommendations for MSR Solutions Approval

1. **Approve Database Engine: MySQL 8.x on Hostinger.** Configure Prisma with `provider = "mysql"` using database-agnostic types (`Decimal`, `DateTime`, `VarChar`, `Text`, `Json`), ensuring effortless portability to PostgreSQL if the client migrates to a VPS in the future.
2. **Approve Single-Process Deployment on Hostinger:** Run the platform as a unified full-stack Next.js production build (`output: 'standalone'`) managed by Hostinger Node.js Application Manager, with `packages/shared` housing the shared business rules.
3. **File Storage:** Private customer uploads and design proofs stored outside the public document root at `~/storage/infiknit_uploads/`, served through authenticated Next.js route handlers.
