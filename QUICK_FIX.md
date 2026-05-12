# Quick Fix: Environment Variables Error

## You're seeing this error:

```
supabaseKey is required.
```

## What it means:

Your `.env.local` file is missing or incomplete.

## Quick Fix (3 steps):

### 1. Create `.env.local` file in project root

```bash
cd /home/ador/Documents/projects/chrona
touch .env.local
```

### 2. Add your Supabase and OpenAI keys

Open `.env.local` and paste:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
OPENAI_API_KEY=sk-your-openai-key-here
```

### 3. Get your keys

**Supabase:**
1. Go to https://app.supabase.com/
2. Select your project
3. Go to Settings → API
4. Copy the three values:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon public → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role secret → `SUPABASE_SERVICE_ROLE_KEY`

**OpenAI:**
1. Go to https://platform.openai.com/api-keys
2. Create a new key
3. Copy it → `OPENAI_API_KEY`

### 4. Restart server

```bash
# Stop the server (Ctrl+C)
npm run dev
```

---

## Don't have a Supabase project yet?

### Create one (5 minutes):

1. Go to https://app.supabase.com/
2. Click "New Project"
3. Fill in:
   - Name: "Chrona"
   - Database Password: (choose a strong password)
   - Region: (closest to you)
4. Click "Create new project"
5. Wait 2 minutes for setup
6. Go to Settings → API → Copy your keys
7. Go to SQL Editor
8. Paste the contents of `supabase/schema.sql`
9. Click "Run"
10. Done! Now add keys to `.env.local`

---

## Don't have an OpenAI key?

### Get one:

1. Go to https://platform.openai.com/signup
2. Create an account
3. Add billing (minimum $5)
4. Go to API Keys
5. Create new secret key
6. Copy it immediately (you won't see it again!)
7. Add to `.env.local`

---

## Still having issues?

See the complete guide: [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md)

---

## Security Warning ⚠️

**Never share or commit these keys!**

- ❌ Don't commit `.env.local` to Git (already in `.gitignore`)
- ❌ Don't share your keys in screenshots or messages
- ✅ Keep them secret and secure
- ✅ Use different keys for development and production
