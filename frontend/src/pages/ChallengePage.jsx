import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchTodayChallenge } from '../lib/api'
import { pageImages, stickerAssetMap } from '../lib/assets'
import { HeartIcon, SparkIcon, SunIcon, WandIcon } from '../components/Icons'

const tipCards = [
  { title: '先画大形状', icon: SparkIcon },
  { title: '再贴可爱元素', icon: HeartIcon },
  { title: '最后讲讲故事', icon: WandIcon },
]

export function ChallengePage() {
  const [challenge, setChallenge] = useState(null)

  useEffect(() => {
    fetchTodayChallenge().then(setChallenge).catch(() => setChallenge(null))
  }, [])

  const materialIcons = useMemo(() => ['flower', 'star', 'corn', 'fish'], [])

  if (!challenge) {
    return <div className="rounded-[2rem] bg-white/90 p-8 shadow-[0_18px_40px_rgba(123,103,177,0.08)]">加载中…</div>
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2.3rem] bg-[linear-gradient(135deg,#fff1cc_0%,#ffdfea_42%,#e8f4ff_100%)] p-5 shadow-[0_22px_55px_rgba(123,103,177,0.1)] md:p-7 xl:p-9">
        <div className="absolute inset-y-0 right-0 hidden w-[48%] lg:block">
          <img src={pageImages.challengeGarden} alt={challenge.title} className="h-full w-full object-cover opacity-85" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,249,241,0.96)_0%,rgba(255,249,241,0.52)_55%,rgba(255,249,241,0.03)_100%)]" />
        </div>
        <div className="relative grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-xl">
            <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#8b73b6]">
              <SunIcon className="h-4 w-4" />
              <span>Daily Spark</span>
            </div>
            <h1 className="mt-5 text-[2.4rem] font-black tracking-[-0.04em] text-[#443b63] md:text-[4rem]">{challenge.title}</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#776f8f] md:text-base">{challenge.description}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/room/${challenge.roomId}?theme=${encodeURIComponent(challenge.title)}`} className="icon-pill hover-lift rounded-full bg-[#4e4783] px-6 py-3 text-sm font-black text-white">
                <SparkIcon className="h-4 w-4" />
                <span>开始挑战</span>
              </Link>
              <div className="icon-pill rounded-full bg-white/80 px-4 py-3 text-sm font-black text-[#6d5e92]">
                <HeartIcon className="h-4 w-4" />
                <span>{challenge.rewardPoints} 积分</span>
              </div>
            </div>
          </div>

          <div className="relative min-h-[260px]">
            {materialIcons.map((key, index) => (
              <div key={key} className={`${index % 2 === 0 ? 'float-soft' : 'float-soft-delay'} absolute rounded-[1.8rem] bg-white/74 p-3 shadow-[0_18px_38px_rgba(133,111,187,0.1)]`} style={{ left: `${10 + index * 17}%`, top: `${8 + (index % 2) * 24}%` }}>
                <img src={stickerAssetMap[key]} alt="" className="h-14 w-14 md:h-16 md:w-16" />
              </div>
            ))}
            <div className="absolute bottom-0 left-0 right-0 rounded-[2rem] bg-white/82 p-4 shadow-[0_18px_40px_rgba(123,103,177,0.12)] backdrop-blur md:left-auto md:w-[20rem]">
              <div className="text-xs font-black uppercase tracking-[0.18em] text-[#a48bbc]">推荐素材</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {challenge.materials.map((item) => (
                  <span key={item} className="rounded-full bg-[#f6f1ff] px-3 py-2 text-xs font-bold text-[#756a9e]">{item}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {tipCards.map((item, index) => {
          const Icon = item.icon
          return (
            <article key={item.title} className="hover-lift rounded-[1.9rem] bg-white/90 p-5 shadow-[0_18px_40px_rgba(123,103,177,0.08)]">
              <div className={`flex h-12 w-12 items-center justify-center rounded-[1.2rem] ${index === 0 ? 'bg-[#fff1cb] text-[#8a6e39]' : index === 1 ? 'bg-[#ffe7f0] text-[#ae5978]' : 'bg-[#eef7ff] text-[#5d7ea4]'}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="mt-4 text-lg font-black text-[#494168]">{item.title}</div>
            </article>
          )
        })}
      </section>
    </div>
  )
}
