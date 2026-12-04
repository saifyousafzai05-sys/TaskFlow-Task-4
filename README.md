# TaskFlow — Task 4: Customer View and Board Filtering

This is a separate Task 4 implementation based on the project brief.

## Included features

- `GET /orders/:id` returns one order with its customer details and order timeline.
- `GET /orders?search=ali&status=Preparing` supports board search and status filtering.
- React customer page at `/orders/:id`.
- Search by customer name, order ID, or status.
- Status dropdown: All, Pending, Preparing, Ready, Delivered.
- Socket.io updates the board and customer page when an order status changes.

## Project structure

```text
Task4_Customer_View_and_Filtering/
├── backend/
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
└── README.md
```

## Run the backend

Open a terminal in the `backend` folder:

```bash
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.

## Run the frontend

Open a second terminal in the `frontend` folder:

```bash
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Test the API

- All orders: `http://localhost:5000/orders`
- Search: `http://localhost:5000/orders?search=Ali`
- Filter: `http://localhost:5000/orders?status=Preparing`
- Search + filter: `http://localhost:5000/orders?search=Ali&status=Preparing`
- Customer details: `http://localhost:5000/orders/1`

## Important note

This standalone Task 4 version uses sample order data in `backend/server.js` so it can run independently. When merging it into your existing Task 2/3 project, keep your existing database and replace the sample `orders` array with your database queries. The API response fields used by the frontend are `id`, `customer`, `status`, `timestamp`, `items`, `total`, and `history`.
