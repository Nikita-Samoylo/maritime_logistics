import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// ✅ Исправленный путь: заходим в папку styles
import './styles/styles.css'   

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)