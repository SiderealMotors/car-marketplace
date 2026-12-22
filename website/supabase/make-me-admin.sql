-- Run this once, after you have signed up on your own website.
-- Change the email to the one you signed up with.
insert into public.admins (user_id)
select id from auth.users where email = 'you@example.com';
