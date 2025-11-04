Render deployment guide — Techfy Reviews

This file explains how to deploy the full app (Node server + static site) to Render using the included `Dockerfile`.

Prerequisites
- A GitHub repo containing this project.
- A Render account (https://render.com).

1) Push repo to GitHub
- Create a new repository and push the project root (this folder) to GitHub.

2) Create a managed Postgres database on Render
- In Render dashboard, click New -> PostgreSQL.
- Choose plan, create the database. When ready, copy the DATABASE_URL value.

3) Create the Web Service
- In Render, click New -> Web Service.
- Connect your GitHub repo and pick the branch to deploy.
- Choose "Docker" as the environment (the repo contains a Dockerfile).
- Set the following Environment variables in the Render service settings:
  - DATABASE_URL = <your DATABASE_URL from step 2>
  - JWT_SECRET = <a long random secret>
  - ADMIN_EMAIL = <seed admin email>
  - ADMIN_PASSWORD = <seed password>

S3 (optional) - for persistent uploads
- If you want uploaded images to persist across deploys, configure S3 and set these env vars in Render:
  - S3_BUCKET = <your S3 bucket name>
  - S3_REGION = <your S3 region, e.g. us-east-1>
  - AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY (Render secrets)
  - (optional) S3_ACL = public-read (default)
  - (optional) S3_BASE_URL = custom base URL if you use a different endpoint

The app will automatically upload images to S3 when S3_BUCKET is set and will use S3 URLs for thumbnails and images.

4) Migrations
- If you're using Postgres, run the migration script once (Render provides a Console for the service):
  - In Render dashboard open the service -> Shell/Runs -> Run a command:
    node server/scripts/migrate.js
- Alternatively run it from your machine with DATABASE_URL set in your environment.

5) (Optional) Seed admin
- Run `node server/scripts/seed-admin.js` with ADMIN_EMAIL and ADMIN_PASSWORD set in env to create an admin user.

6) Uploads
- The app writes uploads to the `uploads/` directory. On Render the container disk is ephemeral.
- For production use, consider using S3-compatible object storage. I can add S3 support if you want.

7) Logs and console
- Use Render's logs for troubleshooting. Console output from `server/index.js` shows server URL and DB selection.

That's it — Render will build the Docker image and run the service. Open the service URL to view the site and the Admin UI.
