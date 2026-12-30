# Swasth Setu (Review 2: modules 1-3)

## Run
Needs Node.js 18+ and internet. Windows: double-click start.bat. Or:

    cd backend
    npm install
    npm start

Open http://localhost:5000 in Chrome.

## Demo
1. Register a patient. Register a doctor with code DOC123.
2. Open two tabs: log in as patient in one, doctor in the other.
3. Patient books a token; doctor marks it serving (patient screen updates live).
4. Doctor adds a record with the patient's Health ID; patient reloads and logs in to see it.

Data resets on restart. To keep it, set MONGO_URI to your MongoDB or Atlas link.
OTP is shown on screen for demo purposes.
