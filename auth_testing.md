# GLITCH Auth Testing Playbook

## Step 1: Create Test User & Session

```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  avatar: null,
  glitch_tokens: 10,
  glitch_points: 0,
  role: 'user',
  auth_provider: 'google',
  referral_code: 'GLITCHTEST1',
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000).toISOString(),
  created_at: new Date().toISOString()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API

```bash
API_URL=https://ai-drip-studio-1.preview.emergentagent.com

# Health check
curl -s "$API_URL/api/health"

# Login
curl -s -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@glitch.com","password":"admin@glitch123"}'

# Auth me (with session token)
curl -s "$API_URL/api/auth/me" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Products
curl -s "$API_URL/api/products" | python3 -c "import sys,json;d=json.load(sys.stdin);print('Products:',len(d))"
```

## Step 3: Browser Testing with Cookie

```python
await page.context.add_cookies([{
    "name": "session_token",
    "value": "YOUR_SESSION_TOKEN",
    "domain": "ai-drip-studio-1.preview.emergentagent.com",
    "path": "/",
    "httpOnly": True,
    "secure": True,
    "sameSite": "None"
}])
await page.goto("https://ai-drip-studio-1.preview.emergentagent.com/dashboard")
```

## Credentials

- Admin: admin@glitch.com / admin@glitch123
- Test user: testuser@glitch.com / Test@1234

## Checklist

- [ ] User document has user_id field
- [ ] Session user_id matches user's user_id
- [ ] /api/auth/me returns user data
- [ ] Dashboard loads after auth
- [ ] Studio page accessible
- [ ] Cart operations work
