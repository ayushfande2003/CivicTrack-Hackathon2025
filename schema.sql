-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  bio TEXT,
  avatar VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create issues table
CREATE TABLE IF NOT EXISTS issues (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'Reported',
  date_reported TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_date TIMESTAMP,
  in_progress_date TIMESTAMP,
  resolved_date TIMESTAMP,
  anonymous BOOLEAN DEFAULT FALSE,
  images TEXT[] -- Array of image URLs or paths
);

-- Insert sample data for testing
INSERT INTO users (username, password, email) VALUES 
  ('admin', 'admin123', 'admin@civictrack.com'),
  ('user1', 'password1', 'user1@example.com');

INSERT INTO issues (user_id, category, description, location, status, date_reported, anonymous, images) VALUES 
  (2, 'Roads', 'Large pothole causing traffic issues', 'Gota bridge, Ahmedabad', 'Reported', '2025-03-15', FALSE, ARRAY['/images/pothole1.jpg']),
  (2, 'Streetlights', 'Streetlight not working for past week', 'Near Gota bridge, Ahmedabad', 'In Progress', '2025-03-10', TRUE, ARRAY['/images/streetlight1.jpg']),
  (1, 'Garbage', 'Garbage piling up near bus stop', 'Gota circle, Ahmedabad', 'Reported', '2025-03-18', FALSE, ARRAY['/images/garbage1.jpg']);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_issues_user_id ON issues(user_id);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_date ON issues(date_reported);
