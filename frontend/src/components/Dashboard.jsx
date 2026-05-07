import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {

  const [stats, setStats] = useState({});
  const [views, setViews] = useState([]);
  const [viewData, setViewData] = useState([]);
  const [viewTitle, setViewTitle] = useState("");

  useEffect(() => {
    loadStats();
    loadViews();
  }, []);

  const loadStats = async () => {
    try {
      const res = await api.get("/dashboard");
      setStats(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadViews = async () => {
    try {
      const res = await api.get("/dashboard/views");
      setViews(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadViewData = async (viewName) => {
    try {
      const res = await api.get(`/dashboard/view/${viewName}`);
      setViewData(res.data);
      setViewTitle(viewName);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>

      {/* ===== Статистика ===== */}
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

      {/* ===== Представления ===== */}
      {views.length > 0 && (
        <div style={{ marginTop: "40px" }}>
          <h2>Доступные представления</h2>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {views.map(view => (
              <button
                key={view}
                className="btn-primary"
                onClick={() => loadViewData(view)}
              >
                {view}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===== Таблица данных ===== */}
      {viewData.length > 0 && (
        <div style={{ marginTop: "30px" }}>
          <h3>{viewTitle}</h3>
          <table className="data-table">
            <thead>
              <tr>
                {Object.keys(viewData[0]).map(col => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {viewData.map((row, i) => (
                <tr key={i}>
                  {Object.values(row).map((val, j) => (
                    <td key={j}>{val}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}