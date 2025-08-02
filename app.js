const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const { Client } = require('pg');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'public/uploads';
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Max 5 files
  },
  fileFilter: (req, file, cb) => {
    // Accept only images
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'civictrack-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true if using HTTPS
}));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Database connection function
const connectDB = () => {
  return new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'civictrack',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });
};

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session.userId) {
    return next();
  }
  res.redirect('/login');
};

// Routes

// Home page - public view of nearby issues with search, no login required
app.get('/', async (req, res) => {
  let client;
  try {
    client = connectDB();
    await client.connect();

    // Extract filters from query parameters
    const { category, status, distance, search } = req.query;

    // Build dynamic query for all issues with filters
    let query = 'SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE 1=1';
    let params = [];
    let paramIndex = 1;

    if (category && category.trim() !== '') {
      query += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }
    if (status && status.trim() !== '') {
      query += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }
    if (search && search.trim() !== '') {
      query += ` AND (description ILIKE $${paramIndex} OR location ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }
    // Distance filtering is not implemented due to lack of geolocation data

    query += ' ORDER BY date_reported DESC';

    const allIssuesResult = await client.query(query, params);
    await client.end();

    res.render('home', {
      user: req.session.user || null,
      allIssues: allIssuesResult.rows,
      category: category || '',
      status: status || '',
      distance: distance || '',
      search: search || ''
    });
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Server error');
  }
});

// Login page
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// Login handler
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  let client;
  try {
    client = connectDB();
    await client.connect();
    const result = await client.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = result.rows[0];
    await client.end();
    if (user && user.password === password) { // In real app, use hashed password comparison
      req.session.userId = user.id;
      req.session.user = user;
      res.redirect('/');
    } else {
      res.render('login', { error: 'Invalid username or password' });
    }
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.render('login', { error: 'Server error' });
  }
});

// Register page
app.get('/register', (req, res) => {
  res.render('register', { error: null });
});

// Register handler
app.post('/register', async (req, res) => {
  const { username, password, email } = req.body;
  let client;
  try {
    client = connectDB();
    await client.connect();
    const existingUser = await client.query('SELECT * FROM users WHERE username = $1', [username]);
    if (existingUser.rows.length > 0) {
      await client.end();
      return res.render('register', { error: 'Username already exists' });
    }
    await client.query(
      'INSERT INTO users (username, password, email, bio, avatar) VALUES ($1, $2, $3, $4, $5)',
      [username, password, email, null, null]
    );
    await client.end();
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.render('register', { error: 'Server error' });
  }
});

// User dashboard page with tabs for My Issues and Nearby Issues
app.get('/dashboard', isAuthenticated, async (req, res) => {
  let client;
  try {
    client = connectDB();
    await client.connect();

    const userId = req.session.userId;

    // Extract filters from query parameters
    const { category, status, distance, search, tab } = req.query;

    // Build dynamic query for nearby issues with filters
    let nearbyQuery = 'SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE 1=1';
    let nearbyParams = [];
    let paramIndex = 1;

    if (category && category.trim() !== '') {
      nearbyQuery += ` AND category = $${paramIndex}`;
      nearbyParams.push(category);
      paramIndex++;
    }
    if (status && status.trim() !== '') {
      nearbyQuery += ` AND status = $${paramIndex}`;
      nearbyParams.push(status);
      paramIndex++;
    }
    if (search && search.trim() !== '') {
      nearbyQuery += ` AND (description ILIKE $${paramIndex} OR location ILIKE $${paramIndex})`;
      nearbyParams.push(`%${search}%`);
      paramIndex++;
    }
    // Distance filtering is not implemented due to lack of geolocation data

    nearbyQuery += ' ORDER BY date_reported DESC';

    // Query for user's own issues (My Issues)
    let myIssuesQuery = 'SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE user_id = $1';
    let myIssuesParams = [userId];
    let myParamIndex = 2;

    if (category && category.trim() !== '') {
      myIssuesQuery += ` AND category = $${myParamIndex}`;
      myIssuesParams.push(category);
      myParamIndex++;
    }
    if (status && status.trim() !== '') {
      myIssuesQuery += ` AND status = $${myParamIndex}`;
      myIssuesParams.push(status);
      myParamIndex++;
    }
    if (search && search.trim() !== '') {
      myIssuesQuery += ` AND (description ILIKE $${myParamIndex} OR location ILIKE $${myParamIndex})`;
      myIssuesParams.push(`%${search}%`);
      myParamIndex++;
    }

    myIssuesQuery += ' ORDER BY date_reported DESC';

    // Execute both queries
    const nearbyIssuesResult = await client.query(nearbyQuery, nearbyParams);
    const myIssuesResult = await client.query(myIssuesQuery, myIssuesParams);

    await client.end();

    res.render('dashboard', {
      user: req.session.user,
      nearbyIssues: nearbyIssuesResult.rows,
      myIssues: myIssuesResult.rows,
      category: category || '',
      status: status || '',
      distance: distance || '',
      search: search || '',
      tab: tab || 'nearby'
    });
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Server error');
  }
});

// Report new issue page
app.get('/report', isAuthenticated, (req, res) => {
  res.render('report', { error: null });
});

app.post('/report', isAuthenticated, upload.array('images', 5), async (req, res) => {
  const { category, description, location, anonymous } = req.body;
  const userId = req.session.userId;
  let client;
  
  try {
    client = connectDB();
    await client.connect();
    
    // Process uploaded images
    let imagePaths = [];
    if (req.files && req.files.length > 0) {
      imagePaths = req.files.map(file => `/uploads/${file.filename}`);
    }
    
    console.log('Image paths to save:', imagePaths);
    
    await client.query(
      'INSERT INTO issues (user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images) VALUES ($1, $2, $3, $4, $5, NOW(), NULL, NULL, NULL, $6, $7)',
      [userId, category, description, location, 'Reported', anonymous === 'on', imagePaths]
    );
    await client.end();
    res.redirect('/home');
  } catch (err) {
    console.error('Error inserting issue:', err);
    if (client) await client.end();
    res.render('report', { error: 'Failed to report issue' });
  }
});

// Issue details page
app.get('/issue/:id', async (req, res) => {
  const issueId = parseInt(req.params.id);
  let client;
  try {
    client = connectDB();
    await client.connect();
    const result = await client.query('SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE id = $1', [issueId]);
    const issue = result.rows[0];
    await client.end();
    if (!issue) {
      return res.status(404).render('404');
    }
    res.render('issue-detail', { issue, user: req.session.user });
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Server error');
  }
});

// Profile page
app.get('/profile', isAuthenticated, async (req, res) => {
  let client;
  try {
    client = connectDB();
    await client.connect();
    const userId = req.session.userId;
    const myIssuesResult = await client.query('SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE user_id = $1 ORDER BY date_reported DESC', [userId]);
    await client.end();
    res.render('profile', { user: req.session.user, error: null, myIssues: myIssuesResult.rows });
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.render('profile', { user: req.session.user, error: 'Failed to load profile data', myIssues: [] });
  }
});

// Profile update handler
app.post('/profile', isAuthenticated, upload.single('avatar'), async (req, res) => {
  const { email, bio } = req.body;
  const userId = req.session.userId;
  let client;
  try {
    client = connectDB();
    await client.connect();
    
    // Handle avatar upload
    let avatarPath = null;
    if (req.file) {
      avatarPath = `/uploads/${req.file.filename}`;
    }
    
    // Update user data
    if (avatarPath) {
      await client.query('UPDATE users SET email = $1, bio = $2, avatar = $3 WHERE id = $4', [email, bio, avatarPath, userId]);
    } else {
      await client.query('UPDATE users SET email = $1, bio = $2 WHERE id = $3', [email, bio, userId]);
    }
    
    // Update session user info
    const result = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
    await client.end();
    req.session.user = result.rows[0];
    res.redirect('/profile');
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.render('profile', { user: req.session.user, error: 'Failed to update profile' });
  }
});

// Profile avatar update handler
app.post('/profile/avatar', isAuthenticated, upload.single('avatar'), async (req, res) => {
  const userId = req.session.userId;
  let client;
  try {
    client = connectDB();
    await client.connect();
    
    // Handle avatar upload
    let avatarPath = null;
    if (req.file) {
      avatarPath = `/uploads/${req.file.filename}`;
      
      // Update user avatar
      await client.query('UPDATE users SET avatar = $1 WHERE id = $2', [avatarPath, userId]);
      
      // Update session user info
      const result = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
      await client.end();
      req.session.user = result.rows[0];
      res.status(200).send('Avatar updated successfully');
    } else {
      await client.end();
      res.status(400).send('No file provided');
    }
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Failed to update avatar');
  }
});

// Edit issue page
app.get('/issue/:id/edit', isAuthenticated, async (req, res) => {
  const issueId = parseInt(req.params.id);
  const userId = req.session.userId;
  let client;
  try {
    client = connectDB();
    await client.connect();
    const result = await client.query('SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE id = $1 AND user_id = $2', [issueId, userId]);
    const issue = result.rows[0];
    await client.end();
    if (!issue) {
      return res.status(404).send('Issue not found or access denied');
    }
    if (issue.status.toLowerCase() !== 'reported') {
      return res.status(403).send('Only issues with status "Reported" can be edited');
    }
    res.render('edit-issue', { issue, error: null });
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Server error');
  }
});

// Edit issue handler
app.post('/issue/:id/edit', isAuthenticated, upload.array('images', 5), async (req, res) => {
  const issueId = parseInt(req.params.id);
  const userId = req.session.userId;
  const { category, description, location, anonymous } = req.body;
  let client;
  try {
    client = connectDB();
    await client.connect();

    // Fetch existing issue to check status and existing images
    const existingResult = await client.query('SELECT * FROM issues WHERE id = $1 AND user_id = $2', [issueId, userId]);
    const existingIssue = existingResult.rows[0];
    if (!existingIssue) {
      await client.end();
      return res.status(404).send('Issue not found or access denied');
    }
    if (existingIssue.status.toLowerCase() !== 'reported') {
      await client.end();
      return res.status(403).send('Only issues with status "Reported" can be edited');
    }

    // Process uploaded images
    let newImagePaths = [];
    if (req.files && req.files.length > 0) {
      newImagePaths = req.files.map(file => `/uploads/${file.filename}`);
    }

    // Combine existing images with new images
    const updatedImages = existingIssue.images ? existingIssue.images.concat(newImagePaths) : newImagePaths;

    await client.query(
      'UPDATE issues SET category = $1, description = $2, location = $3, anonymous = $4, images = $5 WHERE id = $6',
      [category, description, location, anonymous === 'on', updatedImages, issueId]
    );
    await client.end();
    res.redirect('/profile');
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.render('edit-issue', { issue: { id: issueId, category, description, location, anonymous }, error: 'Failed to update issue' });
  }
});

// Delete issue handler
app.post('/issue/:id/delete', isAuthenticated, async (req, res) => {
  const issueId = parseInt(req.params.id);
  const userId = req.session.userId;
  let client;
  try {
    client = connectDB();
    await client.connect();

    // Check if issue exists and belongs to user and status is "Reported"
    const result = await client.query('SELECT id, user_id, category, description, location, status, date_reported, assigned_date, in_progress_date, resolved_date, anonymous, images FROM issues WHERE id = $1 AND user_id = $2', [issueId, userId]);
    const issue = result.rows[0];
    if (!issue) {
      await client.end();
      return res.status(404).send('Issue not found or access denied');
    }
    if (issue.status.toLowerCase() !== 'reported') {
      await client.end();
      return res.status(403).send('Only issues with status "Reported" can be deleted');
    }

    await client.query('DELETE FROM issues WHERE id = $1', [issueId]);
    await client.end();
    res.redirect('/profile');
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Failed to delete issue');
  }
});

// Assign issue to municipal worker
app.post('/issue/:id/assign', isAuthenticated, async (req, res) => {
  const issueId = parseInt(req.params.id);
  let client;
  try {
    client = connectDB();
    await client.connect();
    
    // Update issue status and set assigned_date
    await client.query(
      'UPDATE issues SET status = $1, assigned_date = NOW() WHERE id = $2',
      ['In Progress', issueId]
    );
    await client.end();
    res.redirect('/issue/' + issueId);
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Failed to assign issue');
  }
});

// Mark issue as "In Progress"
app.post('/issue/:id/in-progress', isAuthenticated, async (req, res) => {
  const issueId = parseInt(req.params.id);
  let client;
  try {
    client = connectDB();
    await client.connect();
    
    // Update issue status and set in_progress_date if not already set
    await client.query(
      'UPDATE issues SET status = $1, in_progress_date = CASE WHEN in_progress_date IS NULL THEN NOW() ELSE in_progress_date END WHERE id = $2',
      ['In Progress', issueId]
    );
    await client.end();
    res.redirect('/issue/' + issueId);
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Failed to update issue status');
  }
});

// Mark issue as "Resolved"
app.post('/issue/:id/resolve', isAuthenticated, async (req, res) => {
  const issueId = parseInt(req.params.id);
  let client;
  try {
    client = connectDB();
    await client.connect();
    
    // Update issue status and set resolved_date
    await client.query(
      'UPDATE issues SET status = $1, resolved_date = NOW() WHERE id = $2',
      ['Resolved', issueId]
    );
    await client.end();
    res.redirect('/issue/' + issueId);
  } catch (err) {
    console.error(err);
    if (client) await client.end();
    res.status(500).send('Failed to resolve issue');
  }
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404');
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something went wrong!');
});

// Start server
app.listen(PORT, () => {
  console.log(`CivicTrack server is running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to view the application`);
});

module.exports = app;
