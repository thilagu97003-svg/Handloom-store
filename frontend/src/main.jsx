import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './index.css'
import App from './App.jsx'
import { AppProviders } from './context.jsx'
import { WishlistProvider } from './wishlist.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProviders>
        <WishlistProvider>
          <App />
        </WishlistProvider>
      </AppProviders>
    </BrowserRouter>
  </React.StrictMode>,
)