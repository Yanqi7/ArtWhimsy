import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { fetchHomeSummary } from '../lib/api'
import { lobbyImageMap, pageImages, stickerAssetMap } from '../lib/assets'
import { CalendarIcon, GiftIcon, HeartIcon, HomeIcon, SparkIcon, SunIcon, UsersIcon } from '../components/Icons'

const quickLinks = [
  { title: '马上合画', to: '/room/free-room', icon: SparkIcon, tone: 'from-[#ffd872] to-[#fff0c7]' },
  { title: '预约房间', to: '/lobbies', icon: CalendarIcon, tone: 'from-[#bdf4e7] to-[#effdf7]' },
  { title: '今日挑战', to: '/challenge', icon: SunIcon, tone: 'from-[#ffd9e7] to-[#fff5fa]' },
  { title: '礼物柜', to: '/shop', icon: GiftIcon, tone: 'from-[#e8dcff] to-[#fbf7ff]' },
]

const floatingStickerKeys = ['flower', 'star', 'moon', 'rabbit']

export function HomePage() {
  const { isAuthenticated, user } = useAuth()
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    fetchHomeSummary().then(setSummary).catch(() => setSummary(null))
  }, [])

  const stats = useMemo(() => {
    if (!summary?.stats) return []
    return [
      { label: '小画家', value: summary.stats.totalUsers, icon: UsersIcon },
      { label: '共享房间', value: summary.stats.totalLobbies, icon: CalendarIcon },
      { label: '支持地区', value: summary.stats.supportRegions, icon: HomeIcon },
      { label: '课程模板', value: summary.stats.teacherCourses, icon: HeartIcon },
    ]
  }, [summary])

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="relative overflow-hidden rounded-[2.4rem] bg-[linear-gradient(135deg,#fff3d4_0%,#ffe1ef_42%,#e7f3ff_100%)] p-5 shadow-[0_24px_60px_rgba(139,120,187,0.12)] md:p-8 xl:p-10">
        <div className="absolute inset-y-0 right-0 w-full xl:w-[48%]">
          <img src={pageImages.homeHero} alt="乡村绘画场景" className="h-full w-full object-cover opacity-85 mix-blend-multiply xl:rounded-l-[2rem]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,250,245,0.98)_0%,rgba(255,250,245,0.85)_42%,rgba(255,250,245,0.05)_100%)]" />
        </div>

        <div className="relative grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-2xl">
            <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#8265b0] shadow-sm">
              <SparkIcon className="h-4 w-4" />
              <span>ArtWhimsy</span>
            </div>
            <h1 className="mt-5 max-w-xl text-[2.6rem] font-black leading-[1.04] tracking-[-0.04em] text-[#40365f] md:text-[4.5rem]">
              把乡村故事
              <br />
              画成会发光的合作画布
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#756d8e] md:text-base">
              给孩子和老师一个像绘本一样轻盈的共创空间。进房间、贴贴纸、讲故事，就这么简单。
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={isAuthenticated ? '/room/free-room' : '/login'} className="icon-pill hover-lift rounded-full bg-[#4f4783] px-5 py-3 text-sm font-black text-white">
                <SparkIcon className="h-4 w-4" />
                <span>{isAuthenticated ? '进入自由画室' : '登录后开始'}</span>
              </Link>
              <Link to="/lobbies" className="icon-pill hover-lift rounded-full bg-white/80 px-5 py-3 text-sm font-bold text-[#655a86]">
                <CalendarIcon className="h-4 w-4" />
                <span>浏��画室</span>
              </Link>
            </div>
            {isAuthenticated ? (
              <div className="mt-6 inline-flex items-center gap-3 rounded-full bg-white/75 px-4 py-3 text-sm text-[#6d6489] shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ffd874,#ffbf82)] text-sm font-black text-white">{user.display_name?.slice(0, 1) || '画'}</span>
                <span className="font-bold">{user.display_name}</span>
                <span className="text-[#978eaf]">{user.points} 积分</span>
              </div>
            ) : null}
          </div>

          <div className="relative min-h-[240px] xl:min-h-[520px]">
            {floatingStickerKeys.map((key, index) => (
              <div
                key={key}
                className={`${index % 2 === 0 ? 'float-soft' : 'float-soft-delay'} absolute rounded-[2rem] bg-white/70 p-3 shadow-[0_20px_45px_rgba(131,112,186,0.1)] backdrop-blur`}
                style={{
                  left: `${12 + index * 18}%`,
                  top: `${10 + (index % 3) * 22}%`,
                }}
              >
                <img src={stickerAssetMap[key]} alt="" className="h-14 w-14 md:h-20 md:w-20" />
              </div>
            ))}
            <div className="absolute bottom-0 right-0 left-4 rounded-[2rem] bg-white/82 p-4 shadow-[0_20px_50px_rgba(127,108,181,0.14)] backdrop-blur md:left-auto md:w-[20rem]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#a48abd]">今日画室</div>
                  <div className="mt-1 text-lg font-black text-[#4b426b]">{summary?.featuredLobbies?.[0]?.title || '共画家乡的老磨坊'}</div>
                </div>
                <div className="rounded-full bg-[#eefbf5] px-3 py-2 text-xs font-black text-[#4a9a80]">在线中</div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {stats.slice(0, 2).map((item) => {
                  const Icon = item.icon
                  return (
                    <div key={item.label} className="rounded-[1.35rem] bg-[#fffaf4] p-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#7c72ae] shadow-sm">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="mt-3 text-xl font-black text-[#4f456c]">{item.value}</div>
                      <div className="text-xs text-[#9188ad]">{item.label}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {quickLinks.map((item, index) => {
          const Icon = item.icon
          return (
            <Link
              key={item.title}
              to={item.to}
              className={`hover-lift fade-up relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${item.tone} p-5 shadow-[0_18px_40px_rgba(132,111,189,0.08)]`}
              style={{ animationDelay: `${index * 0.06}s` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-[1.2rem] bg-white/80 text-[#6c5fc5] shadow-sm">
                <Icon className="h-5 w-5" />
              </div>
              <div className="mt-6 text-xl font-black text-[#453d65]">{item.title}</div>
              <div className="mt-1 text-sm text-[#7a7294]">轻点就出发</div>
            </Link>
          )
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2.2rem] bg-white/88 p-5 shadow-[0_20px_50px_rgba(123,103,177,0.08)] backdrop-blur md:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black uppercase tracking-[0.2em] text-[#a78dbd]">Featured Rooms</div>
              <div className="mt-2 text-2xl font-black text-[#433a62]">今天一起画什么？</div>
            </div>
            <Link to="/lobbies" className="icon-pill rounded-full bg-[#fff2cf] px-4 py-2 text-sm font-black text-[#775f3f]">
              <CalendarIcon className="h-4 w-4" />
              <span>全部</span>
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {(summary?.featuredLobbies || []).map((item, index) => (
              <article key={item.id} className={`hover-lift overflow-hidden rounded-[1.8rem] border ${index === 0 ? 'border-[#8fe0d4]' : index === 1 ? 'border-[#ffc3d8]' : 'border-[#cfc4ff]'} bg-[#fffdfb]`}>
                <img src={lobbyImageMap[item.id] || pageImages.homeHero} alt={item.title} className="h-44 w-full object-cover" />
                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-black text-[#938bad]">
                    <span className="rounded-full bg-[#f6f1ff] px-3 py-1">{item.ageGroup}</span>
                    <span>{item.schedule}</span>
                  </div>
                  <h2 className="text-lg font-black text-[#4b416b]">{item.title}</h2>
                  <div className="h-2 rounded-full bg-[#f0ebfb]">
                    <div className="h-2 rounded-full bg-[linear-gradient(90deg,#7fe0d0,#8b7eff)]" style={{ width: `${item.progress}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#9a91b0]">
                    <span>{item.joined}/{item.capacity} 人</span>
                    <Link to={`/room/${item.id}`} className="font-black text-[#6b5ecd]">进入</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
          {stats.map((item, index) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="hover-lift rounded-[2rem] bg-white/88 p-5 shadow-[0_18px_40px_rgba(125,105,179,0.08)] backdrop-blur">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black uppercase tracking-[0.18em] text-[#aa92c0]">{item.label}</div>
                    <div className="mt-2 text-3xl font-black text-[#443b63]">{item.value}</div>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-[1.2rem] ${index % 2 === 0 ? 'bg-[#eff8ff] text-[#5d7fa5]' : 'bg-[#fff3d5] text-[#8a6b38]'}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
