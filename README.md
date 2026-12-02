# Printerly — Client (Frontend)

**Print smarter. Order simpler.**

Printerly is an online printing platform that helps customers discover local printing shops, upload PDF documents, and place printing orders through a web application.

This repository contains the frontend application built with React and TypeScript. It provides the customer-facing interface and communicates with the Printerly backend to handle authentication, shop discovery, document uploads, and order placement.

## Live Application

- **Live Website:** https://printerly.in
- **Frontend Repository:** https://github.com/PSD24-art/Printerly-ts-client
- **Backend Repository:** https://github.com/PSD24-art/Printerly-ts-server

## Table of Contents

- Overview
- Problem Statement
- Customer Workflow
- Features
- Screenshots
- Technology Stack
- Application Architecture
- Frontend–Backend Communication
- Project Structure
- Getting Started
- Environment Configuration
- Running the Application
- API Integration
- Authentication Flow
- Document Upload Flow
- Error Handling
- Testing
- Future Improvements

---

## 1. Overview

Printerly aims to simplify the process of getting documents printed by connecting customers with nearby printing shops.

Instead of manually visiting printing shops to submit documents, customers can use Printerly to discover available shops, select a shop, upload their PDF documents, authenticate themselves, and submit an order.

The frontend is responsible for delivering the user interface, managing client-side interactions, collecting user input, and communicating with the backend services.

## 2. Problem Statement

Traditional printing services often involve manual coordination between customers and shopkeepers, creating inefficiencies for both sides.

### Key Challenges

- **Peak-Hour Management:** Shopkeepers struggle to manage multiple customer requests during busy hours.
- **Manual Configuration Errors:** Collecting print preferences manually can lead to incorrect printing and wasted resources.
- **Document Management:** Handling multiple customer documents and orders can become confusing.
- **Customer Waiting Time:** Customers often need to visit shops and wait in queues to submit printing requests.
- **Order Visibility:** Customers lack a convenient way to track their print orders after placing them.
- **Communication Gaps:** Manual coordination can lead to misunderstandings about document and printing requirements.

### Our Approach

Printerly aims to digitize the printing workflow by connecting customers with local printing shops, enabling online document uploads and order placement while making print-order management more organized and convenient.

## 3. Customer Workflow

The primary customer journey follows this sequence:

1. **Discover Shops:** Browse and find available printing shops.
2. **Select a Shop:** Choose the printing shop where the document should be printed.
3. **Upload Document:** Upload a PDF document through the application.
4. **Authentication:** Log in or sign up if the customer is not already authenticated.
5. **Place Order:** Submit the order after authentication.

### Workflow Diagram

```mermaid
flowchart TD
    A[Open Printerly] --> B[Discover Printing Shops]
    B --> C[Select a Printing Shop]
    C --> D[Upload PDF Document]
    D --> E{Authenticated?}
    E -->|No| F[Login / Sign Up]
    F --> G[Place Order]
    E -->|Yes| G
    G --> H[Order Submitted]
```

## 4. Features

### Shop Discovery

- Browse available printing shops.
- Explore shops before selecting one.
- Select a shop for the printing request.

### Document Upload

- Upload PDF documents through the application.
- Associate the uploaded document with the selected printing workflow.

### User Authentication

- Login and signup interface.
- Authentication-aware order placement.
- Cookie-based authentication integration with the backend.

### Order Placement

- Submit a printing order after selecting a shop and uploading a document.
- Require authentication before order submission.

**Note:** Online payment processing is not currently implemented.

## 5. Screenshots

<WritingBlock id="73521" variant="standard">

| Application Screen | Screenshot                                        |
| ------------------ | ------------------------------------------------- |
| Home Page          | ![Home Page](./screenshots/home.png)              |
| Shop Discovery     | ![Shop Discovery](./screenshots/shops.png)        |
| Document Upload    | ![Document Upload](./screenshots/upload.png)      |
| Authentication     | ![Authentication](./screenshots/register.png)     |
| Order Placement    | ![Order Placement](./screenshots/orderReview.png) |

</WritingBlock>

## 6. Technology Stack

| Technology        | Purpose                                         |
| ----------------- | ----------------------------------------------- |
| React.js          | Building reusable UI components                 |
| TypeScript        | Static typing and improved code maintainability |
| CSS / TailwindCSS | Styling and interface development               |
| REST APIs         | Communication with backend services             |
| Git & GitHub      | Version control                                 |
| Postman           | Backend API testing                             |

Update the styling entry with the exact libraries used in this repository.

## 7. Application Architecture

The frontend follows a client-server architecture.

```mermaid
flowchart TD
    A[Customer] --> B[React + TypeScript Frontend]
    B --> C[API Requests]
    C --> D[Node.js + Express Backend]
    D --> E[MongoDB]
    D --> F[Amazon S3]
```

### Frontend Responsibilities

- Render application pages and reusable components.
- Manage user interactions and application state.
- Collect authentication and document-upload input.
- Communicate with backend REST APIs.
- Display API responses and relevant error messages.
- Support the customer order-placement workflow.

The backend handles server-side authentication, database operations, document storage, and order processing.

## 8. Frontend–Backend Communication

The frontend communicates with the backend through HTTP requests.

The backend is responsible for processing requests and returning the appropriate responses.

The frontend uses the API base URL configured for the application environment.

**Production application:** https://printerly.in

**Backend repository:** https://github.com/PSD24-art/Printerly-ts-server

## 9. Project Structure

```text
Printerly-ts-client/
│
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── context/
│   ├── redux/
├   ├── lib/
├   ├── Domain/
│   ├── services/
│   ├── utils/
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
│
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## 10. Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git

### Clone the Repository

```bash
git clone https://github.com/PSD24-art/Printerly-ts-client.git
```

### Navigate to the Project

```bash
cd Printerly-ts-client
```

### Install Dependencies

```bash
npm install
```

## 11. Environment Configuration

Create a `.env` file in the project root.

Example:

```env
VITE_API_BASE_URL=YOUR_BACKEND_API_URL
```

Replace the variable with the actual environment variable used by the application.

Do not commit actual credentials, secrets, or private configuration values to GitHub.

For Vite applications, environment variables exposed to frontend code are public. Never put private API keys, database credentials, or AWS secrets in frontend environment variables.

## 12. Running the Application

Start the development server:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## 13. API Integration

The frontend depends on the backend for operations such as:

- User authentication.
- Shop discovery.
- Document upload.
- Order placement.

The backend repository contains the server-side implementation and API logic.

Refer to the [Printerly Backend Repository](https://github.com/PSD24-art/Printerly-ts-server) for backend documentation and endpoint details.

## 14. Authentication Flow

Printerly uses cookie-based authentication.

At a high level:

1. The customer submits their login or signup details.
2. The frontend sends the authentication request to the backend.
3. The backend handles authentication and establishes the authentication cookie.
4. The frontend uses the authenticated session when accessing protected functionality.
5. Customers can proceed with order placement after authentication.

The exact cookie configuration and session-validation mechanism are handled by the backend.

## 15. Document Upload Flow

The frontend allows customers to upload PDF documents as part of the printing workflow.

The uploaded document is associated with the selected printing shop and the order-placement process.

The backend handles document processing and Amazon S3 storage.

See the backend README for the implementation details of document handling and storage.

## 16. Testing

Postman is used to test backend API endpoints and verify API behavior.

Frontend-specific automated testing should be documented here once a testing framework and test cases are configured.

## 17. Future Improvements

Potential improvements for the application include:

- More advanced document preview functionality.
- Additional document-format support.
- Improved order-status visibility.
- Enhanced shop discovery and filtering.
- Online payment integration.
- Improved automated frontend testing.
- Accessibility and performance improvements.

## 18. Related Repository

**Printerly Backend**

https://github.com/PSD24-art/Printerly-ts-server

The backend repository contains the REST API, authentication logic, database integration, and document-storage functionality.

---

**Printerly — Print smarter. Order simpler.**
