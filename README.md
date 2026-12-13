# Full Authentication and Authorization API

A RESTful authentication API built with Node.js, Express, MongoDB, Mongoose, JSON Web Tokens, and Gmail OAuth2 email delivery. It supports account registration with email OTP verification, login, access-token retrieval, refresh-token rotation, and logout across one or all sessions.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How Authentication Works](#how-authentication-works)
- [Environment Variables](#environment-variables)
- [Installation and Running](#installation-and-running)
- [API Base URL](#api-base-url)
- [API Routes](#api-routes)
- [Request and Response Examples](#request-and-response-examples)
- [Data Models](#data-models)
- [Security and Configuration Notes](#security-and-configuration-notes)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

## Features

- Register a user with username, email, and password.
- Reject duplicate usernames or email addresses.
- Hash passwords with SHA-256.
- Send a six-digit email OTP after registration.
- Store OTP values as SHA-256 hashes.
- Verify an account by email and OTP.
- Require verified accounts to log in.
- Issue short-lived JWT access tokens.
- Issue seven-day JWT refresh tokens.
- Store refresh-token hashes instead of raw refresh tokens.
- Store session metadata, including IP address and user agent.
- Revoke individual sessions during logout.
- Revoke all active sessions for a user during logout-all.
- Retrieve the authenticated user's username and email.
- Rotate refresh tokens when requesting a new access token.
- Use HTTP-only, secure, same-site-strict refresh-token cookies.
- Log HTTP requests through Morgan.
- Parse JSON request bodies and cookies.
- Send OTP emails through Gmail OAuth2 and Nodemailer.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| ES Modules | Modern module syntax (`import` / `export`) |
| Express 5 | HTTP server and routing |
| Mongoose 9 | MongoDB object modeling |
| MongoDB | Persistent storage |
| jsonwebtoken | JWT creation and verification |
| cookie-parser | Read refresh-token cookies |
| Morgan | Development HTTP request logging |
| Nodemailer | Send email through Gmail |
| dotenv | Load environment variables |
| crypto | Password, OTP, and refresh-token hashing |

## Project Structure

```text
.
├── src/
│   ├── app.js                 # Express app and global middleware
│   ├── config/
│   │   ├── config.js          # Environment variable validation and export
│   │   └── db.js              # MongoDB connection
│   ├── controllers/
│   │   └── auth.controller.js # Registration, login, token, and logout logic
│   ├── models/
│   │   ├── otp.model.js       # OTP records
│   │   ├── session.model.js   # Login sessions and revocation state
│   │   └── user.model.js      # User accounts
│   ├── routes/
│   │   └── auth.routes.js     # Authentication endpoints
│   ├── services/
│   │   └── email.service.js   # Gmail OAuth2 and Nodemailer service
│   └── utils/
│       └── util.js            # OTP generation and OTP email HTML
├── .env                       # Local environment configuration (not committed)
├── .gitignore
├── package.json
├── package-lock.json
├── server.js                  # Database connection and server startup
└── README.md
```

## How Authentication Works

### Registration and Verification

1. `POST /api/auth/register` receives `username`, `email`, and `password`.
2. The API checks whether the username or email already exists.
3. The password is converted to a SHA-256 hex digest.
4. A user is created with `verified: false`.
5. A random six-digit OTP is generated.
6. The OTP is hashed and saved in the `otps` collection with the user's ID.
7. The plain OTP is sent to the user's email in text and HTML formats.
8. `POST /api/auth/verify-email` validates the email and OTP hash.
9. The matching user is marked `verified: true`.
10. All OTP records for that user are deleted.

### Login

1. `POST /api/auth/login` receives `email` and `password`.
2. The API looks up the user and confirms that the account is verified.
3. The submitted password is hashed and compared with the stored password hash.
4. A refresh token valid for seven days is signed with `JWT_SECRET`.
5. The refresh token is SHA-256 hashed and saved as a session.
6. The session stores the user ID, hashed refresh token, IP address, user agent, and revocation state.
7. A separate access token valid for 15 minutes is signed.
8. The refresh token is placed in an HTTP-only cookie.
9. The response also returns the access token.

### Accessing Protected Data

Send the access token in the `Authorization` header:

```http
Authorization: Bearer <access-token>
```

The `get-me` controller verifies the JWT and loads the user from the ID contained in the token.

### Refreshing and Logging Out

- `GET /api/auth/refresh-token` reads the refresh-token cookie.
- The refresh token must verify successfully and match an active session.
- A new access token is returned.
- The session's refresh-token hash is replaced with a hash of a newly generated refresh token.
- `GET /api/auth/logout` revokes the session represented by the refresh-token cookie.
- `GET /api/auth/logout-all` revokes every active session associated with the user.

## Environment Variables

Create a `.env` file in the project root:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/authentication
JWT_SECRET=replace-with-a-long-random-secret

GOOGLE_USER=your-gmail-address@gmail.com
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_REFRESH_TOKEN=your-google-oauth-refresh-token
```

The application will fail to start if any of these variables is missing:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Signs and verifies access and refresh JWTs |
| `GOOGLE_USER` | Gmail account used as the sender |
| `GOOGLE_CLIENT_ID` | Google OAuth2 client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth2 client secret |
| `GOOGLE_REFRESH_TOKEN` | Google OAuth2 refresh token |

Never commit `.env`, OAuth credentials, database credentials, or JWT secrets.

## Installation and Running

### Prerequisites

- Node.js
- npm
- MongoDB running locally or an accessible MongoDB connection string
- A Gmail OAuth2 setup with a valid client ID, client secret, and refresh token

### Steps

```bash
git clone <your-repository-url>
cd Full-Authentication-and-Authorization
npm install
```

Create `.env` using the variables above, then start the API:

```bash
npm run dev
```

The server listens on:

```text
http://localhost:3000
```

The application logs the MongoDB connection state and email transporter status during startup.

## API Base URL

```text
http://localhost:3000/api/auth
```

## API Routes

| Method | Endpoint | Authentication | Description |
|---|---|---:|---|
| `POST` | `/register` | No | Create an unverified user and send an OTP email |
| `POST` | `/verify-email` | No | Verify an account with email and OTP |
| `POST` | `/login` | No | Verify credentials and create a session |
| `GET` | `/get-me` | Bearer access token | Return the logged-in user's username and email |
| `GET` | `/refresh-token` | Refresh-token cookie | Rotate the refresh token and return a new access token |
| `GET` | `/logout` | Refresh-token cookie | Revoke the current session |
| `GET` | `/logout-all` | Refresh-token cookie | Revoke all sessions belonging to the user |

All routes are mounted under `/api/auth`.

### 1. Register

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "username": "avi",
  "email": "avi@example.com",
  "password": "StrongPassword123"
}
```

Success status: `201 Created`

```json
{
  "message": "user register seccusfully",
  "user": {
    "username": "avi",
    "email": "avi@example.com",
    "verified": false
  }
}
```

Possible duplicate status: `409 Conflict`

### 2. Verify Email

```http
POST /api/auth/verify-email
Content-Type: application/json
```

```json
{
  "email": "avi@example.com",
  "otp": "123456"
}
```

Success status: `200 OK`

```json
{
  "message": "Email verified successfully",
  "user": {
    "username": "avi",
    "email": "avi@example.com",
    "verified": true
  }
}
```

Invalid OTP status: `400 Bad Request`

### 3. Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "avi@example.com",
  "password": "StrongPassword123"
}
```

Success status: `201 Created`

```json
{
  "message": "user login seccusfully",
  "user": {
    "username": "avi",
    "email": "avi@example.com"
  },
  "accessToken": "<jwt-access-token>"
}
```

The response sets a `refreshToken` HTTP-only cookie.

### 4. Get Current User

```http
GET /api/auth/get-me
Authorization: Bearer <jwt-access-token>
```

Success status: `200 OK`

```json
{
  "message": "User fetch successfully",
  "user": {
    "username": "avi",
    "email": "avi@example.com"
  }
}
```

### 5. Refresh Access Token

```http
GET /api/auth/refresh-token
Cookie: refreshToken=<jwt-refresh-token>
```

Success status: `200 OK`

```json
{
  "message": "accessToken is created successfully",
  "accessToken": "<new-jwt-access-token>"
}
```

The response also replaces the refresh-token cookie.

### 6. Logout

```http
GET /api/auth/logout
Cookie: refreshToken=<jwt-refresh-token>
```

Success status: `200 OK`

```json
{
  "message": "User Logout Successfully"
}
```

### 7. Logout From All Devices

```http
GET /api/auth/logout-all
Cookie: refreshToken=<jwt-refresh-token>
```

Success status: `200 OK`

```json
{
  "message": "User Logout from All devices Successfully"
}
```

## Request and Response Examples

The following sequence demonstrates the complete local API flow.

```bash
# Register
curl -i -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "avi",
    "email": "avi@example.com",
    "password": "StrongPassword123"
  }'

# Verify email
curl -i -X POST http://localhost:3000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "avi@example.com",
    "otp": "123456"
  }'

# Login and save cookies
curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "avi@example.com",
    "password": "StrongPassword123"
  }'

# Get the current user
curl -i http://localhost:3000/api/auth/get-me \
  -H "Authorization: Bearer <jwt-access-token>"

# Refresh the access token
curl -i -b cookies.txt -c cookies.txt \
  http://localhost:3000/api/auth/refresh-token

# Logout from this session
curl -i -b cookies.txt -c cookies.txt \
  http://localhost:3000/api/auth/logout

# Logout from every session
curl -i -b cookies.txt -c cookies.txt \
  http://localhost:3000/api/auth/logout-all
```

## Data Models

### User

Collection: `users`

| Field | Type | Requirements |
|---|---|---|
| `username` | String | Required and unique |
| `email` | String | Required and unique |
| `password` | String | Required; stored as a SHA-256 digest |
| `verified` | Boolean | Defaults to `false` |

### Session

Collection: `sessions`

| Field | Type | Requirements |
|---|---|---|
| `user` | ObjectId | References the user |
| `refreshTokenHash` | String | Required |
| `ip` | String | Required |
| `userAgent` | String | Required |
| `revoked` | Boolean | Defaults to `false` |
| `createdAt` | Date | Added automatically |
| `updatedAt` | Date | Added automatically |

### OTP

Collection: `otps`

| Field | Type | Requirements |
|---|---|---|
| `email` | String | Required |
| `otpHash` | String | SHA-256 hash of the six-digit OTP |
| `user` | ObjectId | References the user |
| `createdAt` | Date | Added automatically |
| `updatedAt` | Date | Added automatically |

OTP records are deleted after successful email verification. No separate OTP expiry field or TTL index is currently configured.

## Security and Configuration Notes

- Passwords and OTPs are hashed before storage.
- Refresh tokens are stored only as hashes in sessions.
- Access tokens expire after 15 minutes.
- Refresh tokens expire after seven days.
- Refresh-token cookies are configured with:
  - `httpOnly: true`
  - `secure: true`
  - `sameSite: "strict"`
  - seven-day maximum age
- Because the cookie is marked `secure`, HTTPS or a trusted HTTPS reverse proxy is required for browsers to send it. This is especially relevant for browser clients in production.
- The refresh-token cookie is cleared by logout endpoints with `res.clearCookie`.
- The session model tracks IP address and user agent for login/session context.
- Duplicate username and email checks are performed by application logic and also backed by unique schema fields.
- The OTP HTML template is generated by `src/utils/util.js`.
- The project currently uses SHA-256 for password storage without a per-password salt or a dedicated password-hashing algorithm. A production system should evaluate Argon2, bcrypt, or scrypt.
- The project does not currently include centralized request validation or global error-handling middleware.
- The project does not currently include an OTP resend endpoint or automatic OTP expiration.
- There are no automated tests or test script configured yet.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start `server.js` |
| `npm test` | Not implemented; the package currently prints an error |

## Troubleshooting

### MongoDB connection fails

- Confirm MongoDB is running.
- Confirm `MONGO_URI` is correct.
- Confirm database credentials and network access if using a hosted MongoDB service.

### Application exits at startup

The configuration module requires all variables listed in [Environment Variables](#environment-variables). Confirm `.env` is in the project root and contains every required key.

### OTP email is not delivered

- Confirm Gmail OAuth2 credentials are valid.
- Confirm `GOOGLE_REFRESH_TOKEN` has not expired or been revoked.
- Confirm `GOOGLE_USER` is the authorized Gmail sender.
- Check the console output from the Nodemailer transporter and `sendEmail` service.

### Refresh or logout cannot find a session

- Make sure the `refreshToken` cookie is being sent.
- Make sure the cookie is not blocked by browser HTTPS, domain, or same-site rules.
- Confirm the session has not already been revoked.
- Confirm `JWT_SECRET` matches the secret used when the token was created.

### Access token is rejected

- Send it as `Authorization: Bearer <access-token>`.
- Confirm it is less than 15 minutes old.
- Confirm `JWT_SECRET` has not changed.
