-- Made-up patients for trying the staff dashboard on this computer (npm run sample-data).
-- Open the site once first, so that the tables exist.
INSERT OR IGNORE INTO chats (id, name, phone, needs_staff, created_at, last_in_at) VALUES
 ('wa:919800000001', 'Ravi Kumar', '9800000001', NULL, unixepoch()*1000 - 7200000, unixepoch()*1000 - 7000000),
 ('wa:919800000002', 'Lakshmi Bhat', '9800000002', 'Asks if she can take a painkiller before the visit', unixepoch()*1000 - 1800000, unixepoch()*1000 - 1700000);
INSERT OR IGNORE INTO messages (id, chat, role, text, at) VALUES
 ('s1', 'wa:919800000001', 'patient', 'Hello, I am Ravi. I want to book a teeth cleaning.', unixepoch()*1000 - 7200000),
 ('s2', 'wa:919800000001', 'assistant', 'Welcome, Ravi! Which day and time would suit you?', unixepoch()*1000 - 7190000),
 ('s3', 'wa:919800000001', 'patient', 'Tomorrow evening', unixepoch()*1000 - 7000000),
 ('s4', 'wa:919800000001', 'assistant', 'Thank you! I have asked for 5:30 pm with Dr. Ananya Hegde. Our clinic team will confirm it shortly.', unixepoch()*1000 - 6990000),
 ('s5', 'wa:919800000002', 'patient', 'My gum is sore after the filling. Can I take a painkiller?', unixepoch()*1000 - 1700000),
 ('s6', 'wa:919800000002', 'assistant', 'A dentist should answer that, so I have passed it to our team. They will reply to you here.', unixepoch()*1000 - 1690000);
INSERT OR IGNORE INTO appointments (chat, name, phone, treatment, dentist, date, time, note, status, source, created_at) VALUES
 ('wa:919800000001', 'Ravi Kumar', '9800000001', 'cleaning', 'ananya', date('now', '+5 hours', '+30 minutes', '+1 day'), '17:30', '', 'requested', 'assistant', unixepoch()*1000),
 (NULL, 'Fathima S', '9800000003', 'checkup', 'ananya', date('now', '+5 hours', '+30 minutes', '+1 day'), '11:00', 'Upper left first big back tooth (tooth 26) hurts with cold or sweet things.', 'requested', 'website', unixepoch()*1000),
 (NULL, 'Joseph D', '9800000004', 'braces', 'meera', date('now', '+5 hours', '+30 minutes', '+2 days'), '10:30', '', 'confirmed', 'website', unixepoch()*1000);
