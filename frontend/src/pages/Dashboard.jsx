
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const userName = sessionStorage.getItem('userName') || 'User'

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Welcome to PulseVote</h2>

        <h3>Hello, {userName}!</h3>

        <p>Create, share and participate in live polls.</p>
      </div>

      <div className="dashboard-grid">
        <Link to="/create-poll" className="dashboard-card">
          <div className="dashboard-icon">＋</div>
          <h3>Create Poll</h3>
          <p>Create a new poll with multiple options.</p>
          <span>Get Started →</span>
        </Link>

        <Link to="/polls" className="dashboard-card">
          <div className="dashboard-icon">📊</div>
          <h3>Available Polls</h3>
          <p>View available polls and submit your votes.</p>
          <span>View Polls →</span>
        </Link>
      </div>
    </div>
  )
}
