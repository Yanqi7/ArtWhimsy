import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { fetchShopItems, redeemShopItem } from '../lib/api'
import { shopImageMap } from '../lib/assets'
import { GiftIcon, HeartIcon, SparkIcon } from '../components/Icons'

const categories = ['文具类', 'AI装扮', '游戏道具']

export function ShopPage() {
  const { isAuthenticated, user, refreshProfile } = useAuth()
  const [category, setCategory] = useState(categories[0])
  const [items, setItems] = useState([])
  const [message, setMessage] = useState('')
  const [loadingItemId, setLoadingItemId] = useState('')

  useEffect(() => {
    fetchShopItems(category).then(setItems).catch(() => setItems([]))
  }, [category])

  const handleRedeem = async (itemId) => {
    if (!isAuthenticated) {
      setMessage('请先登录后再兑换。')
      return
    }
    setLoadingItemId(itemId)
    setMessage('')
    try {
      const result = await redeemShopItem(itemId)
      await refreshProfile()
      setMessage(`兑换成功，剩余积分 ${result.points}`)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoadingItemId('')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2.2rem] bg-[linear-gradient(135deg,#fff2cd_0%,#f1e8ff_52%,#ebf8ff_100%)] p-5 shadow-[0_22px_55px_rgba(123,103,177,0.1)] md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="icon-pill w-fit rounded-full bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#8b73b6]">
              <GiftIcon className="h-4 w-4" />
              <span>Gift Shelf</span>
            </div>
            <h1 className="mt-4 text-3xl font-black tracking-[-0.04em] text-[#443b63] md:text-[3.2rem]">画一画，换一点小惊喜</h1>
          </div>
          {isAuthenticated ? (
            <div className="icon-pill rounded-full bg-white/80 px-5 py-3 text-sm font-black text-[#675a8d] shadow-sm">
              <HeartIcon className="h-4 w-4" />
              <span>{user.points} 积分</span>
            </div>
          ) : (
            <Link to="/login" className="icon-pill rounded-full bg-white/80 px-5 py-3 text-sm font-black text-[#675a8d] shadow-sm">
              <SparkIcon className="h-4 w-4" />
              <span>登录后兑换</span>
            </Link>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`rounded-full px-5 py-2.5 text-sm font-black transition ${item === category ? 'bg-[#4f4783] text-white shadow-[0_14px_30px_rgba(94,84,153,0.22)]' : 'bg-white/75 text-[#7f7699]'}`}
            >
              {item}
            </button>
          ))}
        </div>
        {message ? <div className="mt-4 rounded-[1.1rem] bg-white/80 px-4 py-3 text-sm text-[#6e6587]">{message}</div> : null}
      </section>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <article key={item.id} className="hover-lift overflow-hidden rounded-[1.9rem] bg-white/92 shadow-[0_18px_40px_rgba(123,103,177,0.08)]">
            <img src={shopImageMap[item.id]} alt={item.name} className="h-52 w-full object-cover" />
            <div className="space-y-3 p-4">
              <div className="icon-pill w-fit rounded-full bg-[#f6f1ff] px-3 py-2 text-xs font-black text-[#766c9d]">{item.category}</div>
              <h2 className="text-lg font-black text-[#4a416b]">{item.name}</h2>
              <p className="text-sm leading-6 text-[#7d7596]">{item.description}</p>
              <div className="text-xl font-black text-[#f09a16]">{item.points} 积分</div>
              <button onClick={() => handleRedeem(item.id)} disabled={loadingItemId === item.id} className="icon-pill w-full justify-center rounded-full bg-[#4f4783] px-4 py-3 text-sm font-black text-white disabled:opacity-60">
                <GiftIcon className="h-4 w-4" />
                <span>{loadingItemId === item.id ? '兑换中…' : '带回家'}</span>
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
