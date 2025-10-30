# Troubleshooting Guide

## Issue: 404 Error on `/api/auth/register`

### Root Cause
The frontend is trying to call the API but getting a 404 error. This is typically caused by:
1. Environment variables not being loaded
2. Frontend server needs restart after `.env` changes
3. Browser caching old API URL

### Solution

#### Step 1: Verify Backend is Running
The backend should be running on port 8000.

Test directly with curl:
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test123","name":"Test User"}'
```

Expected response (validation error is OK - means endpoint works):
```json
{"message":"User registered successfully"}
```

#### Step 2: Check Environment Variables

**Backend** (`backend/.env`):
```env
PORT=8000
NODE_ENV=development
MONGO_URI="mongodb+srv://shreyurade_db_user:SLR%401123@teamsynccluster.vkcql70.mongodb.net/teamsync_db"
SESSION_SECRET="my-super-secret-session-key"
SESSION_EXPIRES_IN="1d"
FRONTEND_ORIGIN=http://localhost:5173
```

**Frontend** (`client/.env`):
```env
VITE_API_BASE_URL="http://localhost:8000/api"
```

#### Step 3: Restart Frontend Server
```bash
# Stop the current server (Ctrl+C)
cd client
npm run dev
```

#### Step 4: Clear Browser Cache
- **Chrome/Edge**: `Ctrl + Shift + R` or `Ctrl + F5`
- **Firefox**: `Ctrl + Shift + R`
- **Or**: Open DevTools (F12) → Right-click refresh → "Empty Cache and Hard Reload"

#### Step 5: Verify in Browser Console
Open browser DevTools console (F12) and run:
```javascript
console.log(import.meta.env.VITE_API_BASE_URL)
// Should output: http://localhost:8000/api
```

### Common Fixes

#### Fix 1: CORS Error
If you see CORS errors, verify:
- Backend `.env` has: `FRONTEND_ORIGIN=http://localhost:5173`
- Frontend is running on: `http://localhost:5173` (not `http://127.0.0.1:5173`)

#### Fix 2: Connection Refused
- Ensure backend is running: `cd backend && npm run dev`
- Check port 8000 is available: `netstat -ano | findstr :8000`

#### Fix 3: Wrong API URL
Check the axios client configuration:
```typescript
// client/src/lib/axios-client.ts
const baseURL = import.meta.env.VITE_API_BASE_URL; // Should be http://localhost:8000/api
```

### Testing the Full Flow

1. **Start Backend**:
```bash
cd backend
npm run dev
# Should see: "Server listening on port 8000 in development"
```

2. **Start Frontend**:
```bash
cd client
npm run dev
# Should see: "Local: http://localhost:5173/"
```

3. **Test Registration**:
   - Go to: http://localhost:5173/register
   - Fill in the form
   - Submit
   - Should work without 404 errors

### Debug Network Request

In Chrome DevTools:
1. Open **Network** tab
2. Try to register
3. Look for the request to `/auth/register`
4. Check:
   - **Request URL**: Should be `http://localhost:8000/api/auth/register`
   - **Status Code**: Should be 200 or 400 (validation), NOT 404
   - **Response**: Should contain JSON data

### Still Not Working?

If the issue persists after all steps:

1. **Completely stop both servers** (Ctrl+C)
2. **Clear all node_modules** and reinstall:
```bash
cd backend
rm -rf node_modules package-lock.json
npm install

cd ../client
rm -rf node_modules package-lock.json
npm install
```

3. **Restart everything**:
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

4. **Open a fresh incognito/private browser window**
   - This ensures no cached data
   - Go to: http://localhost:5173

### Contact Support

If none of the above works, provide:
- Screenshot of browser Network tab showing the failed request
- Backend console logs
- Frontend console logs (F12)
- Your `.env` files (without sensitive data)
