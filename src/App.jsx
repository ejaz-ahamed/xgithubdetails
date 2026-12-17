import { useRef, useState } from 'react';
import './App.css';

const GITHUB_USERS_API = 'https://api.github.com/users';
const EMPTY_MESSAGE = "No user yet. Try searching for 'octocat'.";
const VALIDATION_MESSAGE = 'Please enter a GitHub username.';
const NOT_FOUND_MESSAGE = 'User not found. Check the username and try again.';
const RATE_LIMIT_MESSAGE = 'GitHub API rate limit reached. Please try again later.';
const GENERIC_ERROR_MESSAGE = 'Something went wrong while fetching the user. Please try again.';

function toExternalUrl(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function UserCard({ user }) {
  const displayName = user.name || user.login;
  const blogUrl = toExternalUrl(user.blog);

  return (
    <article className="user-card">
      <img
        className="avatar"
        src={user.avatar_url}
        alt={`${user.login}'s avatar`}
        width="128"
        height="128"
      />

      <div className="user-info">
        <h2 className="user-name">
          {displayName} <span className="user-login">@{user.login}</span>
        </h2>
        {user.bio && <p className="user-bio">{user.bio}</p>}

        <ul className="stats">
          <li className="stat">
            <strong>{user.public_repos}</strong> <span>Repos</span>
          </li>
          <li className="stat">
            <strong>{user.followers}</strong> <span>Followers</span>
          </li>
          <li className="stat">
            <strong>{user.following}</strong> <span>Following</span>
          </li>
        </ul>

        <ul className="meta">
          {user.location && (
            <li>
              <span aria-hidden="true">📍</span> {user.location}
            </li>
          )}
          {user.company && (
            <li>
              <span aria-hidden="true">🏢</span> {user.company}
            </li>
          )}
          {blogUrl && (
            <li>
              <span aria-hidden="true">🔗</span>{' '}
              <a href={blogUrl} target="_blank" rel="noopener noreferrer">
                {user.blog}
              </a>
            </li>
          )}
          {user.html_url && (
            <li>
              <span aria-hidden="true">🐙</span>{' '}
              <a href={user.html_url} target="_blank" rel="noopener noreferrer">
                View on GitHub
              </a>
            </li>
          )}
        </ul>
      </div>
    </article>
  );
}

function App() {
  const [username, setUsername] = useState('');
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const latestRequest = useRef(0);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const query = username.trim();
    if (!query) {
      latestRequest.current += 1;
      setUser(null);
      setLoading(false);
      setError(VALIDATION_MESSAGE);
      return;
    }

    const requestId = latestRequest.current + 1;
    latestRequest.current = requestId;

    setUser(null);
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${GITHUB_USERS_API}/${encodeURIComponent(query)}`);

      if (!response.ok) {
        if (response.status === 404) throw new Error(NOT_FOUND_MESSAGE);
        if (response.status === 403 || response.status === 429) throw new Error(RATE_LIMIT_MESSAGE);
        throw new Error(GENERIC_ERROR_MESSAGE);
      }

      const data = await response.json();
      if (latestRequest.current === requestId) setUser(data);
    } catch (err) {
      if (latestRequest.current !== requestId) return;
      const known = [NOT_FOUND_MESSAGE, RATE_LIMIT_MESSAGE, GENERIC_ERROR_MESSAGE];
      setError(known.includes(err.message) ? err.message : GENERIC_ERROR_MESSAGE);
    } finally {
      if (latestRequest.current === requestId) setLoading(false);
    }
  };

  let result;
  if (loading) {
    result = (
      <p className="status" role="status">
        Loading...
      </p>
    );
  } else if (error) {
    result = (
      <p className="error" role="alert">
        {error}
      </p>
    );
  } else if (user) {
    result = <UserCard user={user} />;
  } else {
    result = <p className="status">{EMPTY_MESSAGE}</p>;
  }

  return (
    <main className="page">
      <section className="card">
        <header className="card-header">
          <h1>GitHub User Finder</h1>
          <p className="subtitle">Search a GitHub username to see profile details.</p>
        </header>

        <form className="search" onSubmit={handleSubmit} noValidate>
          <label htmlFor="username" className="visually-hidden">
            GitHub username
          </label>
          <input
            id="username"
            type="text"
            name="username"
            placeholder="e.g. torvalds, gaearon, octocat"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
          />
          <button type="submit" disabled={loading}>
            Search
          </button>
        </form>

        <div className="result" aria-live="polite">
          {result}
        </div>
      </section>
    </main>
  );
}

export default App;
