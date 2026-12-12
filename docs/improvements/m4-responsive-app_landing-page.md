
# M4 — Vendra: Responsive Application and Landing Page Improvements

I am working on my existing project, **Vendra**, a small-business inventory and sales management system built with Vue 3, TypeScript, NestJS, and PostgreSQL.

I want to improve both the existing application and its public landing page.

## Part 1 — Improve Application Responsiveness

### 1. Navigation

- Keep horizontal navigation on desktop.
- Use a collapsible hamburger menu on mobile.
- Keep the logo and account information accessible.
- Ensure navigation works correctly on all screen sizes.

### 2. Products Page

- Keep the full product table on desktop.
- Improve the table for mobile screens.
- Hide less important columns when necessary, such as SKU.
- Keep important information accessible: Product, Price, Stock, and Status.
- Use a suitable mobile card layout or compact action menu if needed.

### 3. Search and Add Product

- Keep search and Add Product beside each other on desktop.
- Stack them vertically on mobile.
- Ensure controls fit the available screen width.

### 4. Other Application Pages

- Make dashboard cards stack vertically on mobile.
- Make forms, buttons, dropdowns, and modals mobile-friendly.
- Adjust spacing, font sizes, and layouts.
- Prevent unwanted horizontal scrolling.
- Preserve existing functionality.

## Part 2 — Improve the Public Landing Page

The landing page should clearly introduce Vendra as a simple inventory and sales management system for small businesses.

### 1. Landing Page Content

Include these sections:

**Hero Section**

- Clearly introduce Vendra.
- Explain that it helps small businesses manage inventory and sales.
- Include a clear Get Started button.
- Include a Contact Us button.

**Features Section**
Explain the core features:

- Product and inventory management.
- Stock quantity tracking.
- Low-stock awareness.
- Sales recording.
- Sales and revenue reports.
- Owner and cashier roles.

**How It Works**
Explain the basic process:

1. Create a business account.
2. Add products and manage inventory.
3. Record sales.
4. Monitor stock and business performance.

**Custom Solutions Section**

Vendra provides the same core SaaS platform to all businesses. However, some businesses may need additional features specific to their operations.

Examples:

- A mart may need barcode scanning.
- A pharmacy may need product expiry-date tracking.
- A skincare shop may need product variants.
- Another business may need customized sales reports.

Explain that businesses can contact the Vendra team to discuss additional features. The team will discuss requirements, feasibility, development time, and cost before agreeing to implement them.

Use a clear message such as:

"Your Business, Your Way."

Do not promise that every custom feature is included for free.

**Contact Section**

- Provide a way for businesses to contact the Vendra team.
- Include a contact form or the existing contact method.
- Make the section easy to find.

### 2. Landing Page Navigation

Use a simple navigation structure:

- Home
- Features
- How It Works
- Custom Solutions
- Contact Us
- Get Started

### 3. Landing Page Design

- Make the design modern, clean, and professional.
- Use consistent colors, typography, and spacing.
- Make the main message easy to understand.
- Use suitable illustrations or product screenshots if available.
- Avoid excessive animations and unnecessary visual elements.
- Make the landing page responsive on desktop, tablet, and mobile.
- Keep the design consistent with the actual Vendra application.

### 4. English and Khmer Support

- Preserve the existing English and Khmer language support.
- Translate all new landing page text into both languages.
- Reuse the existing `vue-i18n` configuration and translation structure.
- Do not create a second language-switching system.

## Technical Restrictions

- Inspect the existing implementation before changing files.
- Reuse existing components and project architecture.
- Do not change the database schema or backend business logic unless absolutely necessary and approved.
- Do not break authentication, authorization, inventory, or sales functionality.
- Do not replace real API functionality with mock data.
- Do not remove existing features.
- Avoid duplicating components or translation systems.

## Testing

Test the application at:

- 375px
- 390px
- 768px
- 1024px
- 1440px

Verify:

- Dashboard and internal page responsiveness.
- Navigation and hamburger menu.
- Product tables and forms.
- Modals and buttons.
- Landing page sections and navigation.
- Contact functionality.
- English and Khmer translations.
- No unwanted horizontal scrolling.

Run frontend type-checking, existing tests, and production build.

## Working Rules

Before changing anything:

1. Inspect the existing project and landing page.
2. Identify which features are already implemented.
3. Identify what needs improvement.
4. Explain the implementation plan and list the files you intend to modify.
5. Wait for my approval.

Do not rebuild the entire project. Improve the existing implementation incrementally.

## Final Deliverables

Provide:

1. Summary of improvements.
2. List of modified files.
3. Screenshots or visual evidence of responsive layouts.
4. Testing results.
5. Remaining issues.

**Important: Guide me step by step. Explain the plan before making changes, and wait for my approval.**
