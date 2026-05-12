import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../api/api";

export default function TableView() {
  const { tableName } = useParams();

  const [data, setData] = useState([]);
  const [schema, setSchema] = useState([]);
  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState("");
  const [sortOrder, setSortOrder] = useState("ASC");

  // ✅ 1. Этот эффект срабатывает ТОЛЬКО при смене таблицы
  // Он очищает поиск и сортировку, чтобы параметры от старой таблицы не мешали новой
  useEffect(() => {
    setSearch("");
    setSortColumn("");
    setSortOrder("ASC");
    setEditingId(null);
    setForm({});
    setData([]); // Очищаем данные, чтобы пользователь видел загрузку
    setSchema([]); // Очищаем заголовки
  }, [tableName]);

  // ✅ 2. Этот эффект срабатывает, когда меняется таблица или параметры сортировки
  useEffect(() => {
    if (tableName) {
      loadTable();
    }
  }, [tableName, sortColumn, sortOrder]);

  const loadTable = async () => {
    try {
      const queryParams = new URLSearchParams({
        search: search,
        sort: sortColumn,
        order: sortOrder
      });

      const [dataRes, schemaRes] = await Promise.all([
        api.get(`/tables/${tableName}?${queryParams}`),
        api.get(`/tables/schema/${tableName}`)
      ]);

      setData(dataRes.data);
      setSchema(schemaRes.data);
    } catch (err) {
      console.error("Ошибка загрузки таблицы:", err);
      // Если случилась ошибка (например, из-за неверной колонки), 
      // лучше сбросить сортировку совсем
      setSortColumn("");
    }
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortOrder(sortOrder === "ASC" ? "DESC" : "ASC");
    } else {
      setSortColumn(column);
      setSortOrder("ASC");
    }
  };

  const handleSave = async () => {
    const idField = schema[0]?.column_name;
    if (editingId) {
      await api.put(`/tables/${tableName}/${idField}/${editingId}`, form);
    } else {
      await api.post(`/tables/${tableName}`, form);
    }
    setForm({});
    setEditingId(null);
    loadTable();
  };

  const handleDelete = async (id) => {
    const idField = schema[0]?.column_name;
    await api.delete(`/tables/${tableName}/${idField}/${id}`);
    loadTable();
  };

  return (
    <div className="table-container">
      <h2>{tableName?.replace(/_/g, ' ').toUpperCase()}</h2>

      <div className="table-controls">
        <input
          className="search-input"
          placeholder="Поиск по тексту..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadTable()}
        />
        <button className="btn-primary" onClick={() => loadTable()}>Найти</button>
      </div>

      <div className="form-container">
        {schema.map(col => (
          <input
            key={col.column_name}
            placeholder={col.column_name}
            value={form[col.column_name] || ""}
            onChange={(e) => setForm({ ...form, [col.column_name]: e.target.value })}
          />
        ))}
        <button className="btn-primary" onClick={handleSave}>
          {editingId ? "💾 Save" : "➕ Add"}
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            {schema.map(col => (
              <th 
                key={col.column_name} 
                onClick={() => handleSort(col.column_name)}
                className="sortable-header"
              >
                {col.column_name.toUpperCase()}
                <span className="sort-icon">
                  {sortColumn === col.column_name 
                    ? (sortOrder === "ASC" ? " ↑" : " ↓") 
                    : " ↕"}
                </span>
              </th>
            ))}
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {data.length > 0 ? (
            data.map((row, index) => (
              <tr key={index}>
                {schema.map(col => <td key={col.column_name}>{row[col.column_name]}</td>)}
                <td className="actions">
                  <button className="btn-edit" onClick={() => {
                    setEditingId(row[schema[0].column_name]);
                    setForm(row);
                  }}>✏ Edit</button>
                  <button className="btn-delete" onClick={() => handleDelete(row[schema[0].column_name])}>🗑 Delete</button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={schema.length + 1} style={{ textAlign: 'center', padding: '20px' }}>
                Загрузка данных или таблица пуста...
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}