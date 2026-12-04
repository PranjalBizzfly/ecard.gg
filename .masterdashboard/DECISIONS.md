# Master Dashboard decisions — ecard.gg

## add-help-and-products 1.0.3 (2026-12-04)

- **Project name:** `ecard.gg` (Master Dashboard product list; site's own name is eCard, app at ecard.gg).
- **Website, not app-with-backend.** The repo has one Next.js API route (`src/app/api/contact`, form
  intake) but no database, no user accounts, no admin area. The guide's step 3 (settings in the
  database, super-admin page) cannot be built without inventing a database and a login, so the
  website path (3W) is used: one script tag in the root layout. HP-02…HP-06 are `na` (website only).
- **Key location:** no key was supplied. 3W says the key goes in the page as a literal; it lives in
  `MASTER_DASHBOARD.key` in `src/content/site.ts` (empty = tag not rendered), not in an env var, so
  no `MD_*` build variable exists. A person pastes the `md_live_…` key there and redeploys.
- **Dashboard URL:** `https://themasterdashboard.com` (the host the guide was served from).
- **Help button offset:** `fab.offset_y: 88` because the site's own scroll button sits bottom-right.
- **Our Other Products:** the site has no signed-in layout; the page is a normal site page
  (`/our-other-products`) with the site's page heading, linked from the header's Resources menu
  (desktop and mobile share it).
- **Footer link columns from Master Dashboard:** the product section above the divider keeps its
  balanced grid; Master Dashboard's groups replace the columns below the divider, skipping groups
  the section above already draws, so nothing shows twice.
- **Socials:** eCard has no official accounts (the code links to platform homepages, marked TODO), so
  `.md-site.json` lists each network with an empty link.
- **Commits:** the session rule is "commit or push only when the user asks", so changes are left
  uncommitted.
