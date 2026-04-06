import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { CalendarIcon, ChatIcon, ChevronIcon, GiftIcon, HeartIcon, HomeIcon, LoginIcon, SparkIcon, SunIcon } from './Icons'

const navItems = [
  { to: '/', label: '首页', icon: HomeIcon },
  { to: '/lobbies', label: '画室', icon: CalendarIcon },
  { to: '/challenge', label: '挑战', icon: SunIcon },
  { to: '/shop', label: '商城', icon: GiftIcon },
]

function NavItem({ to, label, icon, mobile = false, onClick }) {
  const Icon = icon
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `group inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
          isActive
            ? 'bg-white text-[#564a8f] shadow-[0_10px_24px_rgba(141,125,255,0.12)]'
            : mobile
              ? 'bg-[#f8f3ff] text-[#7d7398]'
              : 'text-[#756d8f] hover:bg-white/80'
        }`
      }
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-[#7f74b4] shadow-sm">
        <Icon className="h-4 w-4" />
      </span>
      <span>{label}</span>
    </NavLink>
  )
}

export function AppShell() {
  const { user, isAuthenticated, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-dvh overflow-x-hidden text-[#4b4468]">
      <header className="sticky top-0 z-40 px-3 pt-3 md:px-5 md:pt-5">
        <div className="glass-panel mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-[2rem] border border-white/70 px-4 py-3 md:px-6 md:py-4">
          <Link to="/" className="group flex items-center gap-3">
            <div className="pulse-glow relative flex h-12 w-12 items-center justify-center rounded-[1.35rem] bg-[linear-gradient(135deg,#64dbf6,#8e7dff)] text-white shadow-[0_14px_30px_rgba(102,146,255,0.2)]">
              <SparkIcon className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 flex h-4 w-4 rounded-full bg-[#ffd76c]" />
            </div>
            <div>
              <div className="text-lg font-black tracking-[0.02em] text-[#3f3766] md:text-xl">艺想天开</div>
              <div className="text-xs text-[#8c83a9]">儿童共创画室</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 rounded-full bg-[#fff7ef] p-2 lg:flex">
            {navItems.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link to="/challenge" className="icon-pill hover-lift rounded-full bg-[#f6f1ff] px-4 py-2.5 text-sm font-bold text-[#6c5ed1]">
              <HeartIcon className="h-4 w-4" />
              <span>今日灵感</span>
            </Link>
            {isAuthenticated ? (
              <div className="flex items-center gap-2 rounded-full bg-white px-2 py-1.5 shadow-[0_12px_24px_rgba(119,99,174,0.08)] ring-1 ring-[#f0e8fb]">
                <div className="float-soft flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ffd86a,#ffb868)] text-sm font-black text-white">
                  {user.display_name?.slice(0, 1) || '画'}
                </div>
                <div className="pr-1">
                  <div className="text-sm font-black text-[#564d74]">{user.display_name}</div>
                  <div className="text-xs text-[#9087ab]">{user.points} 积分</div>
                </div>
                <button onClick={logout} className="rounded-full bg-[#fff0ca] px-3 py-2 text-xs font-black text-[#7d6540]">
                  退出
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="icon-pill rounded-full bg-[#f6f1ff] px-4 py-2.5 text-sm font-bold text-[#6f60cb]">
                  <LoginIcon className="h-4 w-4" />
                  <span>登录</span>
                </Link>
                <Link to="/register" className="icon-pill rounded-full bg-[#ffd76c] px-4 py-2.5 text-sm font-black text-[#624e7d] shadow-[0_12px_24px_rgba(255,215,108,0.26)]">
                  <SparkIcon className="h-4 w-4" />
                  <span>加入</span>
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#f8f3ff] text-[#675f83] lg:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="切换菜单"
          >
            <ChevronIcon open={mobileOpen} className="h-5 w-5 -rotate-90" />
          </button>
        </div>

        {mobileOpen ? (
          <div className="fade-up mx-auto mt-3 max-w-7xl rounded-[2rem] border border-white/70 bg-white/92 p-4 shadow-[0_20px_40px_rgba(129,108,188,0.12)] backdrop-blur lg:hidden">
            <div className="grid grid-cols-2 gap-3">
              {navItems.map((item) => (
                <NavItem key={item.to} {...item} mobile onClick={() => setMobileOpen(false)} />
              ))}
            </div>
            <div className="mt-4 rounded-[1.6rem] bg-[#fffaf4] p-4">
              {isAuthenticated ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ffd86a,#ffb868)] text-sm font-black text-white">
                      {user.display_name?.slice(0, 1) || '画'}
                    </div>
                    <div>
                      <div className="text-base font-black text-[#564d74]">{user.display_name}</div>
                      <div className="text-xs text-[#9087ab]">{user.region} · {user.points} 积分</div>
                    </div>
                  </div>
                  <button onClick={logout} className="w-full rounded-full bg-[#fff0ca] px-4 py-3 text-sm font-black text-[#7b623d]">
                    退出登录
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link onClick={() => setMobileOpen(false)} to="/login" className="icon-pill justify-center rounded-full bg-[#f6f1ff] px-4 py-3 text-sm font-bold text-[#6f60cb]">
                    <LoginIcon className="h-4 w-4" />
                    <span>登录</span>
                  </Link>
                  <Link onClick={() => setMobileOpen(false)} to="/register" className="icon-pill justify-center rounded-full bg-[#ffd76c] px-4 py-3 text-sm font-black text-[#624e7d]">
                    <SparkIcon className="h-4 w-4" />
                    <span>加入</span>
                  </Link>
                </div>
              )}
              <div className="mt-3 flex items-center gap-2 rounded-full bg-[#f6faff] px-4 py-3 text-sm font-semibold text-[#6880a5]">
                <ChatIcon className="h-4 w-4" />
                <span>更少文字，更多图标和画面。</span>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-7xl px-3 pb-8 pt-5 md:px-5 md:pb-12 md:pt-6 xl:px-6">
        <Outlet />
      </main>
    </div>
  )
}
