import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { GiftIcon, LoginIcon, SparkIcon } from '../components/Icons'
import { stickerAssetMap } from '../lib/assets'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await login(form)
      navigate(from, { replace: true })
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] items-center justify-center py-4">
      <div className="grid w-full max-w-5xl gap-5 lg:grid-cols-[1fr_420px]">
        <section className="relative overflow-hidden rounded-[2.4rem] bg-[linear-gradient(135deg,#fff0cf_0%,#ffdfea_44%,#e7f3ff_100%)] p-6 shadow-[0_24px_60px_rgba(126,106,183,0.1)] md:p-8">
          <div className="absolute -left-4 top-8 float-soft rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.flower} alt="" className="h-14 w-14" />
          </div>
          <div className="absolute right-6 top-10 float-soft-delay rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.star} alt="" className="h-14 w-14" />
          </div>
          <div className="absolute bottom-6 left-10 bob-soft rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.rabbit} alt="" className="h-16 w-16" />
          </div>
          <div className="relative max-w-lg pt-10 md:pt-16">
            <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#876eb2]">
              <SparkIcon className="h-4 w-4" />
              <span>Welcome Back</span>
            </div>
            <h1 className="mt-6 text-[2.4rem] font-black tracking-[-0.04em] text-[#443b63] md:text-[4rem]">回到你的马卡龙画室</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#796f92] md:text-base">登录后继续合画、贴贴纸、保存灵感。电脑和手机共用同一个账号。</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.6rem] bg-white/76 p-4 shadow-sm">
                <div className="text-sm font-black text-[#4f466f]">学生演示</div>
                <div className="mt-2 text-xs leading-6 text-[#887fa4]">student_demo / demo123456</div>
              </div>
              <div className="rounded-[1.6rem] bg-white/76 p-4 shadow-sm">
                <div className="text-sm font-black text-[#4f466f]">教师演示</div>
                <div className="mt-2 text-xs leading-6 text-[#887fa4]">teacher_demo / demo123456</div>
              </div>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="glass-panel rounded-[2.2rem] border border-white/70 p-6 shadow-[0_22px_55px_rgba(126,106,183,0.12)] md:p-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-[#f6f1ff] text-[#6c5fd0] shadow-sm">
            <LoginIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-2xl font-black text-[#473e67]">登录</h2>
          <p className="mt-2 text-sm text-[#847c9f]">只填两个框，马上开始。</p>
          <div className="mt-6 space-y-4">
            <input value={form.username} onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))} placeholder="用户名" className="w-full rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none" />
            <input type="password" value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} placeholder="密码" className="w-full rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none" />
          </div>
          {error ? <div className="mt-4 rounded-[1rem] bg-[#ffe8ef] px-4 py-3 text-sm text-[#b45a78]">{error}</div> : null}
          <button disabled={submitting} className="icon-pill mt-6 w-full justify-center rounded-full bg-[#4f4783] px-5 py-3 text-sm font-black text-white disabled:opacity-60">
            <LoginIcon className="h-4 w-4" />
            <span>{submitting ? '登录中…' : '进入画室'}</span>
          </button>
          <div className="mt-4 flex items-center justify-between text-sm text-[#8f87aa]">
            <span>还没有账号？</span>
            <Link to="/register" className="font-black text-[#6f60cb]">去注册</Link>
          </div>
          <div className="mt-5 rounded-[1.4rem] bg-[#fff7e8] p-4 text-xs leading-6 text-[#846f43]">
            <div className="font-black">小提醒</div>
            <div className="mt-1">手机登录前，先确认使用的是电脑局域网地址，不要用 127.0.0.1。</div>
          </div>
        </form>
      </div>
    </div>
  )
}
