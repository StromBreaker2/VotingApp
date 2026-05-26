# Voting Application

This is a backend application for a voting system where users can vote for candidates. It provides functionalities for user authentication, candidate management, and voting.

## Features

- User sign up and login with Aadhar Card Number and password
- User can view the list of candidates
- User can vote for a candidate (only once)
- Admin can manage candidates (add, update, delete)
- Admin cannot vote
- Browser frontend served by the Express app

## Technologies Used

- Node.js
- Express.js
- MongoDB
- JSON Web Tokens (JWT) for authentication
- HTML, CSS, and JavaScript frontend

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Prince-1501/voting_app.git
   cd voting_app
   npm install
   ```

2. Create a `.env` file:

   ```bash
   MONGODB_URL=mongodb+srv://<username>:<password>@<cluster-url>/voting_app?retryWrites=true&w=majority
   MONGODB_URL_LOCAL=mongodb://127.0.0.1:27017/voting_app
   JWT_SECRET=your_jwt_secret
   PORT=3000
   ```

   Use `MONGODB_URL` for MongoDB Atlas. `MONGODB_URL_LOCAL` is only a local development fallback.

3. Start the app:

   ```bash
   npm start
   ```

4. Open the frontend:

   ```text
   http://localhost:3000
   ```


# API Endpoints

## Authentication

### Sign Up
- `POST /user/signup`: Sign up a user

### Login
- `POST /user/login`: Login a user

## Candidates

### Get Candidates
- `GET /candidate`: Get the list of candidates

### Add Candidate
- `POST /candidate`: Add a new candidate (Admin only)

### Update Candidate
- `PUT /candidate/:id`: Update a candidate by ID (Admin only)

### Delete Candidate
- `DELETE /candidate/:id`: Delete a candidate by ID (Admin only)

## Voting

### Get Vote Count
- `GET /candidate/vote/count`: Get the count of votes for each candidate

### Vote for Candidate
- `POST /candidate/vote/:id`: Vote for a candidate (User only)

## User Profile

### Get Profile
- `GET /user/profile`: Get user profile information

### Change Password
- `PUT /user/profile/password`: Change user password
