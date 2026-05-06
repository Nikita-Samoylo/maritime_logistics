import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {

  const [stats, setStats] = useState({});

  useEffect(() => {
    api.get("/dashboard")
      .then(res => setStats(res.data));
  }, []);

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <h3>Суда</h3>
        <p>{stats.vessels}</p>
      </div>

      <div className="stat-card">
        <h3>Заказы</h3>
        <p>{stats.bookings}</p>
      </div>

      <div className="stat-card">
        <h3>Выручка</h3>
        <p>${stats.revenue}</p>
      </div>
    </div>
  );
}