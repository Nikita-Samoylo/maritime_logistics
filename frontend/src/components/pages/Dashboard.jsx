import { useEffect, useState, useMemo } from "react";
import { api } from "../../api/api";

export default function Dashboard() {
  const [stats, setStats] = useState({});
  const [views, setViews] = useState([]);
  const [viewData, setViewData] = useState([]);
  const [viewTitle, setViewTitle] = useState("");
  const [viewSearch, setViewSearch] = useState(""); // Поиск по View

  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ASC' });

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
      setViewSearch(""); // Сброс поиска
      setSortConfig({ key: null, direction: 'ASC' });
    } catch (err) {
      console.error(err);
    }
  };

  const requestSort = (key) => {
    let direction = 'ASC';
    if (sortConfig.key === key && sortConfig.direction === 'ASC') {
      direction = 'DESC';
    }
    setSortConfig({ key, direction });
  };

  // ✅ Обработка данных (Поиск + Сортировка)
  const processedViewData = useMemo(() => {
    let items = viewData.filter(row => 
      Object.values(row).some(val => 
        String(val).toLowerCase().includes(viewSearch.toLowerCase())
      )
    );

    if (sortConfig.key !== null) {
      items.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        if (valA === valB) return 0;
        const isNumeric = !isNaN(valA) && !isNaN(valB);
        if (isNumeric) {
          return sortConfig.direction === 'ASC' ? valA - valB : valB - valA;
        } else {
          return sortConfig.direction === 'ASC' 
            ? String(valA).localeCompare(String(valB))
            : String(valB).localeCompare(String(valA));
        }
      });
    }
    return items;
  }, [viewData, viewSearch, sortConfig]);

  return (
    <div>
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

      {views.length > 0 && (
        <div style={{ marginTop: "40px" }}>
          <h2>Доступные представления</h2>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {views.map(view => (
              <button key={view} className="btn-primary" onClick={() => loadViewData(view)}>
                {view}
              </button>
            ))}
          </div>
        </div>
      )}

      {viewData.length > 0 && (
        <div style={{ marginTop: "30px" }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0 }}>{viewTitle}</h3>
            {/* ✅ Поиск по View */}
            <input 
              className="search-input"
              placeholder="Поиск в представлении..."
              value={viewSearch}
              onChange={(e) => setViewSearch(e.target.value)}
            />
          </div>
          <table className="data-table">
            <thead>
              <tr>
                {Object.keys(viewData[0]).map(col => (
                  <th key={col} onClick={() => requestSort(col)} className="sortable-header">
                    {col.toUpperCase()}
                    <span className="sort-icon">
                      {sortConfig.key === col ? (sortConfig.direction === 'ASC' ? " ↑" : " ↓") : " ↕"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {processedViewData.map((row, i) => (
                <tr key={i}>
                  {Object.values(row).map((val, j) => (
                    <td key={j}>{val === null ? '—' : val.toString()}</td>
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