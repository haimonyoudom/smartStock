
# Vendra – Frontend UI/UX Improvement and Dashboard Restructuring

## Project Context

Vendra is a multi-tenant inventory and sales management platform for small businesses, such as mini marts, skincare shops, pharmacies, and other local stores.

The backend is already implemented, including:

- Multiple business owners with separate business data.
- Authentication and role-based permissions.
- Business-level data isolation.
- Product and inventory management.
- Sales and revenue management.
- Cashier account management.
- Stock alerts and adjustments.

**This task is primarily frontend UI/UX improvement. Do not rebuild or unnecessarily modify backend functionality.**

Different business owners must use the same UI and application structure while seeing only their own business data.

## 1. Inspect Before Making Changes

Before implementation:

1. Inspect the existing Vue frontend structure.
2. Review current routes, layouts, components, stores, and API integrations.
3. Identify existing functionality that should be reused.
4. Understand the current Owner and Cashier navigation.
5. Identify duplicated UI elements and inconsistent designs.

Do not blindly replace existing components or remove working features.

## 2. Global Search

Keep only one main global search bar in the application navbar.

Search should support:

- Product names.
- Product SKUs.
- Sales transaction IDs or receipt numbers.

Requirements:

- Display categorized search results.
- Clicking a product result navigates to its product information.
- Clicking a sale result navigates to its transaction details.
- Include useful empty and loading states.
- Support keyboard interaction where practical.

Remove redundant search bars from:

- Products page.
- New Sale page, if the global search covers the same functionality.

Important: New Sale must still provide its own product selection interface for building a shopping cart. Do not remove checkout functionality.

Keep specialized Sales page filters because transaction history requires its own filtering capabilities.

## 3. Dashboard / Business Overview

Create or improve a dedicated Dashboard page as the first page after the Owner logs in.

The dashboard should provide a quick overview of the owner's business.

### Summary Cards

- Total active products.
- Today's completed sales transactions.
- Today's revenue.
- Low-stock product count.

### Revenue Overview

- Revenue trend chart.
- Daily, weekly, and monthly views where supported.
- Clear revenue and transaction summaries.

### Low Stock Preview

Display:

- Product name.
- SKU.
- Current stock quantity.
- Stock status.

Include a View All button linking to Alerts.

### Recent Sales

Display:

- Receipt number.
- Date and time.
- Cashier.
- Total amount.

Include a View All button linking to Sales.

Use actual existing API data. Do not introduce mock statistics.

## 4. Admin Page – Cashier Management

Keep Admin focused on staff and cashier account management.

The page should support the existing functionality:

- Create cashier accounts.
- View cashier accounts.
- Edit cashier information where supported.
- Activate or deactivate cashier accounts where supported.
- Display account status.

Improve the layout with:

- Clear page heading.
- Add Cashier button.
- Organized cashier table or responsive cards.
- Appropriate action menus.
- Confirmation dialogs for sensitive actions.
- Loading, empty, and error states.

Do not duplicate the Products management page inside Admin.

## 5. Products Page – Inventory Management

Keep Products as the main inventory management page.

Provide:

- Product listing.
- Product name and SKU.
- Selling price.
- Available quantity.
- Stock status.
- Add Product.
- Edit Product.
- Stock adjustment.
- Stock movement history where available.
- Product activation/deactivation where supported.

Remove the redundant local search bar if global search provides the same search functionality.

Keep the interface focused on managing inventory.

## 6. New Sale Page – Checkout

Keep New Sale focused on completing transactions.

Improve:

- Product selection.
- Product availability display.
- Shopping cart.
- Quantity adjustment.
- Subtotal and total calculations.
- Payment information.
- Checkout confirmation.
- Receipt display.

Do not remove the product selector just because the global search exists.

The checkout process should remain simple and efficient for cashiers.

## 7. Sales Page – Revenue and Transaction Management

Improve the existing Sales page and make it the main location for reviewing sales performance and transaction history.

### Revenue Summary

- Today's revenue.
- Total completed transactions.
- Average transaction value where supported.
- Revenue trends.
- Daily, weekly, and monthly filters.

### Sales History

Display:

- Receipt number or transaction ID.
- Date and time.
- Cashier.
- Total amount.
- Payment method.
- Transaction status.

### Additional Features

- Date range filters.
- Payment method filters.
- Transaction search.
- View transaction details.
- View or print receipts where supported.

Do not duplicate the entire Dashboard. Dashboard provides a quick overview; Sales provides detailed financial and transaction information.

## 8. Alerts Page – Stock Monitoring

Keep Alerts dedicated to inventory warnings.

Display:

- Low-stock products.
- Out-of-stock products.
- Current stock quantity.
- Product SKU.
- Stock threshold or required quantity where available.

Provide navigation to product details and the existing stock adjustment functionality.

Do not create a separate stock adjustment implementation.

## 9. Role-Based UI

Maintain the existing role-based navigation and page permissions.

### Owner

Can access:

- Dashboard.
- Products.
- New Sale.
- Sales.
- Alerts.
- Admin.

### Cashier

Can access only the existing cashier-authorized features, such as:

- New Sale.
- Their permitted sales history.
- Product availability.

Do not expose owner-only revenue summaries, business-wide financial reports, or cashier administration to cashiers.

Do not change backend authorization. Use the existing authentication and role information.

## 10. Design System and Visual Consistency

Improve the overall Vendra design without unnecessarily changing its established brand identity.

Requirements:

- Modern, clean, professional SaaS appearance.
- Consistent typography and spacing.
- Consistent icon style.
- Clear visual hierarchy.
- Reusable components.
- Consistent buttons, cards, tables, dialogs, and forms.
- Appropriate colors for success, warning, and error states.
- Responsive desktop, tablet, and mobile layouts.
- Accessible labels and controls.

Avoid:

- Too many dashboard cards.
- Repeated search bars.
- Duplicate functionality.
- Excessive decorative elements.
- Unnecessary animations.
- Different design styles across pages.

Use the existing icon library or icon components consistently.

## 11. Important Implementation Restrictions

- Frontend UI/UX improvements are the main scope.
- Do not rebuild the backend.
- Do not change the database schema.
- Do not modify authentication or JWT logic.
- Do not change business-level data isolation.
- Do not introduce mock data.
- Do not replace real API integrations with local dummy arrays.
- Reuse existing stores, services, components, and API endpoints.
- Preserve existing working features.
- Do not remove functionality just to simplify the UI.

If an existing backend endpoint does not support a requested UI feature, report that limitation instead of implementing a fake frontend solution.

## 12. Final Testing and Report

After implementation:

1. Test all Owner pages.
2. Test all Cashier pages.
3. Verify navigation and global search.
4. Verify product search and selection during checkout.
5. Verify all existing CRUD actions still work.
6. Verify dashboard data comes from the actual API.
7. Verify responsive layouts.
8. Check browser console for errors.
9. Confirm that existing authentication and permissions still work.

At the end, provide:

- Summary of UI changes.
- List of modified and created files.
- Features reused from the existing implementation.
- Any missing functionality or API limitations.
- Tests performed and their results.

**Final Goal:** Make Vendra a consistent, professional, easy-to-use inventory and sales management platform. Every business owner sees the same interface structure but only their own business information. Each page should have one clear responsibility, without duplicated features.
