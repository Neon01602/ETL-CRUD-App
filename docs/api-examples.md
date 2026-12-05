# API examples

Register:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Sample User","email":"sample@example.com","password":"change-this-password"}' \
  -c cookies.txt
```

Read your own profile:
```bash
curl http://localhost:3000/api/users/me -b cookies.txt
```

Update your own profile:
```bash
curl -X PUT http://localhost:3000/api/users/me \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"name":"Sample User","phone":"9999999999","bio":"Learning AWS"}'
```

Try ETL endpoint without token (must return 401):
```bash
curl -i "http://localhost:3000/api/etl/users?limit=10&offset=0"
```

Authorized ETL request:
```bash
curl -i "http://localhost:3000/api/etl/users?limit=10&offset=0" \
  -H "Authorization: Bearer YOUR_ETL_API_TOKEN"
```

Never paste a real token into a shared terminal recording, screenshot, issue, or source file.
