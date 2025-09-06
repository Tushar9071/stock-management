# NextStock - Stock Management System

A comprehensive stock management application built with Next.js, featuring dual authentication (Email OTP + Google), modern UI/UX, and robust backend functionality.

## 🚀 Features

### Authentication

- **Email OTP Authentication**: Secure 6-digit OTP sent via email
- **Google OAuth**: Firebase-powered Google sign-in
- **JWT-based Sessions**: Secure session management with HTTP-only cookies
- **Rate Limiting**: Protection against brute force attacks

### Core Functionality

- **Product Management**: CRUD operations with SKU, pricing, stock levels
- **Category Management**: Hierarchical category structure
- **Supplier Management**: Comprehensive supplier information
- **Purchase Orders**: Track incoming inventory
- **Sales Management**: Multi-product POS-style sales interface with shopping cart
- **PDF Bill Generation**: Professional invoice generation with print and download capabilities
- **Inventory Reports**: Export capabilities (CSV/PDF)
- **Audit Logging**: Track all user actions
- **Role-Based Access Control**: ADMIN, MANAGER, CASHIER roles with granular permissions

### UI/UX

- **Modern Design**: Clean, professional interface
- **Responsive**: Mobile-first design approach
- **Accessibility**: ARIA compliant, keyboard navigation
- **Dark Mode**: Automatic theme switching
- **Real-time Updates**: Optimistic UI updates

## 🛠 Tech Stack

### Frontend

- **Next.js 15** (App Router)
- **TypeScript**
- **TailwindCSS** for styling
- **Radix UI** components
- **React Query** for state management
- **Firebase JS SDK** for Google auth
- **jsPDF** for PDF generation
- **html2canvas** for HTML to canvas conversion
- **react-to-print** for print functionality

### Backend

- **Next.js API Routes**
- **Prisma ORM** with PostgreSQL
- **Firebase Admin SDK** for token verification
- **Nodemailer** for email delivery
- **JWT** for session management

### Database

- **PostgreSQL** (primary database)
- **Redis** (optional, for rate limiting)

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL database
- SMTP email service (Gmail, SendGrid, etc.)
- Firebase project (for Google auth)

## 🚀 Quick Start

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Environment Setup

Configure your `.env` file with the provided template:

```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/nextstock_db"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-here"

# Email (SMTP)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Firebase (for Google Auth)
FIREBASE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"your-project",...}'
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project-id"
# ... other Firebase config
```

### 3. Database Setup

Generate Prisma client and run migrations:

```bash
npx prisma generate
npx prisma db push
```

### 4. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## 📧 Email Configuration

### Gmail Setup

1. Enable 2-factor authentication
2. Generate an App Password
3. Use your Gmail address and App Password in the environment variables

### Other SMTP Providers

- **SendGrid**: Use SMTP with API key
- **Mailgun**: Configure SMTP settings
- **Amazon SES**: Use SMTP credentials

## 🔥 Firebase Setup

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Authentication > Google provider

### 2. Get Configuration

- **Client Config**: Project Settings > General > Your apps
- **Admin SDK**: Project Settings > Service Accounts > Generate private key

### 3. Configure Authentication

- Add authorized domains in Firebase Console
- Set up OAuth consent screen in Google Cloud Console

## 🔐 Security Features

### Authentication Security

- Hashed OTP storage (bcrypt)
- Short-lived OTPs (5 minutes)
- Attempt limiting (3 tries per OTP)
- Rate limiting per email/IP
- Secure HTTP-only cookies
- Firebase token verification

### Data Protection

- Input validation and sanitization
- Parameterized database queries
- CORS configuration
- Environment variable protection

## 📱 API Endpoints

### Authentication

- `POST /api/auth/send-otp` - Send OTP to email
- `POST /api/auth/verify-otp` - Verify OTP and login
- `POST /api/auth/firebase-verify` - Google sign-in verification
- `POST /api/auth/logout` - Sign out user
- `GET /api/auth/me` - Get current user

### Core Features (Protected)

- `GET|POST|PUT|DELETE /api/products` - Product management
- `GET|POST|PUT|DELETE /api/categories` - Category management
- `GET|POST|PUT|DELETE /api/suppliers` - Supplier management
- `GET|POST|PUT|DELETE /api/purchases` - Purchase management
- `GET|POST|PUT|DELETE /api/sales` - Sales management
- `GET /api/reports/*` - Report generation

## 🚀 Deployment

### Vercel (Recommended)

1. Connect your GitHub repository
2. Configure environment variables
3. Deploy with automatic CI/CD

### Docker

```bash
# Build image
docker build -t nextstock .

# Run container
docker run -p 3000:3000 nextstock
```

## 🔧 Current Status

✅ **Completed Features:**

- Authentication system (Email OTP + Google OAuth)
- Database schema with Prisma
- Basic UI components and styling
- Middleware for route protection
- Dashboard layout and structure
- Complete CRUD API endpoints for products, categories, suppliers, sales
- Product management interface with search and filtering
- Multi-product sales workflow with shopping cart
- PDF bill generation with professional invoice template
- Print and download functionality for bills
- Role-based access control (ADMIN, MANAGER, CASHIER)
- Modern glassmorphism UI with responsive design
- Real-time stock validation and inventory tracking

🚧 **Next Steps:**

1. Add comprehensive reporting and analytics
2. Implement purchase order management
3. Set up email notifications for low stock alerts
4. Add barcode scanning functionality
5. Implement advanced filtering and search
6. Add comprehensive error handling
7. Implement testing suite

## 📄 Bill Generation Features

- **Professional Invoice Template**: Clean, branded invoice layout
- **PDF Generation**: High-quality PDF export using jsPDF
- **Direct Printing**: Browser-based printing functionality
- **Bill Preview**: Modal preview before download/print
- **Historical Bills**: Generate bills for past sales
- **Multi-Product Support**: Itemized listing with quantities and totals
- **Tax Calculations**: Automatic tax computation and display

### How to Use Bill Generation

1. **Complete a Sale**:

   - Navigate to Sales page
   - Add products to cart using the "Add to Cart" button
   - Adjust quantities as needed
   - Click "Complete Sale"

2. **Generate Bill**:

   - After sale completion, bill preview automatically appears
   - Or click "View Bill" on any past sale

3. **Print/Download**:
   - Use "Print" button for direct printing
   - Use "Download PDF" to save invoice as PDF
   - Click "Close" to dismiss the bill preview

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

**NextStock** - Professional stock management made simple. 📦✨
