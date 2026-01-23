# Google OAuth Setup Guide

## Overview

This project uses `@react-oauth/google` for Google authentication with role-based user selection (Driver/Shipper). The UI is styled with Tailwind CSS.

## Prerequisites

- Next.js 13+ with App Router
- Tailwind CSS configured
- `@react-oauth/google` package installed

## Installation

```bash
npm install @react-oauth/google
```

## Project Structure

```
app/
├── layout.tsx              # Root layout with GoogleOAuthProvider
├── oauth/
│   └── page.tsx           # OAuth login page with role selection
└── globals.css            # Tailwind CSS imports
```

## Configuration

### 1. Root Layout Setup (`app/layout.tsx`)

Wrap your entire app with `GoogleOAuthProvider`:

```tsx
import { GoogleOAuthProvider } from "@react-oauth/google";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <GoogleOAuthProvider clientId="YOUR_GOOGLE_CLIENT_ID">
          {children}
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
```

**⚠️ Important:** Replace `YOUR_GOOGLE_CLIENT_ID` with your actual Google OAuth Client ID.

### 2. Getting Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client IDs**
5. Configure OAuth consent screen if not already done
6. Select **Web application** as application type
7. Add authorized JavaScript origins:
   - `ttps://api.naqel.app/api` (development)
   - Your production domain
8. Add authorized redirect URIs:
   - `ttps://api.naqel.app/api` (development)
   - Your production domain
9. Copy the **Client ID**

## OAuth Component Breakdown

### Key Features

1. **Role Selection**: Users choose between Driver or Shipper before authentication
2. **Google Login**: Uses `GoogleLogin` component from `@react-oauth/google`
3. **Token Management**: Stores access token, refresh token, and user data in localStorage
4. **Role-based Routing**: Redirects to different dashboards based on user role

### Component Flow

```
1. User selects role (Driver/Shipper)
   ↓
2. Google Login button appears
   ↓
3. User clicks Google Login → Google OAuth popup
   ↓
4. Google returns credential response with ID token
   ↓
5. Send ID token + role to backend
   ↓
6. Backend validates and returns user data + tokens
   ↓
7. Store tokens in localStorage
   ↓
8. Redirect to role-specific dashboard
```

### State Management

```tsx
const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);
```

- **selectedRole**: Tracks whether user selected Driver or Shipper
- **loading**: Shows loading state during authentication
- **error**: Displays error messages to user

### Handler Functions

#### `handleGoogleSuccess`

Called when Google OAuth succeeds:

```tsx
const handleGoogleSuccess = async (credentialResponse: any) => {
  const idToken = credentialResponse?.credential;

  // Send to your backend
  const result = await axios.post("/auth/google-login", {
    id_token: idToken,
    role: selectedRole,
  });

  // Store tokens
  localStorage.setItem("accessToken", result.data.data.token.accessToken);
  localStorage.setItem("refreshToken", result.data.data.token.refreshToken);

  // Redirect based on role
  router.push("/dashboard");
};
```

#### `handleGoogleError`

Called when Google OAuth fails:

```tsx
const handleGoogleError = () => {
  setError("Google login failed. Please try again.");
};
```

## GoogleLogin Component Props

```tsx
<GoogleLogin
  onSuccess={handleGoogleSuccess} // Success callback
  onError={handleGoogleError} // Error callback
  type="standard" // Button type: 'standard' or 'icon'
  theme="outline" // Theme: 'outline', 'filled_blue', 'filled_black'
  text="continue_with" // Text: 'signin_with', 'signup_with', 'continue_with', 'signin'
  size="large" // Size: 'large', 'medium', 'small'
/>
```

## Backend Integration

### Expected Backend Endpoint

**POST** `/auth/google-login`

**Request Body:**

```json
{
  "id_token": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
  "role": "DRIVER"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user123",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "DRIVER",
      "isVerified": true
    },
    "token": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
    }
  },
  "message": "Login successful"
}
```

### Backend Verification Steps

1. **Verify ID Token** with Google's API:

   ```javascript
   const { OAuth2Client } = require("google-auth-library");
   const client = new OAuth2Client(CLIENT_ID);

   const ticket = await client.verifyIdToken({
     idToken: id_token,
     audience: CLIENT_ID,
   });

   const payload = ticket.getPayload();
   const email = payload["email"];
   ```

2. **Create or Update User** in your database
3. **Generate JWT tokens** (access + refresh)
4. **Return user data and tokens**

## Tailwind CSS Styling

### Design Features

- **Gradient Background**: `bg-gradient-to-br from-blue-50 to-indigo-100`
- **Card Design**: Rounded corners with shadow (`rounded-2xl shadow-xl`)
- **Interactive Buttons**: Hover effects and transitions
- **Color Coding**:
  - Blue for Driver role
  - Green for Shipper role
- **Responsive**: Mobile-friendly with proper spacing

### Key Classes Used

```css
/* Container */
min-h-screen flex items-center justify-center

/* Card */
bg-white rounded-2xl shadow-xl p-8 max-w-md w-full

/* Role Buttons */
border-2 rounded-xl transition-all duration-200
hover:border-blue-300 hover:bg-gray-50

/* Selected State */
border-blue-500 bg-blue-50 shadow-md

/* Loading Spinner */
animate-spin h-5 w-5
```

## Security Best Practices

### ✅ Do's

- Store Google Client ID in environment variables
- Validate ID token on backend
- Use HTTPS in production
- Implement token refresh mechanism
- Set proper CORS policies
- Use short-lived access tokens

### ❌ Don'ts

- Don't store Client Secret in frontend
- Don't skip backend validation of ID token
- Don't store sensitive data in localStorage without encryption
- Don't trust client-side role selection alone (validate on backend)

## Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id_here
NEXT_PUBLIC_API_BASE_URL=ttps://api.naqel.app/api
```

Update the code to use env variables:

```tsx
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL!;
```

## TypeScript Interfaces

```typescript
interface GoogleLoginResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      isVerified: boolean;
    };
    token: {
      accessToken: string;
      refreshToken: string;
    };
  };
  message: string;
}

type UserRole = "DRIVER" | "SHIPPER";
```

## Error Handling

Common errors and solutions:

| Error                        | Cause                                | Solution                                               |
| ---------------------------- | ------------------------------------ | ------------------------------------------------------ |
| "No Google ID Token found"   | Google OAuth popup closed or blocked | Check popup blockers, ensure user completes OAuth flow |
| "Please select a role first" | User didn't select Driver/Shipper    | Enforce role selection before showing Google button    |
| Backend 401/403              | Invalid ID token                     | Verify token on backend using Google's library         |
| CORS error                   | Backend not allowing frontend origin | Add frontend URL to backend CORS whitelist             |

## Testing

### Manual Testing Steps

1. ✅ Load OAuth page
2. ✅ Select Driver role → Verify button styling changes
3. ✅ Select Shipper role → Verify button styling changes
4. ✅ Click Google Login without selecting role → Should show error
5. ✅ Select role and click Google Login → Google popup appears
6. ✅ Complete Google sign-in → Check network request to backend
7. ✅ Verify redirect to correct dashboard
8. ✅ Check localStorage for tokens

### Test in Different Scenarios

- ✅ First-time user
- ✅ Returning user
- ✅ User cancels Google popup
- ✅ Network error during backend call
- ✅ Invalid credentials from backend

## Troubleshooting

### Google Login Button Not Appearing

1. Check if `@react-oauth/google` is installed
2. Verify `GoogleOAuthProvider` wraps the app in layout.tsx
3. Check Client ID is correct
4. Ensure role is selected

### "Failed to load gapi" Error

- Check internet connection
- Verify Google OAuth is not blocked by firewall/ad blocker

### Redirect Not Working

- Check router.push() path matches your route structure
- Verify user role is correctly set in response

## Additional Resources

- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [@react-oauth/google GitHub](https://github.com/MomenSherif/react-oauth)
- [Next.js App Router Docs](https://nextjs.org/docs/app)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## Support

For issues or questions:

1. Check console for error messages
2. Verify network tab for failed API calls
3. Review backend logs
4. Check Google Cloud Console for OAuth errors

---

**Last Updated:** January 4, 2026
