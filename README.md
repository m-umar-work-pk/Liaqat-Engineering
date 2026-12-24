# Liaqat Engineering

MERN stack application for Liaqat Engineering — React frontend, Express/Node.js API, MongoDB database (Mongoose), and Cloudinary for media storage.

## Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19 + Vite + Ant Design |
| **Backend** | Node.js + Express |
| **Database** | MongoDB Atlas + Mongoose |
| **Media** | Cloudinary (images, videos, audio, PDF) |
| **Auth** | JWT |
| **Deploy** | Netlify (frontend) + Render (API) |

## Project Structure

```
├── src/                 # React frontend
├── server/              # Express API
│   ├── config/          # MongoDB, Cloudinary
│   ├── controllers/
│   ├── middleware/
│   ├── models/          # Mongoose schemas
│   └── routes/
├── netlify.toml         # Netlify frontend deploy
└── render.yaml          # Render backend deploy
```

## Local Setup

### 1. Install dependencies

```bash
npm install
npm install --prefix server
```

### 2. Environment variables

**Frontend** — copy `.env.example` to `.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

**Backend** — copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/liaqat_engineering
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
FRONTEND_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
RESEND_API_KEY=your_resend_key
```

### 3. Run locally

Terminal 1 — API:

```bash
npm run dev:server
```

Terminal 2 — React app:

```bash
npm run dev
```

Or run both:

```bash
npm run dev:all
```

- Frontend: http://localhost:5173
- API: http://localhost:5000

## Cloudinary Media Upload

Uploads go through the API at `POST /api/upload` and support:

- **Images** — JPG, PNG, GIF, WebP, etc.
- **Videos** — MP4, WebM, etc.
- **Audio** — MP3, WAV, WebM voice notes, etc.
- **PDF** — documents

Files are stored in Cloudinary under `liaqat_engineering/<folder>/`.

## Deployment

### Frontend on Netlify

1. Push this repo to GitHub.
2. In [Netlify](https://app.netlify.com), create a new site from the repo.
3. Build settings (already in `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Add environment variable in Netlify:
   - `VITE_API_URL` = `https://your-api.onrender.com/api`
5. Deploy.

### Backend on Render (recommended for Express)

Netlify hosts the React app only. The Node.js API runs separately on Render:

1. In [Render](https://render.com), create a **Web Service** from this repo.
2. Use the `render.yaml` blueprint, or set manually:
   - **Root directory:** `server`
   - **Build command:** `npm install`
   - **Start command:** `npm start`
3. Add the same env vars from `server/.env.example`.
4. Set `FRONTEND_URL=https://your-site.netlify.app`.
5. Copy the Render URL and set it as `VITE_API_URL` in Netlify, then redeploy the frontend.

### MongoDB Atlas

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (0.0.0.0/0 for cloud deploy).
3. Copy the connection string into `MONGODB_URI`.

### Cloudinary

1. Create an account at [Cloudinary](https://cloudinary.com).
2. Copy **Cloud name**, **API Key**, and **API Secret** into `server/.env` and Render env vars.

## API Endpoints

| Route | Description |
|-------|-------------|
| `/api/auth` | Register, login, JWT auth |
| `/api/users` | User management |
| `/api/customers` | Customer CRUD |
| `/api/orders` | Orders |
| `/api/machines` | Machines |
| `/api/projects` | Projects |
| `/api/conversations` | Chat |
| `/api/upload` | Cloudinary file upload |
| `/api/locations` | GPS tracking |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start React dev server |
| `npm run dev:server` | Start Express API |
| `npm run dev:all` | Start both |
| `npm run build` | Build frontend for production |
| `npm run start:server` | Start API in production mode |
