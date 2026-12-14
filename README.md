# Imageboard

## Imageboard with graffiti and street-art as topic

The theme of this <a href="http://graf-streetart.herokuapp.com/" target="_blank">imageboard is graffiti and street art</a>.

This Single Page Application works with state, un-/mounting, dynamic routing, click handlers, event-emitters and watchers. It is protected against SQL injection, clickjacking, XSS and CSRF attacks.

<img src="/public/imageboard.gif" alt="gif displaying how imageboard works">

**Tech Stack:** Vue, Node/Express, PostgreSQL, Amazon S3, Jest, CSS, HTML

**Features:** upload of images with title, description and username, each image can be clicked and displayed in large with more info and the possibility to comment and also delete the image, more images can be loaded

**Credits:** Background pattern from <a href="https://www.toptal.com/designers/subtlepatterns/" target="_blank">Toptal Subtle Patterns</a>. Icons by <a href="https://ionicons.com/" target="_blank">Ionicons</a>.

## Run locally

### Prerequisites

- Node.js 22 (see `.nvmrc`; if you use nvm, run `nvm use`).
- PostgreSQL 13 or newer.
- AWS credentials only if you want to upload new images: uploads are stored in Amazon S3, not on the local disk.

### 1. Install dependencies

```bash
npm install
mkdir -p uploads
```

`uploads/` is used as temporary storage by Multer before a file is sent to S3. It is git-ignored, so a fresh clone does not contain it.

### 2. Create the database

By default `db.js` connects to `postgres:postgres:postgres@localhost:5432/imageboard`. Either create that database and role, or point `DATABASE_URL` at your own database.

With a local PostgreSQL installation:

```bash
createdb imageboard
psql -d imageboard -f sql/images.sql
```

If your PostgreSQL user or password differs, export a connection string instead:

```bash
export DATABASE_URL="postgres://YOUR_USER:YOUR_PASSWORD@localhost:5432/imageboard"
psql "$DATABASE_URL" -f sql/images.sql
```

Alternatively, run PostgreSQL with Docker:

```bash
docker run --name imageboard-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
docker exec -i imageboard-db psql -U postgres -c "CREATE DATABASE imageboard;"
docker exec -i imageboard-db psql -U postgres -d imageboard < sql/images.sql
```

### 3. Provide AWS credentials (optional)

`s3.js` reads credentials from environment variables (or `.env`) first and falls back to `secrets.json`. If neither is present, the app still starts and browsing, commenting and deleting work; only new uploads need credentials.

```bash
echo '{"AWS_KEY":"","AWS_SECRET":""}' > secrets.json
```

Uploading an image requires valid AWS credentials with write access to the bucket configured in `s3.js` (`imageboard23`), and uploaded files are then served from the URL in `config.json`. There is no local-disk fallback for uploads.

### 4. Start the app

```bash
npm start
```

Open <http://localhost:8080>. Use a different port with `PORT=3000 npm start`.

### Seeing something without S3

A new database is empty, and uploading is the only built-in way to add images. To seed a row manually:

```bash
psql "$DATABASE_URL" -c "INSERT INTO images (url, username, title, description) VALUES ('https://placehold.co/600x400/png', 'local', 'Hello', 'Seeded row');"
```

If you did not set `DATABASE_URL`, use `psql -d imageboard` instead.

### Testing

`npm test` runs the Jest/Supertest route tests. `db.js` and `s3.js` are mocked, so PostgreSQL and AWS credentials are not required.

## Deployment

Pushes to `main` run CI and then deploy to Uberspace with rsync. Pull requests only run CI. To deploy manually, open **Actions → CI → Run workflow** on `main`. The existing `./deploy.sh` still works for a manual deploy from your machine.

### One-time GitHub setup

The workflow needs one repository secret, `UBERSPACE_SSH_KEY`: the private key of an SSH key that can log in to Uberspace.

```bash
# 1. Create a dedicated key without a passphrase (CI cannot type one).
ssh-keygen -t ed25519 -C "github-actions-imageboard" -f ~/.ssh/uberspace_imageboard -N ""

# 2. Allow the public key to log in to Uberspace.
ssh-copy-id -i ~/.ssh/uberspace_imageboard.pub andy@leo.uberspace.de

# 3. Store the private key in this repository.
gh secret set UBERSPACE_SSH_KEY --repo andy-9/imageboard < ~/.ssh/uberspace_imageboard
```

The same key can be used for all three apps: add its public key to Uberspace once, then add the private key as `UBERSPACE_SSH_KEY` in each repository.

The workflow defaults to host `leo.uberspace.de`, user `andy`, port `22`, path `/home/andy/code/imageboard` and supervisor service `imageboard`. Override any of them with repository variables (**Settings → Secrets and variables → Actions → Variables**):

| Variable            | Default                      |
| ------------------- | ---------------------------- |
| `UBERSPACE_HOST`    | `leo.uberspace.de`           |
| `UBERSPACE_USER`    | `andy`                       |
| `UBERSPACE_PORT`    | `22`                         |
| `UBERSPACE_PATH`    | `/home/andy/code/imageboard` |
| `UBERSPACE_SERVICE` | `imageboard`                 |

### Server credentials

Runtime credentials stay on the server in `~/code/imageboard/.env`. The file is git-ignored and excluded from deployment, so it is never overwritten.

```bash
ssh andy@leo.uberspace.de
cd ~/code/imageboard
cp .env.example .env
chmod 600 .env
nano .env
```

(If you already have `~/code/imageboard/secrets.json` with `AWS_KEY`/`AWS_SECRET`, you can keep using it and skip those two values in `.env`.)

Fill in `DATABASE_URL`, `AWS_KEY` and `AWS_SECRET`. You can either put them in `.env` (recommended) or keep them in `~/code/imageboard/secrets.json` (already supported; `secrets.json` is excluded from deployment and not overwritten). `.env` environment variables take precedence over `secrets.json`. The deploy creates `uploads/` if needed; that directory is also excluded from syncing so uploaded files are not deleted.

### Notes

- Re-running `psql "$DATABASE_URL" -f sql/images.sql` recreates the tables, which deletes all existing images and comments.

## License

[![License](http://img.shields.io/:license-mit-blue.svg?style=flat-square)](http://badges.mit-license.org)

© 2020 <a href="https://andreashechler.com/" target="_blank">Andreas Hechler</a>
