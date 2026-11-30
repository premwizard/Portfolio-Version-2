-- Create the testimonials table
CREATE TABLE testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  company text,
  feedback text NOT NULL,
  linkedin text,
  rating int DEFAULT 5,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;

-- 1. Policy: Anyone can submit a pending testimonial within safe length bounds
CREATE POLICY "Enable insert access for all users" ON testimonials
  FOR INSERT
  WITH CHECK (
    status = 'pending'
    AND char_length(name) BETWEEN 2 AND 80
    AND char_length(role) BETWEEN 2 AND 80
    AND char_length(feedback) BETWEEN 10 AND 1200
    AND (linkedin IS NULL OR char_length(linkedin) <= 220)
  );

-- 2. Policy: Anyone can read approved testimonials
CREATE POLICY "Enable read access for approved testimonials" ON testimonials
  FOR SELECT
  USING (status = 'approved');

-- 3. Policy: Restrict admin mutations to authenticated admin role/user in production
-- Replace `auth.role() = 'authenticated'` with your specific admin UID check (`auth.uid() = '<admin-uuid>'`)
CREATE POLICY "Enable full access for admins" ON testimonials
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');


-- ==========================================
-- VISITOR COUNTER
-- ==========================================

-- Create the portfolio_stats table
CREATE TABLE portfolio_stats (
  id int PRIMARY KEY,
  visits int DEFAULT 0
);

-- Insert initial row
INSERT INTO portfolio_stats (id, visits) VALUES (1, 0);

-- Enable RLS
ALTER TABLE portfolio_stats ENABLE ROW LEVEL SECURITY;

-- 4. Policy: Anyone can read portfolio_stats
CREATE POLICY "Enable read access for stats" ON portfolio_stats
  FOR SELECT
  USING (true);

-- 5. Policy: Anyone can update portfolio_stats
CREATE POLICY "Enable update access for stats" ON portfolio_stats
  FOR UPDATE
  USING (true)
  WITH CHECK (true);
