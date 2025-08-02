const request = require('supertest');
const app = require('../app');

describe('GET /', () => {
  it('should return 200 and render public home page', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('All Issues');
  });
});

describe('GET /dashboard', () => {
  it('should redirect to login if not authenticated', async () => {
    const res = await request(app).get('/dashboard');
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  it('should return 200 and render dashboard with tabs when authenticated', async () => {
    // Mock authentication by setting session cookie manually
    const agent = request.agent(app);

    // Simulate login by posting to /login with valid credentials
    await agent
      .post('/login')
      .send({ username: 'testuser', password: 'testpass' })
      .expect(302);

    const res = await agent.get('/dashboard');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('Dashboard');
    expect(res.text).toContain('My Issues');
    expect(res.text).toContain('Nearby Issues');
  });
});
