Here is a comprehensive `README.md` file for your GitHub repository based on your project's structure and backend code.

```markdown
# ClinicCare - Clinic Management System

A web-based healthcare management system designed to streamline clinic operations. ClinicCare provides dedicated role-based interfaces for Patients, Receptionists, and Doctors, along with a robust queue and token management system.

## 🌟 Features

- **Role-Based Access Control:** Dedicated dashboards and functionalities for:
  - **Patients:** Request consultation tokens and view queue status.
  - **Receptionists:** Approve token requests, manage the queue, and call the next patient.
  - **Doctors:** Conduct consultations and complete patient appointments.
- **Secure Authentication:** 
  - JWT-based authentication with 12-hour expiration.
  - Password hashing using `bcryptjs`.
  - Rate limiting on authentication routes to prevent brute-force attacks.
- **OTP Verification System:** Simulated SMS OTP verification for new patient and clinic registrations.
- **Real-time Queue Management:** In-memory queue state handling pending requests, approved tokens, and active consultations.
- **Clinic Registration:** Streamlined onboarding for new clinics, automatically provisioning Admin (Receptionist) and Doctor accounts.

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (with role-specific pages)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (via Mongoose)
- **Security:** `jsonwebtoken` (JWT), `bcryptjs`, `express-rate-limit`

## 📁 Project Structure

```text
├── public/                 # Frontend static assets
│   ├── doctor.html/js/css  # Doctor dashboard
│   ├── patient.html/js/css # Patient dashboard
│   ├── receptionist.*      # Receptionist dashboard
│   ├── login.*             # Authentication UI
│   ├── signup.*            # Patient registration UI
│   └── register-clinic.*   # Clinic onboarding UI
├── server.js               # Express application entry point & API routes
├── setup-db.js             # Database seeding/setup script
└── package.json            # Project metadata and dependencies
```

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v14 or higher)
- [MongoDB](https://www.mongodb.com/try/download/community) (running locally or a MongoDB Atlas URI)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/clinic-management-system.git
   cd clinic-management-system
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Setup:**
   Create a .env file in the root directory and add the following variables:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/clinic-db
   JWT_SECRET=your_super_secret_jwt_key
   ```

4. **Initialize the Database (Optional):**
   If you need initial dummy data, run the setup script:
   ```bash
   node setup-db.js
   ```

5. **Start the Server:**
   ```bash
   npm start
   # or `node server.js`
   ```
   The application will be running at `http://localhost:3000`.

## 🔌 API Endpoints Summary

### Authentication & Registration
- `POST /api/login` - Authenticate user and receive JWT.
- `POST /api/register-patient` - Register a new patient and trigger OTP.
- `POST /api/register-clinic` - Register a clinic + admin/doctor accounts.
- `POST /api/verify-otp` - Verify phone number via OTP.

### Queue Management (Protected)
- `GET /api/state` - Fetch current queue and pending requests.
- `POST /api/request-token` - (Patient) Request a spot in the queue.
- `POST /api/approve-token` - (Receptionist) Approve a token entering the active queue.
- `POST /api/call-next` - (Receptionist) Call the next patient to the doctor's room.
- `POST /api/complete-consultation` - (Doctor) Mark the current consultation as complete.
- `POST /api/reset` - (Receptionist/Doctor) Clear the queue state.

## 📄 License
This project is licensed under the MIT License.
```

