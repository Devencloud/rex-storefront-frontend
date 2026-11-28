import { useEffect, useState } from 'react';
import { getAdminUsers } from '../api.js';
import '../admin-users.css';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getAdminUsers()
      .then(data => {
        if (active) {
          setUsers(data.users || data);
        }
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="admin-users-page">
      <div className="admin-users-heading">
        <div>
          <h1>Users</h1>
          <p>View registered accounts and their roles</p>
        </div>
        <span>{users.length} registered users</span>
      </div>

      {loading && <p className="admin-users-message">Loading users...</p>}

      {error && <p className="admin-users-error">{error}</p>}

      {!loading && !error && users.length === 0 && (
        <p className="admin-users-message">No registered users found.</p>
      )}

      {!loading && !error && users.length > 0 && (
        <div className="admin-users-table-wrapper">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Email Address</th>
                <th>Role</th>
              </tr>
            </thead>

            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>#{user.id}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`admin-user-role admin-user-role-${user.role.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}