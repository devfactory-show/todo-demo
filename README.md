# todo-demo

A small to-do app ("Today") used in DevFactory's demo videos. Add tasks, tick them off, edit a title in place, filter and clear what is done. Light and dark themes follow the system setting.

Built with Vite, React and TypeScript. The API is a small in-memory Node handler, so the list starts empty and is lost when the server stops.

## Run it

Needs Node 22.12 or later.

```sh
npm install
npm run dev     # http://localhost:5173 : the page and /api on one port
npm test        # API and UI tests (Vitest)
```

For a production build: `npm run build`, then `npm start` serves `dist/` and the API on port 5173 (`PORT` changes it).

## API

| Request | Answer |
|---|---|
| `GET /api/todos` | the list |
| `POST /api/todos` `{ "title": "…" }` | the new task, `201` |
| `PATCH /api/todos/:id` `{ "done": true }` and/or `{ "title": "…" }` | the changed task |
| `DELETE /api/todos/:id` | `204` |

## Contributing

Changes arrive as pull requests on their own branch, and the team reviews each one before it is merged.
