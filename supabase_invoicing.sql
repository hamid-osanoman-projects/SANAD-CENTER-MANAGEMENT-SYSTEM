-- Copy and paste this into your Supabase SQL Editor to create the Finance tables

-- 1. Invoices Table
create table public.invoices (
  id uuid default gen_random_uuid() primary key,
  ticket_id uuid references public.tickets(id),
  client_id uuid references public.profiles(id),
  amount decimal(10, 2) not null,
  status text check (status in ('unpaid', 'paid', 'cancelled')) default 'unpaid',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  due_date timestamp with time zone
);

-- 2. Payments Table
create table public.payments (
  id uuid default gen_random_uuid() primary key,
  invoice_id uuid references public.invoices(id),
  amount decimal(10, 2) not null,
  payment_method text check (payment_method in ('cash', 'card', 'transfer')),
  reference_number text, -- Transaction ID or Check Number for records
  recorded_by uuid references public.profiles(id), -- Employee who took payment
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Enable RLS (Security) for Supabase
alter table public.invoices enable row level security;
alter table public.payments enable row level security;

-- Allow authenticated users (Admins/Employees) to read/write finance data
-- You can make these more granular later (e.g., only Admin can delete)
create policy "Enable all access for authenticated users" on public.invoices for all using (auth.role() = 'authenticated');
create policy "Enable all access for authenticated users" on public.payments for all using (auth.role() = 'authenticated');
