
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const userName = sessionStorage.getItem('userName') || 'User'

  return (
    <div className="dashboard">
      <section className="dashboard-hero">
        <div className="dashboard-header">
          <span className="dashboard-label">
            YOUR DASHBOARD
          </span>

          <h1>Welcome to PulseVote</h1>

          <h2>Hello, {userName}!</h2>

          <p>
            Create polls, share them with others, and see votes
            update in real time.
          </p>
        </div>

        <div className="hero-decoration">
          <div className="hero-chart-icon">📊</div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Get Started</h2>
          <p>Choose what you would like to do today.</p>
        </div>

        <div className="dashboard-grid">
          <Link to="/create-poll" className="dashboard-card">
            <div className="dashboard-card-top">
              <div className="dashboard-icon create-icon">
                +
              </div>
              <span className="card-arrow">↗</span>
            </div>

            <h3>Create a Poll</h3>

            <p>
              Create a new poll, add multiple options, and share
              it with your audience.
            </p>

            <span className="dashboard-card-link">
              Create Poll →
            </span>
          </Link>

          <Link to="/polls" className="dashboard-card">
            <div className="dashboard-card-top">
              <div className="dashboard-icon polls-icon">
                📊
              </div>
              <span className="card-arrow">↗</span>
            </div>

            <h3>Available Polls</h3>

            <p>
              Explore polls, participate in voting, and view
              live voting results.
            </p>

            <span className="dashboard-card-link">
              View Polls →
            </span>
          </Link>
        </div>
      </section>

      <section className="dashboard-info">
        <div className="info-icon">⚡</div>

        <div>
          <h3>Live Voting Experience</h3>
          <p>
            Your votes and poll results update in real time
            without refreshing the page.
          </p>
        </div>
      </section>
    </div>
  )
}
