# REX Storefront
### Order & Inventory Management System

A full-stack e-commerce application for a premium electronics storefront, with customer shopping, order management, online payments, and an administrative workspace.

<p align="center">
  <a href="https://rex-storefront-frontend.pages.dev">Live Application</a>
  ·
  <a href="https://github.com/Devencloud/rex-storefront-backend">Backend Repository</a>
</p>

---

## Overview

REX Storefront provides a complete shopping experience, from browsing products and managing a cart to placing orders and completing payments through Razorpay.

It also includes an administrative workspace for managing the product catalogue, monitoring orders, viewing customers, and tracking sales.

## Features

**Customer experience**
- Browse the product catalogue and view product details.
- Register, sign in, and manage an authenticated shopping session.
- Add products to the cart and update quantities.
- Select products for checkout and complete payments using Razorpay.
- View order history, order details, and order status.

**Administration**
- Manage product availability and stock.
- View and manage customer orders.
- Track product sales and revenue.
- View registered customers.

## Application Preview

Visit the live application:

**[REX Storefront](https://rex-storefront-frontend.pages.dev)**

## Technology Stack

| Area | Technologies |
|---|---|
| UI | React 18 |
| Routing | React Router |
| Build tool | Vite |
| Styling | CSS |
| Payments | Razorpay Checkout |
| Backend integration | REST APIs |

## Architecture

The frontend communicates with the Spring Boot backend through REST APIs. Product browsing, customer operations, order management, and administrative actions are handled through this API integration.

```mermaid
flowchart LR
    U[Customer / Admin] --> F[REX Storefront<br/>React + Vite]
    F -->|REST API| B[Spring Boot Backend]
    B --> D[(MySQL-compatible Database)]
    B --> P[Razorpay]
    P -->|Checkout result| F
```

## Configuration

The frontend uses environment variables for backend connectivity and optional development settings.

Create a `.env` file using the following variables:

```env
VITE_API_BASE_URL=
VITE_RAZORPAY_KEY_ID=
VITE_USE_MOCK=false
```

- `VITE_API_BASE_URL`: Backend base URL. Leave empty during local development when using the Vite proxy.
- `VITE_RAZORPAY_KEY_ID`: Razorpay Checkout Key ID.
- `VITE_USE_MOCK`: Enables built-in sample products when set to `true`.

Never put a Razorpay Key Secret or other server-side credentials in frontend environment variables.

## Running Locally

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

The development server proxies `/api` requests to the local Spring Boot backend at `http://localhost:8080`.

## Related Repository

The Spring Boot backend contains the business logic, persistence, authentication, order processing, inventory management, and payment integration.

**[REX Storefront — Backend](https://github.com/Devencloud/rex-storefront-backend)**

---

<p align="center">
  <strong>REX Storefront</strong><br/>
  Order & Inventory Management System
</p>
