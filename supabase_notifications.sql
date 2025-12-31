-- Notifications Table
create table public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  title text not null,
  message text not null,
  type text check (type in ('info', 'success', 'warning', 'error')) default 'info',
  is_read boolean default false,
  link text, -- Optional URL to navigate to (e.g., /employee/tickets/123)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.notifications enable row level security;

-- Policies

-- 1. Users can view their own notifications
create policy "Users can view their own notifications" on public.notifications
  for select using (auth.uid() = user_id);

-- 2. Authenticated users can insert notifications (to allow client-side triggers from other users)
-- In a more strict environment, this might be limited to server-side functions, but for this app:
create policy "Authenticated users can insert notifications" on public.notifications
  for insert with check (auth.role() = 'authenticated');

-- 3. Users can update their own notifications (e.g., mark as read)
create policy "Users can update their own notifications" on public.notifications
  for update using (auth.uid() = user_id);

-- 4. Users can delete their own notifications
create policy "Users can delete their own notifications" on public.notifications
  for delete using (auth.uid() = user_id);
