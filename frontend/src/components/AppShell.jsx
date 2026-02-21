import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        <div className="page-scroll">
          <div className="page">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
