import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { createLobby, fetchLobbies } from '../lib/api'
import { lobbyImageMap, pageImages } from '../lib/assets'
import { CalendarIcon, HomeIcon, PlusIcon, SparkIcon, UsersIcon } from '../components/Icons'

const filterConfig = {
  date: ['今天', '明天', '近七天'],
  age_group: ['幼儿园', '小学低年级', '小学高年级'],
  category: ['课程合画', '自由创作', '节日活动'],
}

const initialLobbyForm = {
  title: '',
  description: '',
  schedule_label: '近七天 15:00-16:00',
  age_group: '小学低年级',
  category: '课程合画',
  region: '河北乡村 × 上海城市',
  keyword: '一起画出家乡的美景',
  capacity: 30,
  cover_key: 'mill-room',
}

export function LobbyPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [filters, setFilters] = useState({ date: '', age_group: '', category: '', keyword: '' })
  const [lobbies, setLobbies] = useState([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [createForm, setCreateForm] = useState(initialLobbyForm)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    fetchLobbies(filters)
      .then((result) => {
        if (active) setLobbies(result)
      })
      .catch(() => {
        if (active) setLobbies([])
      })
    return () => {
      active = false
    }
  }, [filters])

  const activeFilterCount = useMemo(() => Object.values(filters).filter(Boolean).length, [filters])

  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/lobbies' } } })
      return
    }
    setShowCreateForm((prev) => !prev)
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    try {
      const result = await createLobby(createForm)
      setShowCreateForm(false)
      setCreateForm(initialLobbyForm)
      navigate(`/room/${result.roomId}`)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2.2rem] bg-[linear-gradient(135deg,#fff4d2_0%,#ffe2ee_45%,#eef8ff_100%)] p-5 shadow-[0_22px_55px_rgba(124,104,179,0.1)] md:p-7">
        <div className="absolute inset-y-0 right-0 hidden w-[42%] lg:block">
          <img src={pageImages.lobbyMill} alt="预约大厅配图" className="h-full w-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,251,245,0.97)_0%,rgba(255,251,245,0.55)_55%,rgba(255,251,245,0.02)_100%)]" />
        </div>
        <div className="relative max-w-2xl space-y-4">
          <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#8b71b5]">
            <CalendarIcon className="h-4 w-4" />
            <span>Lobby</span>
          </div>
          <h1 className="text-3xl font-black tracking-[-0.04em] text-[#43395f] md:text-[3.3rem]">轻轻一点，就能找到一起画画的伙伴</h1>
          <p className="max-w-xl text-sm leading-7 text-[#766e8e] md:text-base">筛房间、看人数、点进房。教师还可以快速发起新活动，不用翻很长的页面。</p>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleOpenCreate} className="icon-pill hover-lift rounded-full bg-[#4e4783] px-5 py-3 text-sm font-black text-white">
              <PlusIcon className="h-4 w-4" />
              <span>发起画室</span>
            </button>
            <div className="icon-pill rounded-full bg-white/75 px-4 py-3 text-sm font-bold text-[#7a7193]">
              <SparkIcon className="h-4 w-4" />
              <span>{activeFilterCount} 个筛选</span>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] bg-white/90 p-4 shadow-[0_18px_40px_rgba(127,106,181,0.08)] backdrop-blur md:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-3">
            {Object.entries(filterConfig).map(([key, values]) => (
              <div key={key} className="flex flex-wrap gap-2">
                {values.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, [key]: prev[key] === value ? '' : value }))}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition ${filters[key] === value ? 'bg-[#fff0c8] text-[#73593b]' : 'bg-[#f7f2ff] text-[#847c9d]'}`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <input
            value={filters.keyword}
            onChange={(event) => setFilters((prev) => ({ ...prev, keyword: event.target.value }))}
            placeholder="搜主题或邀请语"
            className="min-w-[12rem] rounded-full border-none bg-[#faf6ff] px-4 py-3 text-sm outline-none"
          />
        </div>

        {showCreateForm ? (
          <form className="fade-up mt-4 grid gap-4 rounded-[1.8rem] bg-[#fffaf4] p-4 ring-1 ring-[#f7ecd8] md:grid-cols-2" onSubmit={handleCreate}>
            <input value={createForm.title} onChange={(event) => setCreateForm((prev) => ({ ...prev, title: event.target.value }))} placeholder="房间名字" className="rounded-[1.2rem] bg-white px-4 py-3 outline-none" />
            <input value={createForm.schedule_label} onChange={(event) => setCreateForm((prev) => ({ ...prev, schedule_label: event.target.value }))} placeholder="活动时间" className="rounded-[1.2rem] bg-white px-4 py-3 outline-none" />
            <input value={createForm.region} onChange={(event) => setCreateForm((prev) => ({ ...prev, region: event.target.value }))} placeholder="地区搭配" className="rounded-[1.2rem] bg-white px-4 py-3 outline-none" />
            <input value={createForm.keyword} onChange={(event) => setCreateForm((prev) => ({ ...prev, keyword: event.target.value }))} placeholder="邀请语" className="rounded-[1.2rem] bg-white px-4 py-3 outline-none" />
            <select value={createForm.age_group} onChange={(event) => setCreateForm((prev) => ({ ...prev, age_group: event.target.value }))} className="rounded-[1.2rem] bg-white px-4 py-3 outline-none">
              {filterConfig.age_group.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={createForm.category} onChange={(event) => setCreateForm((prev) => ({ ...prev, category: event.target.value }))} className="rounded-[1.2rem] bg-white px-4 py-3 outline-none">
              {filterConfig.category.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <textarea value={createForm.description} onChange={(event) => setCreateForm((prev) => ({ ...prev, description: event.target.value }))} rows={3} placeholder="一句话说明" className="md:col-span-2 rounded-[1.2rem] bg-white px-4 py-3 outline-none" />
            {message ? <div className="md:col-span-2 rounded-[1rem] bg-[#ffe8f0] px-4 py-3 text-sm text-[#b35977]">{message}</div> : null}
            <div className="md:col-span-2 flex flex-wrap gap-3">
              <button disabled={submitting} className="icon-pill rounded-full bg-[#ffd36d] px-5 py-3 text-sm font-black text-[#624d7d] disabled:opacity-60">
                <SparkIcon className="h-4 w-4" />
                <span>{submitting ? '创建中…' : '创建并进入'}</span>
              </button>
              <button type="button" onClick={() => setShowCreateForm(false)} className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#7d7497]">
                收起
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {lobbies.map((item, index) => (
          <article key={item.id} className={`hover-lift overflow-hidden rounded-[1.9rem] border bg-white/92 shadow-[0_18px_40px_rgba(127,106,181,0.08)] ${index % 3 === 0 ? 'border-[#91e2d8]' : index % 3 === 1 ? 'border-[#ffc3da]' : 'border-[#d7ccff]'}`}>
            <div className="relative">
              <img src={lobbyImageMap[item.id] || pageImages.homeHero} alt={item.title} className="h-52 w-full object-cover" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2 text-xs font-black text-[#5a5176]">
                <span className="rounded-full bg-white/88 px-3 py-1">{item.category}</span>
                <span className="rounded-full bg-white/88 px-3 py-1">{item.ageGroup}</span>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <h2 className="text-xl font-black text-[#473e67]">{item.title}</h2>
              <p className="line-clamp-2 text-sm leading-6 text-[#7b7395]">{item.description}</p>
              <div className="grid gap-2 text-xs font-bold text-[#9189aa] md:grid-cols-2">
                <div className="icon-pill w-fit rounded-full bg-[#eefbf4] px-3 py-2 text-[#4a9a7f]">
                  <CalendarIcon className="h-4 w-4" />
                  <span>{item.schedule}</span>
                </div>
                <div className="icon-pill w-fit rounded-full bg-[#f7f2ff] px-3 py-2 text-[#786ea2]">
                  <HomeIcon className="h-4 w-4" />
                  <span>{item.region}</span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-[#f0ebfb]">
                <div className="h-2 rounded-full bg-[linear-gradient(90deg,#7fe0d0,#ff97b8)]" style={{ width: `${item.progress}%` }} />
              </div>
              <div className="flex items-center justify-between text-sm text-[#8c84a5]">
                <span className="inline-flex items-center gap-2"><UsersIcon className="h-4 w-4" /> {item.joined}/{item.capacity}</span>
                <Link to={`/room/${item.id}`} className="icon-pill rounded-full bg-[#fff2ce] px-4 py-2 text-sm font-black text-[#6a5485]">
                  <SparkIcon className="h-4 w-4" />
                  <span>进入</span>
                </Link>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
