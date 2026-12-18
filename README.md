# LifeOS setup (no coding needed)

## 1. Supabase (database and sign-in)
1. Create a free account at supabase.com and select "New project".
2. Open SQL Editor, paste everything from `supabase.sql`, and select Run.
3. In Authentication, under the Email sign-in provider, turn off "Confirm email" (simplest for personal use).
4. From Project Settings (or the Connect button), copy the Project URL and the Publishable key.
   Never use the secret / service_role key.

## 2. GitHub (holds the code)
1. Create a free account at github.com and a new **private** repository.
2. Unzip lifeos.zip. On the repository page choose "uploading an existing file",
   drag in everything inside the `lifeos` folder, and commit.

## 3. Vercel (puts it online)
1. Sign in at vercel.com with GitHub, choose Add New > Project, and import the repository.
2. Add two Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = your Publishable key
3. Select Deploy.

## 4. First use
1. Open your Vercel address and create your account.
2. In Supabase > Authentication settings, turn off "Allow new users to sign up".
3. Test: add a task, wait for "Saved", refresh. Try the planner and Delete too.

## Good to know
- Free Supabase projects pause after about a week without use; restore it from the Supabase dashboard.
- Vercel's free plan is for personal, non-commercial use.
- There is no "forgot password" screen, so store your password safely.
