import { useState, useRef, useMemo } from "react";
import { api } from "../../api/api";

export default function Analytics() {
  const [data, setData] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [filterText, setFilterText] = useState(""); // Состояние поиска
  const resultsRef = useRef(null);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ASC' });

  const load = async (endpoint, titleText) => {
    setLoading(true);
    setData([]);
    setFilterText(""); // Очистка поиска при новом запросе
    setSortConfig({ key: null, direction: 'ASC' });
    try {
      const res = await api.get(`/analytics/${endpoint}`);
      setData(res.data);
      setTitle(titleText);
      
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      console.error(err);
      alert("Ошибка при получении данных");
    } finally {
      setLoading(false);
    }
  };

  const requestSort = (key) => {
    let direction = 'ASC';
    if (sortConfig.key === key && sortConfig.direction === 'ASC') {
      direction = 'DESC';
    }
    setSortConfig({ key, direction });
  };

  // ✅ Фильтрация + Сортировка
  const processedData = useMemo(() => {
    // 1. Сначала фильтруем
    let items = data.filter(row => 
      Object.values(row).some(val => 
        String(val).toLowerCase().includes(filterText.toLowerCase())
      )
    );

    // 2. Потом сортируем отфильтрованное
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
  }, [data, filterText, sortConfig]);

  const sections = [
    {
      title: "🔍 Оперативные реестры",
      buttons: [
        { key: "vessels-status-directory", label: "🚢 Статус и характеристики судов" },
        { key: "active-voyages-schedule", label: "📅 Расписание заходов (Calls)" },
        { key: "clients-orders-registry", label: "📑 Реестр всех заказов" },
        { key: "unpaid-invoices-registry", label: "💸 Реестр неоплаченных счетов" },
        { key: "invoice-lines-detail", label: "📄 Детализация услуг в счетах" },
      ]
    },
    {
      title: "⚡ Оперативка (Daily)",
      buttons: [
        { key: "fleet-location", label: "📍 Дислокация флота" },
        { key: "voyage-available-space", label: "📏 Свободные места (TEU)" },
        { key: "low-speed-vessels", label: "🐢 Скорость < 15 узлов" },
        { key: "arrivals-next-24h", label: "⚓ Прибытие (24ч)" },
        { key: "crew-list-all", label: "👨‍✈️ Списки экипажей" },
      ]
    },
    {
      title: "💰 Финансовый контроль",
      buttons: [
        { key: "bookings-no-invoices", label: "❌ Заказы без инвойсов" },
        { key: "avg-client-invoice", label: "📊 Средний чек клиента" },
        { key: "revenue-by-month", label: "📅 Доход по месяцам" },
        { key: "vessel-ranking", label: "🏆 Рейтинг судов" },
      ]
    },
    {
        title: "🚢 Флот и Рейсы",
        buttons: [
          { key: "vessels-by-class", label: "Суда по классу" },
          { key: "vessel-load", label: "Загруженность (%)" },
          { key: "inactive-vessels", label: "Суда без рейсов" },
          { key: "heaviest-voyage", label: "Самый тяжелый рейс" },
          { key: "avg-orders-per-voyage", label: "Среднее заказов на рейс" },
          { key: "avg-revenue-per-voyage", label: "Средний доход на рейс" },
        ]
      },
      {
        title: "📦 Грузы",
        buttons: [
          { key: "containers-by-type", label: "Контейнеры по типу" },
          { key: "orders-by-cargo", label: "Заказы по типу груза" },
          { key: "avg-container-weight", label: "Средний вес ящика" },
          { key: "avg-bulk-weight", label: "Средний вес bulk" },
          { key: "top-container-type", label: "Популярный тип" },
          { key: "revenue-per-container", label: "Доход на контейнер" }
        ]
      },
      {
        title: "🌍 Локации и Порты",
        buttons: [
          { key: "top-terminal", label: "Топ терминал" },
          { key: "terminal-efficiency", label: "Выручка по терминалам" },
          { key: "profitable-directions", label: "Прибыльные направления" },
          { key: "revenue-by-vessel-class", label: "Доход по классам судов" }
        ]
      }
  ];

  return (
    <div className="table-container">
      <h2>📊 Операционно-аналитическая панель</h2>

      {sections.map(section => (
        <div key={section.title} className="analytics-section">
          <h3>{section.title}</h3>
          <div className="analytics-grid">
            {section.buttons.map(btn => (
              <button
                key={btn.key}
                className="analytics-btn"
                disabled={loading}
                onClick={() => load(btn.key, btn.label)}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div ref={resultsRef} style={{ marginTop: '30px' }}>
        {loading && <p>Загрузка данных...</p>}
        
        {data.length > 0 && (
          <div className="analytics-results-area">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ margin: 0 }}>{title}</h3>
                {/* ✅ Поле поиска */}
                <input 
                    className="search-input"
                    style={{ width: '300px' }}
                    placeholder="Быстрый фильтр по результатам..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                />
            </div>

            <div className="analytics-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    {Object.keys(data[0]).map(k => (
                      <th key={k} onClick={() => requestSort(k)} className="sortable-header">
                        {k.replace(/_/g, ' ').toUpperCase()}
                        <span className="sort-icon">
                          {sortConfig.key === k ? (sortConfig.direction === 'ASC' ? " ↑" : " ↓") : " ↕"}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {processedData.map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((v, j) => (
                        <td key={j}>{v === null ? '—' : v.toString()}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="total-count">Найдено строк: {processedData.length} (из {data.length})</p>
          </div>
        )}
      </div>
    </div>
  );
}