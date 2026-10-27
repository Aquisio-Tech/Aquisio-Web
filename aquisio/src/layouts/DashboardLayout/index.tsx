import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import TopHeader from '../../components/TopHeader'
import './style.css'

function DashboardLayout() {
  return (
    <div className="dashboard-layout">
      <TopHeader />
      <div className="dashboard-layout__body">
        <Sidebar />
        <main className="dashboard-layout__content">
          <Outlet context={{ inDashboard: true }} />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
