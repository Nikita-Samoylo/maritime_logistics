import { useState } from "react";
import { api } from "../api";

export default function Analytics() {

  const [data, setData] = useState([]);
  const [title, setTitle] = useState("");

  const load = async (endpoint, titleText) => {
    const res = await api.get(`/analytics/${endpoint}`);
    setData(res.data);
    setTitle(titleText);
  };

  const sections = [
    {
      title: "🚢 Флот",
      buttons: [
        { key: "vessels-by-class", label: "Суда по классу" },
        { key: "vessel-load", label: "Загруженность судов" },
        { key: "inactive-vessels", label: "Суда без активных рейсов" },
        { key: "vessel-ranking", label: "Рейтинг судов" },
        { key: "revenue-by-vessel-class", label: "Доход по классам" }
      ]
    },
    {
      title: "📦 Грузы",
      buttons: [
        { key: "containers-by-type", label: "Контейнеры по типу" },
        { key: "orders-by-cargo", label: "Заказы по типу" },
        { key: "avg-container-weight", label: "Средний вес контейнера" },
        { key: "avg-bulk-weight", label: "Средний вес bulk" },
        { key: "top-container-type", label: "Популярный тип контейнера" },
        { key: "revenue-per-container", label: "Доход на контейнер" }
      ]
    },
    {
      title: "🚢 Рейсы",
      buttons: [
        { key: "avg-orders-per-voyage", label: "Среднее заказов на рейс" },
        { key: "avg-revenue-per-voyage", label: "Средний доход на рейс" },
        { key: "heaviest-voyage", label: "Самый тяжёлый рейс" }
      ]
    },
    {
      title: "🌍 Порты",
      buttons: [
        { key: "top-terminal", label: "Самый загруженный терминал" },
        { key: "terminal-efficiency", label: "Эффективность терминалов" },
        { key: "profitable-directions", label: "Прибыльные направления" }
      ]
    },
    {
      title: "💰 Финансы",
      buttons: [
        { key: "revenue-by-month", label: "Доход по месяцам" }
      ]
    }
  ];

  return (
    <div className="table-container">
      <h2>📊 Analytics Dashboard</h2>

      {sections.map(section => (
        <div key={section.title} className="analytics-section">
          <h3>{section.title}</h3>
          <div className="analytics-grid">
            {section.buttons.map(btn => (
              <button
                key={btn.key}
                className="analytics-btn"
                onClick={() => load(btn.key, btn.label)}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      ))}

      {data.length > 0 && (
        <>
          <h3 className="analytics-title">{title}</h3>
          <div className="analytics-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  {Object.keys(data[0]).map(k => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i}>
                    {Object.values(row).map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}