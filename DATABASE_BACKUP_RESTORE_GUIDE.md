# RGR Database Backup & Restore Guide

## 1. Local SQLite (`RGR/server/local.db`)
- **Pre-audit backups created:**
  - `RGR/server/local.db.backup`
  - `RGR/server/local.db.audit-backup`
  - `RGR/server/local.db.final-backup`
- **Create a manual backup (PowerShell):**
  ```powershell
  Copy-Item "RGR\server\local.db" "RGR\server\local.db.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')" -Force
  ```
- **Restore from backup (stop backend first):**
  ```powershell
  Copy-Item "RGR\server\local.db.final-backup" "RGR\server\local.db" -Force
  ```

## 2. Production Turso / LibSQL
- Enable Turso point-in-time recovery / automated daily snapshots:
  ```bash
  turso db show <db-name>
  turso db shell <db-name> ".dump" > backup-$(date +%Y%m%d).sql
  ```
- **Never** run destructive `DROP TABLE` or database resets in production. All migrations in `RGR/server/src/db/migrate.ts` are additive (`CREATE TABLE IF NOT EXISTS` and guarded `ALTER TABLE ADD COLUMN`).
