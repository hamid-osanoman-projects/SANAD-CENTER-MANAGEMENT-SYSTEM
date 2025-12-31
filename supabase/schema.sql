-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- 1. Branches Table (Multi-tenant config)
create table branches (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  code text not null unique check (length(code) = 4), -- e.g., 'TMKN'
  theme_color text not null default '#000000', -- HEX Code
  location text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Profiles Table (Extends auth.users, handling connection to branches)
create type user_role as enum ('super_admin', 'branch_manager', 'employee', 'client');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role user_role not null default 'client',
  branch_id uuid references branches(id), -- Null for Super Admin? Or Super Admin belongs to HQ Branch
  employee_id_display text, -- e.g., 'TMKN005'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- Constraint: Employees must have a branch
  constraint employee_branch_check check (
    not (role in ('employee', 'branch_manager')) or (branch_id is not null)
  )
);

-- 3. Services Table
create table services (
  id uuid primary key default uuid_generate_v4(),
  name_ar text not null,
  name_en text not null,
  price decimal(10, 2) default 0.00,
  steps jsonb not null default '[]'::jsonb, -- Array of step objects {id, title, is_required}
  required_docs jsonb not null default '[]'::jsonb, -- Array of strings or objects
  branch_id uuid references branches(id), -- Services can be branch-specific or global (null)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Tickets Table
create type ticket_status as enum ('pending', 'processing', 'blocked', 'completed', 'cancelled');

create table tickets (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references profiles(id) not null,
  branch_id uuid references branches(id) not null,
  service_id uuid references services(id) not null,
  status ticket_status not null default 'pending',
  current_step_index integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Ticket Issues (Red Flag System)
create table ticket_issues (
  id uuid primary key default uuid_generate_v4(),
  ticket_id uuid references tickets(id) on delete cascade not null,
  reported_by uuid references profiles(id) not null, -- Employee who reported it
  issue_text text not null,
  is_resolved boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Ticket Attachments (Metadata for files in Storage)
create table ticket_attachments (
  id uuid primary key default uuid_generate_v4(),
  ticket_id uuid references tickets(id) on delete cascade not null,
  uploader_id uuid references profiles(id) not null,
  file_path text not null, -- format: branch_id/client_id/ticket_id/filename
  file_name text not null,
  file_type text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) Policies

-- Enable RLS
alter table branches enable row level security;
alter table profiles enable row level security;
alter table services enable row level security;
alter table tickets enable row level security;
alter table ticket_issues enable row level security;
alter table ticket_attachments enable row level security;

-- Helper function to get current user role
create or replace function public.get_my_role()
returns user_role as $$
begin
  return (select role from profiles where id = auth.uid());
end;
$$ language plpgsql security definer;

-- Helper function to get current user branch
create or replace function public.get_my_branch_id()
returns uuid as $$
begin
  return (select branch_id from profiles where id = auth.uid());
end;
$$ language plpgsql security definer;

-- POLICIES

-- Branches
-- Admin: Valid for all
-- Employee: View own branch
-- Client: View their relevant branch (linked via tickets? actually clients might need to see all branches to choose one, or assigned one)
-- For now: Public read for branches is likely safe, or authenticated read.
create policy "Branches are viewable by everyone" on branches for select using (true);
create policy "Admins can insert/update branches" on branches for all using (get_my_role() = 'super_admin');

-- Profiles
-- Admins can see all profiles.
-- Employees can see profiles in their branch (colleagues and clients assigned to that branch).
-- Clients see their own profile.
create policy "Admins manage all profiles" on profiles for all using (get_my_role() = 'super_admin');
create policy "Employees view branch profiles" on profiles for select using (
  branch_id = get_my_branch_id()
); 
create policy "Users see own profile" on profiles for select using (auth.uid() = id);
-- Allow users to update their own basic info (optional, restrict role update)
create policy "Users update own profile" on profiles for update using (auth.uid() = id);

-- Services
-- Public read (or authenticated read)
create policy "Services are viewable by everyone" on services for select using (true);
create policy "Admins and Managers manage services" on services for all using (
  get_my_role() in ('super_admin', 'branch_manager')
);

-- Tickets
-- Admin: See all
-- Manager/Employee: See tickets in their branch
-- Client: See own tickets
create policy "Admins see all tickets" on tickets for select using (get_my_role() = 'super_admin');
create policy "Employees see branch tickets" on tickets for select using (
  branch_id = get_my_branch_id()
);
create policy "Employees update branch tickets" on tickets for update using (
  branch_id = get_my_branch_id()
);
create policy "Clients see own tickets" on tickets for select using (
  client_id = auth.uid()
);
create policy "Clients can create tickets" on tickets for insert with check (
  auth.uid() = client_id
);

create policy "Employees can create tickets" on tickets for insert with check (
  -- Must be an employee of the branch they are creating the ticket for
  -- AND the user must be an employee role (checked via branch_id enforcement usually, but explicit is good)
  branch_id = get_my_branch_id()
);

-- Ticket Issues
-- Visible to Admin and relevant Employee
-- Client usually doesn't see internal issues? Assuming internal for now.
create policy "Admins see all issues" on ticket_issues for select using (get_my_role() = 'super_admin');
create policy "Employees see branch issues" on ticket_issues for select using (
  exists (select 1 from tickets t where t.id = ticket_issues.ticket_id and t.branch_id = get_my_branch_id())
);
create policy "Employees report issues" on ticket_issues for insert with check (
  exists (select 1 from tickets t where t.id = ticket_issues.ticket_id and t.branch_id = get_my_branch_id())
);

-- STORAGE BUCKET: ticket-documents
-- Note: Manually created in dashboard if needed.
insert into storage.buckets (id, name, public) 
values ('ticket-documents', 'ticket-documents', false)
on conflict (id) do nothing;

create policy "Authenticated users can upload documents" 
on storage.objects for insert 
with check ( bucket_id = 'ticket-documents' and auth.role() = 'authenticated' );

create policy "Authenticated users can view documents" 
on storage.objects for select 
using ( bucket_id = 'ticket-documents' and auth.role() = 'authenticated' );

-- 7. Internal Support Requests (Admin Help)
create table support_requests (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid references profiles(id) not null,
  subject text not null,
  message text not null,
  priority text default 'normal', -- low, normal, high, urgent
  status text default 'open', -- open, in_progress, resolved
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table support_requests enable row level security;

create policy "Employees see own requests" on support_requests for select using (auth.uid() = requester_id);
create policy "Employees create requests" on support_requests for insert with check (auth.uid() = requester_id);
create policy "Admins manage requests" on support_requests for all using (get_my_role() = 'super_admin');

-- STORAGE BUCKET: ticket-documents
-- Note: You may need to create this bucket manually in the dashboard if this SQL fails due to permissions.
insert into storage.buckets (id, name, public) 
values ('ticket-documents', 'ticket-documents', false)
on conflict (id) do nothing;

-- Storage Policies
create policy "Authenticated users can upload documents" 
on storage.objects for insert 
with check ( bucket_id = 'ticket-documents' and auth.role() = 'authenticated' );

create policy "Authenticated users can view documents" 
on storage.objects for select 
using ( bucket_id = 'ticket-documents' and auth.role() = 'authenticated' );
