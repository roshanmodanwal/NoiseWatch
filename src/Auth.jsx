import { useState } from 'react';
import { apiRequest } from './api';

export default function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';

      const result = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          ...(isLogin ? {} : { name }),
          email,
          password,
        }),
      });

      onLogin(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: '#101827',
      color: 'white',
      fontFamily: 'Arial'
    }}>
      <form onSubmit={handleSubmit} style={{
        width: 'min(360px, 85%)',
        padding: '30px',
        borderRadius: '14px',
        background: '#1e293b'
      }}>
        <h1>NoiseWatch</h1>
        <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>

        {!isLogin && (
          <input
            placeholder="Full Name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
            style={fieldStyle}
          />
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          style={fieldStyle}
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={8}
          required
          style={fieldStyle}
        />

        {error && <p style={{ color: '#f87171' }}>{error}</p>}

        <button disabled={loading} style={buttonStyle}>
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Register'}
        </button>

        <p>
          {isLogin ? "Don't have an account?" : 'Already registered?'}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            style={{
              background: 'none',
              color: '#60a5fa',
              border: 'none',
              cursor: 'pointer',
              marginLeft: '6px'
            }}
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </form>
    </div>
  );
}

const fieldStyle = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px',
  margin: '12px 0',
  borderRadius: '6px',
  border: '1px solid #475569'
};

const buttonStyle = {
  width: '100%',
  padding: '12px',
  marginTop: '12px',
  background: '#2563eb',
  color: 'white',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer'
};
