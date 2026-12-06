
# Task: Implement English and Khmer Internationalization (i18n) in TobStock Frontend

## Project Context

Application name: **TobStock (តូបស្តុក)**

Project: Small Business Inventory & Sales Management System.

Frontend: Vue.js 3, Composition API, and `<script setup>`.

Backend: NestJS.

Goal: Add English (en) and Khmer (km) language support to the existing Vue.js frontend using `vue-i18n`.

The application should allow users to switch between English and Khmer without refreshing the page.

---

## 1. Important Rules and Restrictions

- Only modify the Vue.js frontend.
- Do NOT modify the database schema, Prisma models, migrations, or seed files.
- Do NOT modify NestJS backend code, API endpoints, DTOs, or response structures.
- Do NOT change authentication, JWT handling, authorization, or business logic.
- Do NOT change existing API contracts.
- Do NOT translate user-generated or database-stored content.

Examples of content that must remain unchanged:

- Product names
- SKU values
- Employee display names
- Customer names
- Notes and descriptions
- Other user-entered data.

Only translate application UI text, including:

- Buttons and labels
- Page headings and navigation
- Form placeholders and validation messages
- Confirmation dialogs
- Empty states
- Loading states
- Error messages
- Notifications and toast messages.

Preserve all existing functionality.

## 2. Install and Configure vue-i18n

Install `vue-i18n` version 9 or newer.

Use Composition API mode.

Create:

- `src/locales/en.json`
- `src/locales/km.json`
- `src/i18n.ts`

Configuration requirements:

- `legacy: false`
- Default locale: `localStorage.getItem('locale') || 'en'`
- `fallbackLocale: 'en'`
- Supported locales: `en`, `km`

Validate the saved locale before using it. If unsupported, fall back to English.

Register i18n in `main.ts`.

Use the existing project conventions and avoid unnecessary restructuring.

## 3. Translation File Structure

Organize translations by feature.

Example:

```json
{
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "search": "Search",
    "loading": "Loading...",
    "noData": "No data available"
  },
  "auth": {},
  "dashboard": {},
  "products": {},
  "sales": {},
  "users": {},
  "alerts": {},
  "validation": {},
  "errors": {}
}
```

Requirements:

- Use descriptive keys such as `products.addButton`.
- Both locale files MUST have identical key structures.
- Do not use sentences as translation keys.
- Avoid duplicated translation values where shared keys are appropriate.
- Support interpolation for dynamic values.

Example:

```json
{
  "products": {
    "deleteConfirmation": "Are you sure you want to delete {name}?"
  }
}
```

Translate the same message naturally into Khmer.

## 4. Translate the Entire Frontend

Audit the entire frontend before implementation.

Inspect:

- All pages and views
- All reusable components
- Navbar and layout components
- Forms and validation
- Dialogs and confirmation messages
- Toast notifications
- Error banners
- Empty and loading states

Replace hardcoded UI strings with:

- `$t('key')` in templates
- `t('key')` in `<script setup>`

Do not translate:

- Database values
- API-provided product/customer/user names
- User-entered content
- Dynamic business data

Do not skip files silently.

At the end, provide a list of any files skipped and explain why.

## 5. LanguageSwitcher Component

Create a reusable `LanguageSwitcher.vue`.

Display:

`EN | ខ្មែរ`

Requirements:

1. Allow users to switch between English and Khmer.
2. Update `i18n.global.locale.value`.
3. Save the selected language to `localStorage` using the key `locale`.
4. Update `document.documentElement.lang`.
5. Apply the appropriate typography when switching languages.
6. Switching languages must not reload the application.
7. Preserve the current page and form state.

Place the component in the existing main navbar/layout.

## 6. Khmer Font and Layout

Use **Noto Sans Khmer**.

Load the font using an appropriate method and add it to the application's font-family stack.

Example:

```css
font-family: 'Noto Sans Khmer', 'Noto Sans', sans-serif;
```

When Khmer is active:

- Use a line-height of approximately 1.6 or higher where needed.
- Prevent Khmer characters and stacked vowel/diacritic marks from being clipped.
- Check button heights and padding.
- Check table headers and cells.
- Check navigation items and dropdowns.
- Check forms, modals, and notifications.
- Ensure responsive layouts work on desktop and mobile.

Avoid applying unnecessary global CSS changes.

## 7. Number, Currency, and Date Formatting

Use `Intl.NumberFormat` and `Intl.DateTimeFormat`, or vue-i18n `$n` and `$d`.

Locales:

- English: `en-US`
- Khmer: `km-KH`

IMPORTANT:

- Always use Arabic digits (0–9).
- Do not display Khmer numerals.
- Preserve existing currency values and business calculations.
- Do not change how money is stored or calculated.
- Apply consistent formatting across dashboards, sales, reports, and receipts.

## 8. API Error Handling

Handle backend errors entirely in the frontend.

Preferred approach:

Map known error codes to translation keys.

Example:

```ts
t('errors.PRODUCT_NOT_FOUND')
```

If the backend returns only English error text:

- Map known messages to frontend translation keys where possible.
- Provide a generic translated fallback for unknown errors.
- Do not display untranslated technical stack traces to users.
- Preserve useful error details for developer debugging.

Do NOT modify the NestJS backend.

Do NOT install `nestjs-i18n`.

## 9. Sorting and Searching

For lists containing Khmer and English names:

Use:

```ts
new Intl.Collator('km')
```

Use substring-based search rather than word-based matching.

Important:

- Search must continue working for both Khmer and English text.
- Do not modify or normalize stored database values.
- Preserve existing search filters and business rules.

## 10. Receipts, Printing, and PDF

First inspect whether the application currently supports receipts, printing, or PDF generation.

If present:

- Ensure the Khmer font is loaded correctly.
- Ensure the font is embedded when the PDF generation library supports embedding.
- Verify Khmer characters render correctly.
- Prevent Khmer text from appearing as empty boxes.
- Preserve the existing receipt layout and calculations.

Do not introduce a new PDF library unless necessary.

## 11. Testing and Verification

After implementation, verify:

- Application starts successfully.
- Production build succeeds.
- English translations display correctly.
- Khmer translations display correctly.
- Language switching works without refreshing.
- Selected language persists after page reload.
- Invalid localStorage locale falls back to English.
- No missing translation keys.
- No untranslated hardcoded UI text remains in inspected frontend files.
- User-generated content remains unchanged.
- Existing authentication and API functionality still work.
- Tables, buttons, navigation, and forms fit in Khmer.
- Search and sorting work with Khmer and English names.

Add or update tests where appropriate.

## 12. Deliverables

When finished, provide:

### A. Implementation Summary

Explain what was implemented.

### B. Files Changed

List all created and modified files with a short explanation.

### C. Translation Coverage

List:

- All inspected pages and components.
- Files skipped and reasons.
- UI strings that could not be translated.

### D. Khmer Translation Review

List translation keys that need review by a native Khmer speaker.

### E. Testing Results

Report:

- Build status.
- Tests executed and results.
- Remaining issues.

### F. Adding Another Language

Explain how to add another language in the future, including:

- Creating a locale JSON file.
- Adding the locale to supported locales.
- Updating the language switcher.
- Maintaining identical translation keys.

---

## Final Instruction

Work with the existing TobStock codebase.

Before making changes:

1. Inspect the existing frontend architecture.
2. Identify every page and reusable component.
3. Identify existing validation, notification, and error-handling mechanisms.
4. Present a short implementation plan.

Do not start modifying files until the implementation plan is presented and approved.

Implement this feature incrementally. Do not blindly rewrite existing components or restructure the application.

The priority is a complete, maintainable, consistent English and Khmer UI while preserving all existing TobStock functionality.
