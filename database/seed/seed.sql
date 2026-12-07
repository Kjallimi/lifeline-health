-- seed.sql
-- Fictional sample data for the training project.
-- "Idempotent" means you can run it many times and get the same result:
-- ON CONFLICT ... DO UPDATE updates a row that already exists instead of
-- adding a duplicate. It never touches the appointments table.

INSERT INTO clinics (slug, name, city, address, phone, email, hours_weekdays, hours_saturday)
VALUES
  ('lagos', 'Lifeline Health Lagos', 'Lagos',
   '14 Admiralty Way, Lekki Phase 1, Lagos', '+234 800 000 0101', 'lagos@lifeline.example',
   'Mon to Fri, 8:00 am to 6:00 pm', 'Sat, 9:00 am to 2:00 pm'),
  ('abuja', 'Lifeline Health Abuja', 'Abuja',
   '22 Aminu Kano Crescent, Wuse 2, Abuja', '+234 800 000 0202', 'abuja@lifeline.example',
   'Mon to Fri, 8:00 am to 6:00 pm', 'Sat, 9:00 am to 2:00 pm'),
  ('port-harcourt', 'Lifeline Health Port Harcourt', 'Port Harcourt',
   '7 Aba Road, GRA Phase 2, Port Harcourt', '+234 800 000 0303', 'ph@lifeline.example',
   'Mon to Fri, 8:00 am to 5:00 pm', 'Sat, 9:00 am to 1:00 pm')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  city = EXCLUDED.city,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  hours_weekdays = EXCLUDED.hours_weekdays,
  hours_saturday = EXCLUDED.hours_saturday;

INSERT INTO doctors (slug, full_name, specialty, clinic_id, years_experience, languages, bio)
SELECT d.slug, d.full_name, d.specialty, c.id, d.years_experience, d.languages, d.bio
FROM (VALUES
  ('adaeze-okafor', 'Dr Adaeze Okafor', 'General Practice', 'lagos', 12, 'English, Igbo',
   'Family doctor focused on preventive care and long-term health plans.'),
  ('tunde-bakare', 'Dr Tunde Bakare', 'Cardiology', 'lagos', 18, 'English, Yoruba',
   'Heart specialist with a calm, step-by-step approach to explaining results.'),
  ('funmi-adeyemi', 'Dr Funmi Adeyemi', 'Paediatrics', 'lagos', 9, 'English, Yoruba',
   'Cares for babies, children and teenagers, and supports new parents.'),
  ('chika-nwosu', 'Dr Chika Nwosu', 'Dermatology', 'lagos', 7, 'English, Igbo',
   'Treats common skin conditions and gives practical skin care advice.'),
  ('ibrahim-musa', 'Dr Ibrahim Musa', 'General Practice', 'abuja', 15, 'English, Hausa',
   'Experienced family doctor who coordinates referrals across our clinics.'),
  ('amina-bello', 'Dr Amina Bello', 'Obstetrics and Gynaecology', 'abuja', 14, 'English, Hausa',
   'Supports women through pregnancy, birth and every stage of health.'),
  ('segun-oladipo', 'Dr Segun Oladipo', 'Ophthalmology', 'abuja', 11, 'English, Yoruba',
   'Eye specialist for vision checks, eye infections and long-term eye care.'),
  ('zainab-yusuf', 'Dr Zainab Yusuf', 'Paediatrics', 'abuja', 6, 'English, Hausa',
   'Gentle children''s doctor with a special interest in childhood nutrition.'),
  ('ebi-tamuno', 'Dr Ebi Tamuno', 'General Practice', 'port-harcourt', 10, 'English, Ijaw',
   'Family doctor who believes clear explanations lead to better health.'),
  ('ngozi-eze', 'Dr Ngozi Eze', 'Obstetrics and Gynaecology', 'port-harcourt', 16, 'English, Igbo',
   'Women''s health specialist with many years of antenatal care experience.'),
  ('kelechi-amadi', 'Dr Kelechi Amadi', 'Cardiology', 'port-harcourt', 13, 'English, Igbo',
   'Helps patients manage blood pressure and heart health for the long term.'),
  ('boma-george', 'Dr Boma George', 'Dermatology', 'port-harcourt', 8, 'English, Kalabari',
   'Skin specialist who treats acne, eczema and sun-related skin problems.')
) AS d (slug, full_name, specialty, clinic_slug, years_experience, languages, bio)
JOIN clinics c ON c.slug = d.clinic_slug
ON CONFLICT (slug) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  specialty = EXCLUDED.specialty,
  clinic_id = EXCLUDED.clinic_id,
  years_experience = EXCLUDED.years_experience,
  languages = EXCLUDED.languages,
  bio = EXCLUDED.bio;
