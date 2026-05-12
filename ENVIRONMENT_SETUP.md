# Environment Variables Setup

## Required Environment Variables

Chrona requires the following environment variables to function properly:

### 1. Copy the Example File

```bash
cp .env.example .env.local
```

### 2. Fill in Your Keys

Open `.env.local` and add your actual keys:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# OpenAI Configuration
OPENAI_API_KEY=sk-your-openai-key-here
```

---

## Where to Find Each Key

### Supabase Keys

1. Go to your [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Go to **Settings** → **API**
4. You'll find three keys:

#### `NEXT_PUBLIC_SUPABASE_URL`
- **Location:** Project API Settings → Project URL
- **Example:** `https://abcdefghijklmnop.supabase.co`
- **Used for:** Connecting to your Supabase project

#### `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Location:** Project API Settings → Project API keys → `anon` `public`
- **Starts with:** `eyJ...`
- **Used for:** Client-side authentication and queries with RLS
- **Safe to expose:** Yes (public key)

#### `SUPABASE_SERVICE_ROLE_KEY`
- **Location:** Project API Settings → Project API keys → `service_role` `secret`
- **Starts with:** `eyJ...`
- **Used for:** Server-side operations that bypass RLS
- **Safe to expose:** ⚠️ **NO** - Keep this secret! Never commit to Git!

### OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign in to your account
3. Navigate to **API Keys** section
4. Click **Create new secret key**
5. Copy the key (starts with `sk-`)

#### `OPENAI_API_KEY`
- **Location:** OpenAI Dashboard → API Keys
- **Starts with:** `sk-`
- **Used for:** AI-powered natural language processing
- **Safe to expose:** ⚠️ **NO** - Keep this secret!

---

## Verifying Your Setup

After adding your environment variables, restart your development server:

```bash
npm run dev
```

### Test 1: Health Check

Open your browser and visit:

```
http://localhost:3000/api/health
```

You should see:

```json
{
  "status": "healthy",
  "timestamp": "2026-05-12T19:30:00.000Z",
  "supabase": {
    "connected": true
  },
  "openai": {
    "configured": true
  }
}
```

### Test 2: Authentication

1. Visit `http://localhost:3000`
2. You should be redirected to `/login`
3. Try creating an account
4. If successful, you're all set! ✅

---

## Common Errors

### Error: "Missing NEXT_PUBLIC_SUPABASE_URL"

**Problem:** The Supabase URL is not set or incorrect.

**Solution:**
1. Check `.env.local` exists in project root
2. Verify `NEXT_PUBLIC_SUPABASE_URL` is set
3. Ensure the URL starts with `https://`
4. Restart the dev server

### Error: "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY"

**Problem:** The anon key is not set.

**Solution:**
1. Go to Supabase Dashboard → Settings → API
2. Copy the `anon` `public` key
3. Add to `.env.local` as `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Restart the dev server

### Error: "SUPABASE_SERVICE_ROLE_KEY is not configured"

**Problem:** The service role key is missing (required for API routes).

**Solution:**
1. Go to Supabase Dashboard → Settings → API
2. Copy the `service_role` `secret` key (⚠️ keep it secret!)
3. Add to `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`
4. **Never commit this key to Git!**
5. Restart the dev server

### Error: "OpenAI API key is invalid"

**Problem:** The OpenAI key is missing or incorrect.

**Solution:**
1. Verify your key at [OpenAI Platform](https://platform.openai.com/)
2. Ensure it starts with `sk-`
3. Check you have API credits available
4. Add to `.env.local` as `OPENAI_API_KEY`
5. Restart the dev server

---

## Security Best Practices

### ✅ Do's

- ✅ Keep `.env.local` in `.gitignore` (already configured)
- ✅ Use different keys for development and production
- ✅ Regenerate keys if accidentally exposed
- ✅ Set up Row Level Security (RLS) in Supabase
- ✅ Use environment variables for all sensitive data

### ❌ Don'ts

- ❌ Never commit `.env.local` to Git
- ❌ Never share your `service_role` key
- ❌ Never share your OpenAI API key
- ❌ Never use production keys in development
- ❌ Never hardcode keys in your source code

---

## Environment Variables Explained

### Public vs Private Keys

**Public Keys (NEXT_PUBLIC_*):**
- Can be safely exposed to the browser
- Included in client-side JavaScript bundle
- Protected by Row Level Security (RLS) policies
- Example: `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Private Keys (no NEXT_PUBLIC_):**
- Only available on the server
- Never sent to the browser
- Bypass all security policies
- Example: `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`

### Why We Need Both Supabase Keys

**Anon Key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`):**
- Used for client-side operations (login, signup, user queries)
- Respects Row Level Security (users can only access their own data)
- Safe to expose in the browser

**Service Role Key (`SUPABASE_SERVICE_ROLE_KEY`):**
- Used for server-side API operations
- Bypasses Row Level Security (full database access)
- Required for admin operations
- Must be kept secret

---

## Checking Your Environment

You can check which variables are set (without revealing values):

```bash
# In your terminal
node -e "console.log({
  SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
  ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SERVICE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
  OPENAI_KEY: !!process.env.OPENAI_API_KEY
})"
```

All values should be `true`.

---

## Production Deployment

When deploying to production (Vercel, Netlify, etc.):

1. **Add environment variables** in your hosting platform's dashboard
2. **Use production keys** (not development keys)
3. **Enable email confirmation** in Supabase for production
4. **Set up OAuth redirect URLs** for production domain
5. **Configure CORS** if needed
6. **Test thoroughly** before going live

### Example: Vercel Deployment

1. Go to your project on Vercel
2. Settings → Environment Variables
3. Add each variable:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `OPENAI_API_KEY`
4. Redeploy your application

---

## Need Help?

If you're still having issues:

1. Check the [Troubleshooting Guide](./TROUBLESHOOTING.md)
2. Verify your keys in Supabase Dashboard
3. Check browser console for errors
4. Review server logs for details
5. Ensure you restarted the dev server after changes

---

## Quick Setup Checklist

- [ ] Created `.env.local` file
- [ ] Added `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Added `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Added `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Added `OPENAI_API_KEY`
- [ ] Restarted dev server
- [ ] Verified `/api/health` endpoint works
- [ ] Successfully logged in to the app
- [ ] `.env.local` is in `.gitignore`

Once all items are checked, you're ready to use Chrona! 🚀
