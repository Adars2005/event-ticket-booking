import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2.5 text-white outline-none focus:border-indigo-400';

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to book your next event."
      footer={<>New here? <Link to="/register" className="font-semibold text-indigo-300 hover:text-indigo-200">Create an account</Link></>}
    >
      <Alert message={error} onClose={() => setError(null)} />
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Email</span><input required type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Password</span><input required type="password" className={field} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-indigo-500 py-2.5 font-semibold text-white hover:bg-indigo-400 disabled:opacity-50">
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
