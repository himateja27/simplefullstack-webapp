# Employee Management

A small FastAPI and React employee management project. The backend exposes full employee CRUD operations. The frontend is intentionally read-only and uses only the get-all and get-by-ID endpoints.

## Backend

```bash
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

The API runs at `http://localhost:8000`, with interactive documentation at `http://localhost:8000/docs`.

Available routes:

- `GET /employees`
- `GET /employees/{employee_id}`
- `POST /employees`
- `PUT /employees/{employee_id}`
- `DELETE /employees/{employee_id}`

Employee records are stored in memory for this simple example and reset whenever the API restarts.

Run backend tests:

```bash
pytest backend/tests -q
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api` to FastAPI. To use a deployed API instead, set `VITE_API_URL` to its base URL.
