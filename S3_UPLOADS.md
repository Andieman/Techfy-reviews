S3 Uploads — Guide
===================

This document explains how to enable/use S3 for storing uploads in this project (optional). It covers required env vars, IAM policy, how the server integrates, how to test, and a small Node script pattern for migrating existing local uploads to S3.

1) Overview
-----------

- The server's `saveDataUrl()` will upload files to S3 when `S3_BUCKET` is set. For public objects it returns the public URL (`S3_BASE_URL/<key>`). For private objects (when `S3_PRIVATE=true`) it stores a proxy path `/s3/<key>` and the server exposes `GET /s3/:key` which generates a presigned GET and redirects to it.
- Code locations:
  - `server/index.js` — S3 initialization, `saveDataUrl()`, and `/s3/:key` presign redirect.

2) Required environment variables
-------------------------------

Set these in your environment (Render, Docker, or local .env):

- `S3_BUCKET` — the bucket name (required to enable S3 uploads)
- `S3_REGION` — bucket region (optional but recommended)
- `S3_BASE_URL` — optional override for the public base URL (defaults to `https://<bucket>.s3.<region>.amazonaws.com`)
- `S3_PRIVATE` — `true|false` (if true, files are not made public and server returns `/s3/<key>` proxy paths)
- `S3_ACL` — optional (e.g. `public-read`); if not set and bucket is public, server will set `public-read` for public mode
- `S3_URL_EXPIRES` — presigned URL expiry in seconds (default 3600)

Also ensure AWS credentials are available to the process via one of the usual ways:

- `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` env vars (and `AWS_SESSION_TOKEN` if needed)
- or attach an IAM role to the host (Render/EC2) that grants S3 permissions

3) Minimal IAM policy (for uploads & deletes & presign)
----------------------------------------------------

Attach an IAM policy that allows PutObject/GetObject/DeleteObject on the specific bucket and keys. Example (restrict `Resource` if possible):

{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::YOUR_BUCKET_NAME",
        "arn:aws:s3:::YOUR_BUCKET_NAME/*"
      ]
    }
  ]
}

4) How the app uses S3
----------------------

- On upload `saveDataUrl()` will:
  - compute a key (the filename passed in), and `PutObject` to S3.
  - if `S3_PRIVATE` is truthy, return `/s3/<key>` (proxy path). Otherwise return `S3_BASE_URL/<key>`.
- `/s3/:key` endpoint uses the AWS SDK presigner to return a temporary URL (server currently redirects to the signed URL).
- When deleting posts the server attempts to delete S3 objects for both public S3 URLs and proxy `/s3/<key>` values.

5) Turning S3 on (quick steps)
-------------------------------

1. Add env vars to your environment (Render dashboard or `.env` locally). Example `.env` (local only):

```powershell
S3_BUCKET=your-bucket-name
S3_REGION=us-east-1
S3_PRIVATE=false
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
S3_ACL=public-read
```

2. Install the AWS SDK deps (already listed in `package.json` if you've pulled latest changes):

```powershell
npm install
```

3. Restart the server. Create a post with a thumbnail from the admin UI. Confirm the returned `thumbnail_url` is either a public URL (S3_BASE_URL/...) or `/s3/<key>` for private mode.

4. To test the private proxy endpoint in a browser, open `https://your-site/s3/<key>` — the server will redirect to a presigned S3 URL.

6) Test endpoints (server includes these helpers)
-----------------------------------------------

- POST `/api/admin/s3-test` (admin-only) — uploads a tiny test object and returns `{ ok:true, key, url }`.
- DELETE `/api/admin/s3-test/:key` (admin-only) — deletes the test object.

Example (PowerShell using Invoke-RestMethod). You need an admin cookie set in your session (the server uses `token` cookie):

```powershell
# upload test object
Invoke-RestMethod -Uri http://localhost:3000/api/admin/s3-test -Method Post -WebSession $ws

# delete
Invoke-RestMethod -Uri "http://localhost:3000/api/admin/s3-test/$key" -Method Delete -WebSession $ws
```

7) Migrating existing local uploads to S3
---------------------------------------

Below is a small Node.js script pattern you can adapt to upload files from `uploads/` to S3 and update DB records to point to the new S3 URL or proxy path. This is a starting point—test on a copy of your DB first.

Snippet (adapt and run from project root):

```js
// migrate-uploads-to-s3.js (example)
import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const s3 = new S3Client({ region: process.env.S3_REGION });
const BUCKET = process.env.S3_BUCKET;

(async ()=>{
  const db = await open({ filename: './blog.sqlite', driver: sqlite3.Database });
  const rows = await db.all('select id, thumbnail_url, images_json from posts');
  for(const row of rows){
    // detect local paths
    if(row.thumbnail_url && row.thumbnail_url.startsWith('/uploads/')){
      const file = path.join(__dirname, '..', row.thumbnail_url);
      if(fs.existsSync(file)){
        const key = `migrated/${path.basename(file)}`;
        const body = fs.readFileSync(file);
        await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: body }));
        const newUrl = `${process.env.S3_BASE_URL}/${encodeURIComponent(key)}`;
        await db.run('update posts set thumbnail_url = ? where id = ?', [newUrl, row.id]);
      }
    }
    // similar for images_json array
  }
  console.log('done');
  process.exit(0);
})();
```

8) Notes and caveats
--------------------

- When `S3_PRIVATE=true` the stored value is `/s3/<key>`. The client should use the server `/s3/:key` path (server redirects to a presigned URL). If you prefer JSON presigned URLs instead of redirects, change `app.get('/s3/:key')` in `server/index.js` to return JSON containing `url`.
- Make sure bucket CORS allows the required origins if you ever call S3 directly from the browser.
- On Render, set AWS credentials in environment variables or use an instance role if available. Also ensure `npm install` runs during build so the AWS SDK is present.

If you want, I can also:

- Add a tiny admin button in `admin.html` to call `/api/admin/s3-test` and show the result.
- Create a migration script in `server/scripts/` tailored to your DB (I can generate it and test locally).

---

If you'd like me to add the optional admin UI or scaffold the migration script in the repo now, tell me and I'll implement it and run a quick local smoke test.
