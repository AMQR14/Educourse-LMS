# EduCourse frontend

The React and Vite frontend for the EduCourse learning management system.

## Run locally

```sh
npm install
npm run dev
```

Set `VITE_API_URL` to the Laravel API base URL, including `/api`. For example:

```env
VITE_API_URL=http://localhost:8000/api
```

If `VITE_API_URL` is not set, the frontend falls back to
`http://localhost:8000/api`.

## Checks

```sh
npm run lint
npm run build
```
