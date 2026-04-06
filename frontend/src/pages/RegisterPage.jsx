import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { HeartIcon, SparkIcon } from '../components/Icons'
import { stickerAssetMap } from '../lib/assets'

const ageGroups = ['幼儿园', '小学低年级', '小学高年级']
const regions = ['河北乡村', '河南乡村', '四川乡村', '上海城市', '北京城市']

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [form, setForm] = useState({
    username: '',
    display_name: '',
    password: '',
    region: regions[0],
    age_group: ageGroups[1],
    role: 'student',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await register(form)
      navigate('/')
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] items-center justify-center py-4">
      <div className="grid w-full max-w-5xl gap-5 lg:grid-cols-[420px_1fr]">
        <form onSubmit={handleSubmit} className="glass-panel order-2 rounded-[2.2rem] border border-white/70 p-6 shadow-[0_22px_55px_rgba(126,106,183,0.12)] md:p-7 lg:order-1">
          <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-[#fff2ce] text-[#8a6d39] shadow-sm">
            <HeartIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-2xl font-black text-[#473e67]">加入画室</h2>
          <p className="mt-2 text-sm text-[#847c9f]">建一个小账户，开始你的第一幅合作画。</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <input value={form.username} onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))} placeholder="用户名" className="rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none" />
            <input value={form.display_name} onChange={(event) => setForm((prev) => ({ ...prev, display_name: event.target.value }))} placeholder="昵称" className="rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none" />
            <input type="password" value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} placeholder="至少 6 位密码" className="rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none md:col-span-2" />
            <select value={form.region} onChange={(event) => setForm((prev) => ({ ...prev, region: event.target.value }))} className="rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none">
              {regions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={form.age_group} onChange={(event) => setForm((prev) => ({ ...prev, age_group: event.target.value }))} className="rounded-[1.2rem] border-none bg-[#faf7ff] px-4 py-3 outline-none">
              {ageGroups.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <div className="md:col-span-2 flex gap-3 rounded-[1.2rem] bg-[#faf7ff] p-2">
              {['student', 'teacher'].map((item) => (
                <button key={item} type="button" onClick={() => setForm((prev) => ({ ...prev, role: item }))} className={`flex-1 rounded-full px-4 py-3 text-sm font-black ${form.role === item ? 'bg-white text-[#5a4f8f] shadow-sm' : 'text-[#8a82a6]'}`}>
                  {item === 'student' ? '学生' : '教师'}
                </button>
              ))}
            </div>
          </div>
          {error ? <div className="mt-4 rounded-[1rem] bg-[#ffe8ef] px-4 py-3 text-sm text-[#b45a78]">{error}</div> : null}
          <button disabled={submitting} className="icon-pill mt-6 w-full justify-center rounded-full bg-[#4f4783] px-5 py-3 text-sm font-black text-white disabled:opacity-60">
            <SparkIcon className="h-4 w-4" />
            <span>{submitting ? '创建中…' : '创建账号'}</span>
          </button>
          <div className="mt-4 flex items-center justify-between text-sm text-[#8f87aa]">
            <span>已经有账号？</span>
            <Link to="/login" className="font-black text-[#6f60cb]">去登录</Link>
          </div>
        </form>

        <section className="order-1 relative overflow-hidden rounded-[2.4rem] bg-[linear-gradient(135deg,#fff0cf_0%,#e8f4ff_48%,#f2e6ff_100%)] p-6 shadow-[0_24px_60px_rgba(126,106,183,0.1)] md:p-8 lg:order-2">
          <div className="absolute right-8 top-8 float-soft rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.moon} alt="" className="h-14 w-14" />
          </div>
          <div className="absolute left-8 top-24 float-soft-delay rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.flower} alt="" className="h-14 w-14" />
          </div>
          <div className="absolute bottom-8 right-14 bob-soft rounded-[2rem] bg-white/72 p-4 shadow-[0_18px_40px_rgba(126,106,183,0.12)]">
            <img src={stickerAssetMap.chick} alt="" className="h-16 w-16" />
          </div>
          <div className="relative max-w-lg pt-10 md:pt-16">
            <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#876eb2]">
              <SparkIcon className="h-4 w-4" />
              <span>New Studio Friend</span>
            </div>
            <h1 className="mt-6 text-[2.4rem] font-black tracking-[-0.04em] text-[#443b63] md:text-[4rem]">把你的名字贴在这张大画布上</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#796f92] md:text-base">注册之后，就可以进入共享画布、参加挑战、收集贴纸和兑换小礼物。</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {['轻量登录', '自动同步', '手机可用'].map((item) => (
                <div key={item} className="rounded-[1.5rem] bg-white/76 p-4 text-center text-sm font-black text-[#5a5178] shadow-sm">{item}</div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
