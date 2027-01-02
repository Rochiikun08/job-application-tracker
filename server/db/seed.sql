-- Development seed data. Not for production: the sample login below is public.
-- Sample login:  dev@example.com  /  devpassword123

-- pgcrypto lets SQL create a bcrypt hash, so the sample user can really log in
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (email, password_hash)
VALUES ('dev@example.com', crypt('devpassword123', gen_salt('bf', 12)))
ON CONFLICT (email) DO NOTHING;

INSERT INTO applications (user_id, company, role, status, date_applied)
SELECT u.id, v.company, v.role, v.status, v.date_applied
FROM users u,
(VALUES
  ('Atlassian',   'Software Engineer Intern', 'applied',           DATE '2026-11-10'),
  ('Canva',       'Frontend Intern',          'online_assessment', DATE '2026-11-12'),
  ('Airwallex',   'Backend Intern',           'interview',         DATE '2026-11-05'),
  ('Culture Amp', 'Software Engineer Intern', 'wishlist',          NULL),
  ('Displayr',    'Full Stack Intern',        'applied',           DATE '2026-11-14')
) AS v(company, role, status, date_applied)
WHERE u.email = 'dev@example.com'
ON CONFLICT DO NOTHING;

-- One starting history entry for each seeded application
INSERT INTO status_history (application_id, from_status, to_status, changed_at)
SELECT a.id, NULL::text, a.status, a.created_at
FROM applications a
JOIN users u ON u.id = a.user_id
WHERE u.email = 'dev@example.com'
  AND NOT EXISTS (SELECT 1 FROM status_history h WHERE h.application_id = a.id);