# Security Specification — Atthuluru Galleria Portfolio Database

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied for all reads and writes.
2. **Master Portfolio Parent Integrity**: `storeProjects`, `certifications`, `careerMilestones`, and `inquiries` MUST reference an existing parent document in `/portfolios/{portfolioId}` verified via `exists()` on creation.
3. **Admin-Only Portfolio Mutations**: Only a verified portfolio admin (`request.auth.token.email_verified == true` and bootstrapped owner email `anilatthuluru@gmail.com` or verified `/admins/{uid}` document) may create, update, or delete `portfolios`, `storeProjects`, `certifications`, or `careerMilestones`.
4. **Public Read Gating**: Public visitors may only read (`get`/`list`) published portfolio content where `resource.data.isPublished == true`. Unpublished drafts are strictly readable only by admins.
5. **PII Isolation**: Direct email, phone, and office address are isolated in `/portfolioPrivate/{userId}` with strict `isOwner(userId) || isAdmin()` reads and writes—never exposed in public documents.
6. **Immutable Ownership & Timestamps**: `ownerId`, `senderUid`, `portfolioId`, and `createdAt` are immutable after creation. All `createdAt` and `updatedAt` fields MUST equal `request.time`.
7. **Terminal Inquiry State Locking**: Once an inquiry reaches `status == 'archived'`, non-admin updates are permanently blocked.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on StoreProject**: Creating a `storeProjects` document with an extra ghost key `isFeaturedAdmin: true`.
2. **Unverified Admin Email Spoof**: Writing to `portfolios/main` with `email: 'anilatthuluru@gmail.com'` and `email_verified: false`.
3. **Orphaned Store Project**: Creating a `storeProjects` doc referencing non-existent `portfolioId: 'ghost-mall'`.
4. **ID Poisoning Attack**: Creating a `storeProjects` doc with a 200-character or special-character document ID (`../etc/passwd`).
5. **Identity Spoofing on Inquiry**: Authenticated user A submitting an inquiry with `senderUid: 'user-B'`.
6. **PII Blanket Scrape**: Authenticated non-owner reading `/portfolioPrivate/{otherUid}` or listing `/portfolioPrivate`.
7. **Oversized String DoW**: Updating `storeProjects` with a 5,000-character `scopeSummary` exceeding `maxLength: 500`.
8. **Unbounded Array Attack**: Updating `portfolios/main` with 30 items in `skills` (exceeding `size() <= 24`).
9. **Client Timestamp Forgery**: Creating a `certifications` doc with backdated `createdAt` instead of `request.time`.
10. **Immutable Owner Mutation**: Attempting to change `ownerId` or `createdAt` during an `update` on `storeProjects`.
11. **Terminal State Bypass**: Non-admin attempting to edit an inquiry whose existing `status` is `'archived'`.
12. **Privilege Escalation**: Non-admin user writing their own UID into `/admins/{uid}`.
