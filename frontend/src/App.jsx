import { useEffect, useState } from "react";
import { Link, Route, Routes, useParams } from "react-router-dom";
import { Search, Package, Clock3, CheckCircle2, ChefHat, ArrowLeft, RefreshCw } from "lucide-react";
import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const STATUSES = ["All", "Pending", "Preparing", "Ready", "Delivered"];

function StatusBadge({ status }) {
  return <span className={`status status-${status.toLowerCase()}`}>{status}</span>;
}

function Header() {
  return (
    <header className="topbar">
      <Link className="brand" to="/">task<span>flow</span></Link>
      <span className="topbar-label">LIVE ORDER MANAGEMENT</span>
    </header>
  );
}

function OrderBoard() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      setError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status !== "All") params.set("status", status);
      const response = await fetch(`${API_URL}/orders?${params.toString()}`);
      if (!response.ok) throw new Error("Could not load orders.");
      const data = await response.json();
      setOrders(data.orders);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(loadOrders, 250);
    return () => clearTimeout(timer);
  }, [search, status]);

  useEffect(() => {
    const socket = io(API_URL);
    socket.on("orderUpdated", (updatedOrder) => {
      setOrders((current) => {
        const next = current.map((order) => order.id === updatedOrder.id ? updatedOrder : order);
        const exists = current.some((order) => order.id === updatedOrder.id);
        if (!exists && (status === "All" || status === updatedOrder.status)) {
          return [...next, updatedOrder].filter((order) =>
            !search || order.customer.toLowerCase().includes(search.toLowerCase())
          );
        }
        return next.filter((order) =>
          (status === "All" || order.status === status) &&
          (!search || order.customer.toLowerCase().includes(search.toLowerCase()))
        );
      });
    });
    return () => socket.disconnect();
  }, [search, status]);

  return (
    <main className="container">
      <section className="page-heading">
        <div>
          <p className="eyebrow">RESTAURANT DASHBOARD</p>
          <h1>Live order board</h1>
          <p className="muted">Search and filter orders. Updates appear live.</p>
        </div>
        <button className="refresh-button" onClick={loadOrders}><RefreshCw size={16} /> Refresh</button>
      </section>

      <section className="filter-panel">
        <label className="search-box">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search customer, order ID or status..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="status-filter">
          <span>Filter status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </section>

      <div className="results-line">{orders.length} order{orders.length === 1 ? "" : "s"} found</div>
      {error && <div className="error-message">{error} Make sure the backend is running on port 5000.</div>}
      {loading ? <div className="empty-state">Loading orders...</div> : (
        <section className="order-grid">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="card-top">
                <span className="order-id">ORDER #{order.id}</span>
                <StatusBadge status={order.status} />
              </div>
              <h2>{order.customer}</h2>
              <p className="muted small"><Clock3 size={14} /> {order.timestamp}</p>
              <div className="card-bottom">
                <span>{order.items?.length || 0} items</span>
                <Link className="text-link" to={`/orders/${order.id}`}>Customer view <span>→</span></Link>
              </div>
            </article>
          ))}
          {orders.length === 0 && <div className="empty-state">No orders match your search.</div>}
        </section>
      )}
    </main>
  );
}

function CustomerOrder() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOrder() {
      try {
        const response = await fetch(`${API_URL}/orders/${id}`);
        if (!response.ok) throw new Error(response.status === 404 ? "This order could not be found." : "Unable to load order.");
        const data = await response.json();
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrder();

    const socket = io(API_URL);
    socket.on("orderUpdated", (updatedOrder) => {
      if (String(updatedOrder.id) === String(id)) setOrder(updatedOrder);
    });
    return () => { active = false; socket.disconnect(); };
  }, [id]);

  if (loading) return <main className="container"><div className="empty-state">Loading order...</div></main>;
  if (error || !order) return <main className="container"><div className="error-message">{error || "Order not found."}</div><Link to="/" className="text-link"><ArrowLeft size={16} /> Back to board</Link></main>;

  const steps = ["Pending", "Preparing", "Ready", "Delivered"];
  const currentIndex = steps.indexOf(order.status);

  return (
    <main className="container customer-page">
      <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to live board</Link>
      <section className="customer-heading">
        <div>
          <p className="eyebrow">CUSTOMER ORDER DETAILS</p>
          <h1>Your order is {order.status.toLowerCase()}</h1>
          <p className="muted">Order #{order.id} · {order.customer}</p>
        </div>
        <StatusBadge status={order.status} />
      </section>

      <section className="detail-layout">
        <article className="panel timeline-panel">
          <h2><Package size={19} /> Order timeline</h2>
          <div className="timeline">
            {order.history.map((event, index) => {
              const Icon = event.status === "Delivered" ? CheckCircle2 : event.status === "Preparing" ? ChefHat : Clock3;
              return (
                <div className="timeline-item" key={`${event.status}-${index}`}>
                  <div className={`timeline-icon ${index <= currentIndex ? "completed" : ""}`}><Icon size={17} /></div>
                  <div className="timeline-content">
                    <strong>{event.status}</strong>
                    <p>{event.note}</p>
                    <time>{event.time}</time>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <aside className="panel summary-panel">
          <h2>Order summary</h2>
          <div className="summary-row"><span>Customer</span><strong>{order.customer}</strong></div>
          <div className="summary-row"><span>Order number</span><strong>#{order.id}</strong></div>
          <div className="summary-row"><span>Order date</span><strong>{order.timestamp}</strong></div>
          <div className="summary-divider" />
          <h3>Items</h3>
          <ul className="item-list">{order.items.map((item) => <li key={item}>{item}</li>)}</ul>
          <div className="total-row"><span>Total</span><strong>Rs. {Number(order.total).toLocaleString()}</strong></div>
        </aside>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<OrderBoard />} />
        <Route path="/orders/:id" element={<CustomerOrder />} />
        <Route path="*" element={<main className="container"><h1>Page not found</h1><Link to="/" className="text-link">Go to board</Link></main>} />
      </Routes>
      <footer className="footer">TaskFlow · Live order tracking</footer>
    </>
  );
}
