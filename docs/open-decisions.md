# Open Decisions

The following data-model and architectural questions must be confirmed with family historians and RoboDev Labs before authoring Phase 1 migrations:

1. **Bansha Numbering Rules**
   - How are Bansha numbers formatted and assigned across generations?
   - Are Bansha numbers unique per person, optional for newly submitted generations, or assigned only upon admin approval?

2. **Date Representation & Calendar System**
   - Will birth/death dates be stored in Gregorian (`date`), Bikram Sambat (`BS`), or both?
   - Should `birth_date` remain flexible (`text` + `birth_date_precision`) to accommodate historical records with only a year, approximate era, or unknown date?

3. **Spouse & Non-Lineage Parent Representation**
   - The current model links each person to a single lineage `parent_id`. How should spouses and maternal/paternal notes be recorded if needed in future phases (e.g., a separate `relationships` table or attributes)?

4. **Rendering Strategy for `/family-tree/[id]`**
   - Should `/family-tree/[id]` be server-rendered on demand (using an Astro SSR adapter such as Cloudflare/Node/Vercel) or statically built / client-hydrated from Supabase?

5. **Admin Role Granularity**
   - Confirm exact permissions for `reviewer`, `editor`, and `super_admin` roles in `admin_users` (e.g., who can approve submissions vs. edit historical Generations 19–22).

6. **Media Retention & Moderation**
   - How long should `pending-member-photos` and `private-supporting-documents` be retained after a submission is approved or rejected?
