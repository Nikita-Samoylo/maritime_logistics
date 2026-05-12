import { useState, useRef } from "react";
import { api } from "../api";

export default function Analytics() {
  const [data, setData] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const resultsRef = useRef(null);

  const load = async (endpoint, titleText) => {
    setLoading(true);
    setData([]);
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
            <h3 className="analytics-title">{title}</h3>
            <div className="analytics-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    {Object.keys(data[0]).map(k => (
                      <th key={k}>{k.replace(/_/g, ' ').toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((v, j) => (
                        <td key={j}>{v === null ? '—' : v.toString()}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="total-count">Всего строк: {data.length}</p>
          </div>
        )}
      </div>
    </div>
  );
}