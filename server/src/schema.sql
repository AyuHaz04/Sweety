CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('morning','after_breakfast','after_lunch','after_dinner')),
  value INT NOT NULL CHECK (value BETWEEN 40 AND 600),
  UNIQUE (user_id, reading_date, slot));
CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings (user_id, reading_date);

-- Doctor role: users are 'patient' or 'doctor'; a patient may be assigned to one doctor
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','doctor'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS doctor_id INT REFERENCES users(id) ON DELETE SET NULL;
