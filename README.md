# CivicTrack

A civic issue reporting platform developed for the "Odoo x CGC Mohali Hackathon 2025".

## Overview

CivicTrack allows users to report and track civic issues such as potholes, garbage, streetlights, etc. by:
- Uploading photos
- Geotagging locations
- Assigning categories
- Reporting anonymously if desired

The application works on both mobile and web, with a public view of nearby issues even without login.

## Features

- **User Authentication**: Secure login and registration system
- **Issue Reporting**: Report civic issues with photos and location
- **Anonymous Reporting**: Option to report issues anonymously
- **Public Viewing**: View nearby issues without logging in
- **Issue Tracking**: Track the status of reported issues
- **Profile Management**: Edit user profile information
- **Mobile-Friendly Design**: Responsive design for all devices

## Technology Stack

- **Frontend**: EJS, CSS
- **Backend**: Node.js, Express
- **Database**: PostgreSQL
- **Middleware**: body-parser, express-session

## Screens

### 1. User Login Page
- Username and password fields
- Login button
- Register link for new users
- CivicTrack branding

### 2. User Home Page
- My Issues section
- Nearby Issues section (publicly viewable)
- Report New Issue button
- Edit Profile option

### 3. Report New Issue
- Category dropdown
- Description text area
- Location input (GPS or manual)
- Photo upload (3-5 images)
- Anonymous reporting checkbox
- Submit button

### 4-9. Issue Details Pages
- Issue title and category
- Location information
- Status badge (Reported, In Progress, Resolved)
- Date reported
- Distance from user
- Description
- Images

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Set up the database:
   - Create a PostgreSQL database named `civictrack`
   - Update the `.env` file with your database credentials
   - Run the schema.sql file to create tables:
     ```
     psql -U <username> -d civictrack -f schema.sql
     ```

4. Start the server:
   ```
   npm start
   ```

5. Visit `http://localhost:3000` in your browser

## Quick Start

### Using Startup Scripts

For Linux/Mac users:
```bash
./start.sh
```

For Windows users:
```bash
start.bat
```

These scripts will automatically:
- Check if Node.js and PostgreSQL are installed
- Install Node.js dependencies if needed
- Create the database if it doesn't exist
- Apply the schema to the database
- Start the server

## Environment Variables

Create a `.env` file with the following variables:

```
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=civictrack
DB_PASSWORD=your_postgres_password
DB_PORT=5432
PORT=3000
SESSION_SECRET=your_session_secret
```

## Usage

1. Register for a new account or login with existing credentials
2. Report new civic issues using the "Report New Issue" button
3. View your reported issues in the "My Issues" section
4. Browse nearby issues in the "Nearby Issues" section
5. Edit your profile information as needed

## API Endpoints

- `GET /` - Home page with nearby issues
- `GET /login` - Login page
- `POST /login` - Login handler
- `GET /register` - Registration page
- `POST /register` - Registration handler
- `GET /home` - User dashboard
- `GET /report` - Report new issue page
- `POST /report` - Report new issue handler
- `GET /issue/:id` - Issue details page
- `GET /profile` - User profile page
- `POST /profile` - Update profile handler
- `GET /logout` - Logout handler

## Contributing

This project was developed as part of the Odoo x CGC Mohali Hackathon 2025. Contributions are welcome!

## License

This project is licensed under the MIT License.
