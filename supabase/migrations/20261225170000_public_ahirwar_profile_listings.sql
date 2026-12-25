-- Public Ahirwar profile listings with owner-attested permission.
-- Keep private identifiers, exact DOB, direct contacts and consent evidence out of the public view.
alter table public.member_profiles
  add column if not exists source_reference text,
  add column if not exists consent_source text;

create unique index if not exists member_profiles_source_reference_uidx
  on public.member_profiles(source_reference);

alter table public.member_profiles
  drop constraint if exists member_profiles_visibility_check;
alter table public.member_profiles
  add constraint member_profiles_visibility_check
  check (visibility in ('private','members','public'));

drop policy if exists "Members can read permitted profiles" on public.member_profiles;
create policy "Members can read permitted profiles" on public.member_profiles
for select to authenticated
using (
  created_by = (select auth.uid())
  or profile_owner_id = (select auth.uid())
  or private.is_staff()
  or (status = 'published' and visibility in ('members','public'))
);

drop policy if exists "Public can read public published profiles" on public.member_profiles;
create policy "Public can read public published profiles" on public.member_profiles
for select to anon
using (status = 'published' and visibility = 'public');

grant select (
  id, full_name, gender, age, marital_status, country, state_region, city,
  education, occupation, about, photo_path, visibility, status, created_at,
  country_iso3, admin1_code, admin2_region, admin2_code, district
) on public.member_profiles to anon;

create or replace view public.public_member_profiles
with (security_invoker = true) as
select id, full_name, gender, age, marital_status, country, state_region,
       city, education, occupation, about, photo_path, created_at,
       country_iso3, admin1_code, admin2_region, admin2_code, district
from public.member_profiles
where status = 'published' and visibility in ('members','public');

revoke all on public.public_member_profiles from anon, authenticated;
grant select on public.public_member_profiles to anon, authenticated;

insert into public.member_profiles
  (created_by, profile_for, full_name, gender, age, country, state_region, city,
   education, occupation, about, photo_path, visibility, status,
   consent_confirmed_at, source_reference, consent_source)
values
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Dharmendra Dharmendara','man',31,'India',null,null,null,null,'Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/dharmendra-asp136.webp','public','published',now(),'ahirwar-samaj-patrika:ASP136','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Amit Kumar Baddey','man',35,'India','Madhya Pradesh','Dabra','B.E.','Executive','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/amit-kumar-baddey-asp132.webp','public','published',now(),'ahirwar-samaj-patrika:ASP132','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Chandrabhan Ahirwar','man',32,'India','Madhya Pradesh','Niwari','B.E.','Mechanical Engineer','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/chandrabhan-ahirwar-asp102.webp','public','published',now(),'ahirwar-samaj-patrika:ASP102','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Amar Ahirwar','man',30,'India','Madhya Pradesh','Bhopal','High School','Sales Professional','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/amar-ahirwar-asp92.webp','public','published',now(),'ahirwar-samaj-patrika:ASP92','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Raj Bamne','man',30,'India','Madhya Pradesh','Ujjain',null,'Photography','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/raj-bamne-asp84.webp','public','published',now(),'ahirwar-samaj-patrika:ASP84','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Rajeev Arya','man',32,'India','Madhya Pradesh',null,null,null,'Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/rajeev-arya-asp77.webp','public','published',now(),'ahirwar-samaj-patrika:ASP77','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Awdhesh Barya','man',37,'India','New Delhi (NCR/NCT)','Delhi','B.Sc. Computer Science','Technician','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/awdhesh-barya-asp70.webp','public','published',now(),'ahirwar-samaj-patrika:ASP70','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.'),
  ('0a423a26-01a8-4946-baa7-9768a6d139d4','relative','Gayetri Ahirwar','woman',34,'India','Madhya Pradesh',null,'B.A.','Not working','Source biodata dated 2023; current details require reconfirmation.','https://ahirwarsangam.com/assets/profiles/gayetri-ahirwar-asp108.webp','public','published',now(),'ahirwar-samaj-patrika:ASP108','Platform owner attested written/WhatsApp publication permission in chat on 25 December 2026.')
on conflict (source_reference) do nothing;

do $verify$
begin
  if (select count(*) from public.member_profiles where source_reference like 'ahirwar-samaj-patrika:%') <> 8 then
    raise exception 'Expected exactly 8 imported Ahirwar records';
  end if;
  if has_column_privilege('anon','public.member_profiles','created_by','SELECT')
     or has_column_privilege('anon','public.member_profiles','date_of_birth','SELECT')
     or has_column_privilege('anon','public.member_profiles','consent_source','SELECT')
     or has_column_privilege('anon','public.member_profiles','source_reference','SELECT') then
    raise exception 'Private profile metadata is exposed to anon';
  end if;
end;
$verify$;
