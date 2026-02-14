# Arise - Calorie & Fitness Tracker

A full-stack mobile calorie tracking app built with React Native (Expo) and Node.js/Express/MongoDB.

## Features

- **Calorie Counter** - Track food intake with 200+ item database (including Indian foods)
- **Custom Foods** - Save your own foods with custom ingredients for quick reuse
- **Exercise Logger** - Log workouts with 100+ exercises, auto-calculate calories burned
- **Water Tracker** - Animated water fill visualization with quick-add buttons
- **TDEE Calculator** - BMR/TDEE calculation with goal-based calorie targets
- **Weight Progress** - Track weight over time with SVG charts
- **Roadmaps** - Pre-built fitness roadmaps (Fat Loss, Muscle Building, Maintenance)
- **Achievements** - Gamification with badges and streaks
- **Dark Mode** - Full dark theme support
- **Macro Tracking** - Protein, carbs, and fat tracking with daily targets

## Tech Stack

- **Frontend**: React Native + Expo SDK 54
- **Backend**: Node.js + Express.js
- **Database**: MongoDB with Mongoose
- **Auth**: JWT-based authentication
- **Animations**: React Native Reanimated + Animated API

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- Expo Go app on your phone (for development)

### Backend Setup

```bash
cd backend
npm install
# Edit .env with your MongoDB URI
npm run dev
```

### Mobile App Setup

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go app on your phone.

### Environment Variables (backend/.env)

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/arise
JWT_SECRET=your_secret_key_here
JWT_EXPIRE=30d
```

## Building APK

1. Install EAS CLI: `npm install -g eas-cli`
2. Login to Expo: `eas login`
3. Build APK: `cd mobile && eas build --platform android --profile preview`
4. Download APK and install on your phone

## Deploying Backend

1. Push backend code to GitHub
2. Deploy to Railway/Render (free tier)
3. Set up MongoDB Atlas (free tier)
4. Update `mobile/src/services/api.js` with your deployed backend URL
5. Rebuild APK

## Project Structure

```
Arise/
  backend/           # Express.js API server
    src/
      config/        # Database connection
      controllers/   # Route handlers
      data/          # Food & exercise databases
      middleware/    # Auth & error handling
      models/        # Mongoose schemas
      routes/        # API routes
      utils/         # Helper functions
    server.js        # Entry point

  mobile/            # React Native Expo app
    src/
      components/    # Reusable UI components
      context/       # Auth & theme providers
      navigation/    # React Navigation setup
      screens/       # All app screens
      services/      # API service layer
      utils/         # Theme, helpers
    App.js           # Entry point
```
