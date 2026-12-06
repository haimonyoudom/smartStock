
# Task: Rename Project from SmartStock to Vendra

## Project Context

Current project name: SmartStock

New project name: **Vendra**

Project description: Small Business Inventory & Sales Management System.

Technology stack:

- Frontend: Vue.js 3
- Backend: NestJS
- Database: PostgreSQL
- ORM: Prisma

The goal is to completely update the application's branding and project identity from SmartStock to Vendra.

## 1. Important Rules

- Replace existing SmartStock branding with Vendra consistently.
- Preserve all existing application functionality.
- Do NOT change business logic.
- Do NOT change database schemas, Prisma models, migrations, or existing database records.
- Do NOT change API endpoints or response structures.
- Do NOT change authentication, JWT handling, authorization, or permissions.
- Do NOT modify existing business rules.
- Avoid unnecessary refactoring.
- Do not delete existing features or files.

## 2. Search Existing Project References

Search the entire project for:

- `SmartStock`
- `smartstock`
- `SMARTSTOCK`
- `smart-stock`

Inspect the following:

### Frontend

- `package.json`
- `index.html`
- Navbar and sidebar
- Login and registration pages
- Dashboard
- Page titles and metadata
- Logo and favicon
- Loading screens
- Footer
- README and frontend documentation

### Backend

- `package.json`
- Application metadata
- Swagger documentation title
- README and project documentation

### Project Configuration

- Docker Compose
- Dockerfiles
- GitHub repository references
- CI/CD configuration
- Environment variable examples
- Project documentation

Only update references related to project branding and identity.

## 3. New Branding

Use these values consistently:

- Official application name: `Vendra`
- Application display name: `Vendra`
- Suggested tagline: `Simple Inventory & Sales Management`
- Short description: `Manage your products, track sales, and monitor your stock in one place.`

Use Vendra as the official brand name throughout the application.

Do not introduce additional brand names or translations.

## 4. Frontend Updates

Update the Vue.js frontend:

- Browser tab title: Vendra
- Navbar and sidebar branding: Vendra
- Login and registration page branding: Vendra
- Dashboard branding: Vendra
- Update logo and favicon if they contain SmartStock.
- Update application metadata where appropriate.
- Ensure consistent branding across all pages.

Keep the existing UI design, layout, and color scheme unless a small adjustment is required for the new logo.

## 5. Backend and Documentation

Update branding-related references where appropriate:

- Swagger documentation title.
- README project title and description.
- Package descriptions.
- Docker-related project descriptions.
- Documentation headings.

Do NOT rename:

- API routes.
- Database tables.
- Prisma models.
- Database columns.
- Backend entities.
- Existing environment variables used by deployments.

Avoid breaking compatibility with existing configurations.

## 6. Git and Repository

Inspect existing Git configuration.

Do NOT automatically:

- Rename the GitHub repository.
- Change Git remotes.
- Delete branches.
- Rewrite Git history.
- Modify commit history.

If repository renaming is necessary, explain the manual steps separately.

## 7. Verification

After implementation:

1. Search again for all old SmartStock branding references.
2. Confirm no unintended old branding remains.
3. Confirm the frontend builds successfully.
4. Confirm the backend builds successfully.
5. Run existing tests where appropriate.
6. Verify authentication and API functionality remain unchanged.
7. Check the browser title, login page, navbar, and dashboard.

Document any old references that must remain for technical compatibility.

## 8. Deliverables

Provide:

1. Summary of branding changes.
2. Complete list of modified files.
3. Remaining SmartStock references and explanations.
4. Build and test results.
5. Manual steps still required, if any.

## Final Instructions

Before modifying files:

1. Inspect the existing project structure.
2. Search for all SmartStock references.
3. Present a short implementation plan.
4. Wait for my approval before making changes.

Work incrementally. Do not blindly replace every occurrence of `smart-stock`, because some references may be technical identifiers or paths that should remain unchanged.

The objective is to transition the project identity from **SmartStock to Vendra** cleanly without breaking existing functionality.
