-- Reports are private member/staff records. Anonymous clients have no
-- report policy and must not retain legacy table privileges.
revoke all privileges on table public.reports from anon;
