-- 1. Create Function to Handle New Users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data->>'full_name', 'client'); -- Default to client
  return new;
end;
$$;

-- 2. Create Trigger (runs automatically when a user signs up)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. Create Default Branch (if not exists)
INSERT INTO public.branches (id, name, code, location)
VALUES ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Main Branch', 'MAIN', 'Muscat, Oman')
ON CONFLICT DO NOTHING;

-- 4. Create Default Service
INSERT INTO public.services (name_en, name_ar, price, branch_id)
VALUES ('Business Registration', 'تسجيل سجل تجاري', 20.000, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11')
ON CONFLICT DO NOTHING;

-- 5. MANUALLY FIX: Insert Profile for Admin if it was missed (because trigger wasn't there)
-- This takes the user from auth.users and puts them into profiles
INSERT INTO public.profiles (id, full_name, role, branch_id)
SELECT 
    id, 
    'System Administrator', 
    'super_admin', 
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
FROM auth.users 
WHERE email = 'admin@osan.com'
ON CONFLICT (id) DO UPDATE SET 
    role = 'super_admin',
    branch_id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

-- 6. Optional: Fix for other existing users (optional)
INSERT INTO public.profiles (id, role)
SELECT id, 'client'
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT DO NOTHING;
