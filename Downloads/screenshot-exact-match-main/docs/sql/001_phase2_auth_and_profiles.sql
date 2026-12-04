-- ============================================================================
-- CurioX — Phase 2: Authentication, User Profiles, Academic Profiles & Roles
-- ============================================================================
-- Target: External user-managed Supabase project (PostgreSQL)
-- How to apply: Run this entire script in Supabase Dashboard -> SQL Editor.
-- Note: Safe/idempotent where possible; sets strict Row-Level Security (RLS).
-- ============================================================================

-- 1. Helper trigger function to keep `updated_at` current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. User profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text NOT NULL DEFAULT '',
  display_name text NOT NULL DEFAULT '',
  avatar_url text,
  theme_preference text NOT NULL DEFAULT 'dark'
    CHECK (theme_preference IN ('dark', 'light')),
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Academic profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.academic_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  education_level text NOT NULL DEFAULT '',
  grade_or_year text NOT NULL DEFAULT '',
  board_or_curriculum text NOT NULL DEFAULT '',
  primary_subjects text[] NOT NULL DEFAULT '{}',
  learning_goals text[] NOT NULL DEFAULT '{}',
  daily_goal_minutes integer NOT NULL DEFAULT 30
    CHECK (daily_goal_minutes BETWEEN 5 AND 480),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_academic_profiles_updated_at ON public.academic_profiles;
CREATE TRIGGER trg_academic_profiles_updated_at
  BEFORE UPDATE ON public.academic_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. User roles (isolated from editable profile tables to prevent privilege escalation)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'teacher', 'moderator', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);

-- 5. Enable Row-Level Security (RLS) on all Phase 2 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 6. RLS policies: users can only read and update their own profile & academic data
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "academic_profiles_select_own" ON public.academic_profiles;
CREATE POLICY "academic_profiles_select_own"
  ON public.academic_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "academic_profiles_insert_own" ON public.academic_profiles;
CREATE POLICY "academic_profiles_insert_own"
  ON public.academic_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "academic_profiles_update_own" ON public.academic_profiles;
CREATE POLICY "academic_profiles_update_own"
  ON public.academic_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users may read their own roles, but CANNOT insert/update/delete roles from the client.
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
CREATE POLICY "user_roles_select_own"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 7. Automatic profile & default 'student' role provisioning on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  initial_name text;
BEGIN
  initial_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'Explorer'
  );

  INSERT INTO public.profiles (id, email, full_name, display_name)
  VALUES (NEW.id, NEW.email, initial_name, initial_name)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.academic_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
