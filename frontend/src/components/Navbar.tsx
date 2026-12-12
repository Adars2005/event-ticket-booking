import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinkClass = 'rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-white' : navLinkClass
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-white">
          Evently<span className="text-indigo-400">.</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={navClass}>
            Events
          </NavLink>
          {user && (
            <NavLink to="/bookings" className={navClass}>
              My Bookings
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
          <span className="mx-2 hidden h-5 w-px bg-white/10 sm:block" />
          {user ? (
            <>
              <span className="hidden text-sm text-slate-400 sm:inline">{user.name}</span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={navLinkClass}>
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
