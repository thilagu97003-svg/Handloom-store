# Handloom Crafts — Full-Stack AI E-Commerce Platform

A modern full-stack e-commerce web application dedicated to authentic handloom products, built with **React (Vite)**, **Django REST Framework**, **PostgreSQL**, a **Simulated Checkout & Payment Flow**, and an integrated **AI Shopping & Support Assistant**.

---

## Key Features

### Storefront & Shopping Experience
* **Product Catalog & Discovery:** Browse handloom products by categories, active offers, seasonal banners, and curated collections.
* **Cart & Checkout Flow:** Dynamic cart management, coupon code validation with minimum order rules, shipping charge & free-shipping threshold calculation.
* **Payment Integration:** End-to-end checkout flow running in **Mock Payment Mode** for seamless order simulation and testing (with modular architecture ready for Razorpay gateway integration).
* **Order Management & Tracking:** Real-time order status updates (`Placed`, `Packed`, `Shipped`, `Delivered`), courier & tracking ID details, order cancellation, and refund status tracking.

### AI Shopping & Support Agent
* **Context-Aware Store Assistant:** Built-in AI assistant (`core/agent.py`) capable of answering queries about live product catalog, active coupons, ongoing discounts, shipping policies, and personalized order/refund status for logged-in users.

### Authentication & Security
* **JWT Authentication:** Secure login, registration, and token refresh/blacklist flows using `djangorestframework-simplejwt`.
* **OTP & Email Notifications:** SMTP email integration for OTP verification, order updates, and customer contact inquiries with API rate limiting.

### Admin Control
* **Custom Django Admin Panel:** End-to-end management of products, categories, banners, promotional offers, discount coupons, customer orders, refunds, and site-wide shipping/contact configurations.

---

## Tech Stack

* **Frontend:** React, Vite, JavaScript, CSS3
* **Backend:** Python, Django 6.1, Django REST Framework, SimpleJWT
* **Database:** PostgreSQL (Production) / SQLite (Local Development)
* **Payments & Services:** Mock Payment Gateway (Razorpay-ready), SMTP Email, WhiteNoise
* **Deployment:** Vercel (Frontend) & Render (Backend + PostgreSQL)

---

## Project Structure

```text
handloom-store/
├── backend/
│   ├── accounts/          # Custom user model, JWT auth, OTP & profile management
│   ├── config/            # Project settings, root URLs, WSGI/ASGI configuration
│   ├── core/              # AI shopping agent, banners, offers, site settings & contact
│   ├── orders/            # Cart, checkout, payment verification, tracking & refunds
│   ├── store/             # Handloom product catalog, categories & coupons
│   ├── seed_images/       # Sample handloom product & banner assets
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/               # Modular React components, pages, services & styles
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## Local Setup & Installation

### 1. Clone the Repository
```bash
git clone [https://github.com/thilagu97003-svg/handloom-store.git](https://github.com/thilagu97003-svg/handloom-store.git)
cd handloom-store
```

### 2. Backend Setup (Django)
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

Create a `.env` file inside `backend/` with the required environment variables:
```env
SECRET_KEY=your_django_secret_key
DEBUG=True
PAYMENT_PROVIDER=mock
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_APP_PASSWORD=your_app_password
```

Run migrations, seed initial store data, and start the server:
```bash
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

### 3. Frontend Setup (React + Vite)
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
The frontend will run at `http://localhost:5173` and connect to the Django API at `http://127.0.0.1:8000`.

---

## API Overview

| Endpoint Prefix | Module | Description |
| :--- | :--- | :--- |
| `/api/auth/` | `accounts` | User registration, JWT login, token refresh & OTP verification |
| `/api/` | `store` | Product listings, categories, search & coupon validation |
| `/api/` | `orders` | Checkout, mock payment verification, order history & refund tracking |
| `/api/` | `core` | AI shopping assistant, banners, offers & contact form |
| `/admin/` | `admin` | Store administration dashboard |