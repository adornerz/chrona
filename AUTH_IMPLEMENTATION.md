# Authentication Implementation Guide

## Overview

Complete Supabase authentication system with email/password and OAuth providers (Google, GitHub).

## Features Implemented

✅ **Email/Password Authentication**
- Sign up with email and password
- Sign in with existing credentials
- Password validation (minimum 8 characters)
- Error handling and user feedback

✅ **OAuth Authentication**
- Google Sign In
- GitHub Sign In
- Automatic redirect after OAuth

✅ **Session Management**
- Persistent sessions across page reloads
- Automatic token refresh
- Session state synchronization

✅ **Protected Routes**
- Redirect to login if not authenticated
- Loading states during auth check
- Automatic redirect after sign in

✅ **User Context**
- Global auth state via React Context
- `useAuth()` hook for accessing user data
- Updated `useUser()` hook to use real auth

✅ **Sign Out**
- Sign out button in nav header
- Clears session and redirects to login

## Files Created/Modified

### New Files

1. **`lib/services/auth-service.js`**
   - Authentication service layer
   - Functions:
     - `signUp(email, password, metadata)`
     - `signIn(email, password)`
     - `signOut()`
     - `getCurrentUser()`
     - `getSession()`
     - `resetPassword(email)`
     - `updatePassword(newPassword)`
     - `signInWithProvider(provider)`
     - `onAuthStateChange(callback)`

2. **`lib/contexts/auth-context.jsx`**
   - React Context for auth state
   - `AuthProvider` component
   - `useAuth()` hook
   - Listens for auth state changes
   - Manages loading states

3. **`components/auth/protected-route.jsx`**
   - Wrapper component for protected pages
   - Redirects to `/login` if not authenticated
   - Shows loading spinner during auth check

4. **`app/auth/callback/page.jsx`**
   - OAuth callback handler
   - Redirects to home after OAuth sign in

### Modified Files

1. **`lib/supabase/client.js`**
   - Added `supabase` client with auth enabled
   - Configured `autoRefreshToken` and `persistSession`

2. **`lib/hooks/use-user.js`**
   - Now uses `useAuth()` instead of localStorage
   - Returns real user ID from Supabase

3. **`app/layout.jsx`**
   - Wrapped app with `AuthProvider`

4. **`app/login/page.jsx`**
   - Integrated real authentication
   - Loading states
   - Error handling
   - OAuth buttons functional

5. **`app/signup/page.jsx`**
   - Integrated real authentication
   - Success message
   - Password validation
   - OAuth buttons functional

6. **`app/page.jsx`**, **`app/schedule/page.jsx`**, **`app/queue/page.jsx`**
   - Wrapped with `ProtectedRoute`

7. **`components/layout/nav-header.jsx`**
   - Added sign out button
   - Shows user state

## Setup Instructions

### 1. Enable Authentication in Supabase

1. Go to Supabase Dashboard → Authentication → Providers
2. Enable Email provider (enabled by default)
3. Configure OAuth providers (optional):

#### Google OAuth
- Go to [Google Cloud Console](https://console.cloud.google.com/)
- Create a new project or select existing
- Enable Google+ API
- Create OAuth 2.0 credentials
- Add authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`
- Copy Client ID and Client Secret to Supabase

#### GitHub OAuth
- Go to GitHub Settings → Developer settings → OAuth Apps
- Create new OAuth App
- Set Authorization callback URL: `https://<your-project>.supabase.co/auth/v1/callback`
- Copy Client ID and Client Secret to Supabase

### 2. Configure Environment Variables

Ensure `.env.local` has:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

### 3. Update Database Schema (if needed)

The existing `events`, `queue_items`, and other tables already use `user_id` (UUID), which maps perfectly to Supabase Auth user IDs.

**Optional: Add user profile table**

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);
```

### 4. Test the Authentication Flow

1. **Sign Up**
   ```
   http://localhost:3000/signup
   ```
   - Enter email, name, password
   - Click "Create account"
   - Should redirect to home page

2. **Sign In**
   ```
   http://localhost:3000/login
   ```
   - Enter email and password
   - Click "Sign in"
   - Should redirect to home page

3. **Protected Routes**
   - Try accessing `/` without being logged in
   - Should redirect to `/login`

4. **Sign Out**
   - Click "Sign out" in nav header
   - Should redirect to `/login`

5. **OAuth (if configured)**
   - Click "Google" or "GitHub" button
   - Complete OAuth flow
   - Should redirect back to app

## Usage Examples

### Accessing User Data

```javascript
import { useAuth } from '@/lib/contexts/auth-context'

function MyComponent() {
  const { user, session, loading } = useAuth()

  if (loading) return <div>Loading...</div>
  if (!user) return <div>Not logged in</div>

  return (
    <div>
      <p>Email: {user.email}</p>
      <p>ID: {user.id}</p>
    </div>
  )
}
```

### Using the Simplified Hook

```javascript
import { useUser } from '@/lib/hooks/use-user'

function MyComponent() {
  const { userId, user, isLoading } = useUser()

  // userId is now the real Supabase user ID
  // No more localStorage demo IDs
}
```

### Protecting a Page

```javascript
import { ProtectedRoute } from '@/components/auth/protected-route'

export default function MyPage() {
  return (
    <ProtectedRoute>
      <div>Protected content</div>
    </ProtectedRoute>
  )
}
```

### Programmatic Sign Out

```javascript
import { signOut } from '@/lib/services/auth-service'

async function handleSignOut() {
  const result = await signOut()
  if (result.success) {
    console.log('Signed out successfully')
  }
}
```

## Authentication Flow

### Sign Up Flow

```
User enters email/password
    ↓
Frontend validates input
    ↓
Call signUp() from auth-service
    ↓
Supabase creates user in auth.users
    ↓
Supabase sends confirmation email (if enabled)
    ↓
User is automatically signed in
    ↓
AuthContext updates with user data
    ↓
Redirect to home page
```

### Sign In Flow

```
User enters credentials
    ↓
Call signIn() from auth-service
    ↓
Supabase validates credentials
    ↓
Supabase returns session + user
    ↓
Session stored in localStorage
    ↓
AuthContext updates
    ↓
Redirect to home page
```

### OAuth Flow

```
User clicks OAuth provider button
    ↓
Call signInWithProvider('google')
    ↓
Redirect to provider auth page
    ↓
User authorizes app
    ↓
Provider redirects to /auth/callback
    ↓
Supabase exchanges code for session
    ↓
Redirect to home page
    ↓
AuthContext picks up session
```

### Protected Route Flow

```
User navigates to protected page
    ↓
ProtectedRoute component checks auth state
    ↓
If loading: show spinner
    ↓
If no user: redirect to /login
    ↓
If authenticated: render page
```

## Security Considerations

### ✅ Implemented

- Passwords hashed by Supabase (bcrypt)
- Session tokens stored securely
- HTTPS required in production
- Row Level Security (RLS) ready
- CSRF protection via Supabase
- Auto token refresh

### 🔒 Best Practices

1. **Always use RLS policies** for database tables
2. **Validate user input** on frontend and backend
3. **Use environment variables** for sensitive keys
4. **Enable email confirmation** in production
5. **Set password requirements** in Supabase dashboard
6. **Configure OAuth redirect URLs** carefully
7. **Use service_role key only on server** (never client)

## Troubleshooting

### "Invalid API key" error

- Check `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`
- Ensure it's the "anon" key, not service_role

### OAuth not working

- Verify redirect URLs match exactly
- Check OAuth provider credentials in Supabase
- Ensure OAuth provider is enabled

### User redirected to login after sign up

- Check browser console for errors
- Verify Supabase URL and keys
- Check if email confirmation is required

### Session not persisting

- Check browser localStorage
- Ensure `persistSession: true` in client config
- Clear cache and try again

### "User not found" after sign up

- User might need to confirm email
- Check Supabase Auth → Users to verify account exists

## Migration from Demo Auth

The `useUser` hook has been updated, so existing pages automatically work with real auth:

**Before (localStorage demo):**
```javascript
const { userId } = useUser()
// userId was 'demo-user-abc123'
```

**After (real auth):**
```javascript
const { userId, user } = useUser()
// userId is now real Supabase user.id
// user contains full user object
```

All API calls already use `userId` parameter, so they work seamlessly with real authentication.

## Next Steps

1. **Add password reset page** (`/forgot-password`)
2. **Add email confirmation page** (`/confirm-email`)
3. **Enhance profile page** with real user data
4. **Add user settings** for timezone, preferences
5. **Implement magic link auth** (passwordless)
6. **Add "Remember me" functionality**
7. **Add rate limiting** for auth endpoints
8. **Implement 2FA** (two-factor authentication)

## Testing Checklist

- [ ] Sign up with new account
- [ ] Sign in with existing account
- [ ] Sign out from nav header
- [ ] Protected pages redirect when not logged in
- [ ] Session persists after page reload
- [ ] OAuth sign in (Google)
- [ ] OAuth sign in (GitHub)
- [ ] Error messages display correctly
- [ ] Loading states work properly
- [ ] Can access all protected pages when authenticated
- [ ] User ID correctly passed to API calls
- [ ] Events and queue items scoped to authenticated user
