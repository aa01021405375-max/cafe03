import { useEffect, useState } from 'react'
import './App.css'

type StockQuote = {
  symbol: string
  name: string
  current: number
  change: number
  changePercent: number
  timestamp: number
}

type QuotePayload = {
  c: number
  d: number
  dp: number
  t: number
}

const stocks = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corp.' },
  { symbol: 'VWAGY', name: '람보르기니 모회사 · Volkswagen AG' },
  { symbol: 'META', name: 'Meta Platforms, Inc.' },
] as const

const finnhubApiKey = import.meta.env.VITE_FINNHUB_API_KEY

function isQuotePayload(value: unknown): value is QuotePayload {
  if (typeof value !== 'object' || value === null) return false
  const quote = value as Record<string, unknown>
  return ['c', 'd', 'dp', 't'].every(
    (key) => typeof quote[key] === 'number' && Number.isFinite(quote[key]),
  )
}

function StockQuotes() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; quotes: StockQuote[] }
  >(
    finnhubApiKey
      ? { status: 'loading' }
      : {
          status: 'error',
          message: '시세 API 키를 찾을 수 없습니다. 환경변수 설정을 확인해 주세요.',
        },
  )

  useEffect(() => {
    if (!finnhubApiKey) return
    const controller = new AbortController()

    async function loadQuotes() {
      try {
        const quotes = await Promise.all(
          stocks.map(async ({ symbol, name }) => {
            const url = new URL('https://finnhub.io/api/v1/quote')
            url.searchParams.set('symbol', symbol)
            url.searchParams.set('token', finnhubApiKey)

            const response = await fetch(url, { signal: controller.signal })
            const payload: unknown = await response.json()
            if (!response.ok) {
              const apiMessage =
                typeof payload === 'object' &&
                payload !== null &&
                'error' in payload &&
                typeof payload.error === 'string'
                  ? payload.error
                  : 'Finnhub 요청에 실패했습니다.'
              throw new Error(`${symbol}: ${apiMessage}`)
            }
            if (!isQuotePayload(payload)) {
              throw new Error(`${symbol}: 시세 응답 형식이 올바르지 않습니다.`)
            }

            return {
              symbol,
              name,
              current: payload.c,
              change: payload.d,
              changePercent: payload.dp,
              timestamp: payload.t,
            }
          }),
        )

        if (!controller.signal.aborted) setState({ status: 'ready', quotes })
      } catch (error) {
        if (controller.signal.aborted) return
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : '시세를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
        })
      }
    }

    void loadQuotes()
    return () => controller.abort()
  }, [refreshKey])

  return (
    <section className="stock-section" aria-labelledby="stock-heading">
      <div className="stock-heading-row">
        <div>
          <p className="stock-kicker">A MOMENT IN THE MARKET</p>
          <h3 id="stock-heading">오늘의 <em>마켓 브리핑</em></h3>
        </div>
        <button
          className="stock-refresh"
          type="button"
          onClick={() => {
            setState({ status: 'loading' })
            setRefreshKey((key) => key + 1)
          }}
          disabled={state.status === 'loading'}
        >
          새로고침 <span aria-hidden="true">↻</span>
        </button>
      </div>

      {state.status === 'loading' && (
        <p className="stock-message" role="status">주가 정보를 불러오고 있습니다.</p>
      )}
      {state.status === 'error' && (
        <p className="stock-message stock-error" role="alert">{state.message}</p>
      )}
      {state.status === 'ready' && (
        <>
          <div className="stock-grid">
            {state.quotes.map((quote) => (
              <article className="stock-card" key={quote.symbol}>
                <div className="stock-company">
                  <span className="stock-symbol">{quote.symbol}</span>
                  <span className="stock-name">{quote.name}</span>
                </div>
                <div className="stock-value">
                  <strong>
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(quote.current)}
                  </strong>
                  <span className={quote.change >= 0 ? 'stock-change positive' : 'stock-change negative'}>
                    {quote.change >= 0 ? '+' : ''}
                    {quote.change.toFixed(2)} ({quote.changePercent >= 0 ? '+' : ''}
                    {quote.changePercent.toFixed(2)}%)
                  </span>
                </div>
              </article>
            ))}
          </div>
          <p className="stock-updated">
            USD · Finnhub 기준 · 마지막 갱신{' '}
            {new Intl.DateTimeFormat('ko-KR', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'Asia/Seoul',
            }).format(new Date(Math.max(...state.quotes.map((quote) => quote.timestamp)) * 1000))}
          </p>
        </>
      )}
    </section>
  )
}

const menuItems = [
  {
    number: '01',
    name: '로열 크림 라떼',
    english: 'ROYAL CREAM LATTE',
    description: '깊은 에스프레소와 바닐라 크림, 금빛의 여운',
    price: '7,800',
    image:
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85',
    alt: '부드러운 크림이 올라간 라떼',
  },
  {
    number: '02',
    name: '로즈 모카',
    english: 'ROSE MOCHA',
    description: '다크 초콜릿과 장미 향이 겹쳐지는 한 잔',
    price: '8,200',
    image:
      'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=900&q=85',
    alt: '초콜릿 풍미의 따뜻한 커피',
  },
  {
    number: '03',
    name: '골든 아포가토',
    english: 'GOLDEN AFFOGATO',
    description: '바닐라 젤라토 위로 내리는 싱글 오리진',
    price: '8,500',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85',
    alt: '에스프레소를 곁들인 디저트',
  },
  {
    number: '04',
    name: '시즌 프루트 타르트',
    english: 'SEASONAL FRUIT TART',
    description: '제철 과일과 바삭한 버터 타르트의 조화',
    price: '9,000',
    image:
      'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85',
    alt: '제철 과일을 올린 디저트',
  },
  {
    number: '05',
    name: '바닐라 빈 라떼',
    english: 'VANILLA BEAN LATTE',
    description: '천연 바닐라 빈과 고소한 우유가 어우러진 라떼',
    price: '7,500',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
    alt: '바닐라 향이 은은한 커피',
  },
  {
    number: '06',
    name: '카페 아인슈페너',
    english: 'CAFÉ EINSPÄNNER',
    description: '진한 에스프레소 위에 부드러운 수제 크림',
    price: '8,000',
    image:
      'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=85',
    alt: '크림을 올린 에스프레소 음료',
  },
  {
    number: '07',
    name: '오렌지 블라썸 콜드브루',
    english: 'ORANGE BLOSSOM COLD BREW',
    description: '시트러스의 산뜻함을 더한 부드러운 콜드브루',
    price: '7,800',
    image:
      'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=900&q=85',
    alt: '시원하게 즐기는 콜드브루 커피',
  },
  {
    number: '08',
    name: '오늘의 핸드드립',
    english: 'TODAY’S POUR OVER',
    description: '오늘의 싱글 오리진을 천천히 내려낸 한 잔',
    price: '8,500',
    image:
      'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=900&q=85',
    alt: '핸드드립 방식으로 커피를 내리는 모습',
  },
]

const navigation = [
  { label: '카페 소개', href: '#about' },
  { label: '시그니처 메뉴', href: '#menu' },
  { label: '공간 이야기', href: '#space' },
  { label: '오시는 길', href: '#visit' },
]

function Flourish({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`flourish ${className}`}
      viewBox="0 0 76 18"
      fill="none"
    >
      <path
        d="M1 9h25m24 0h25M30 9c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7Z"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M34 9h8m-4-4v8M4 6l3 3-3 3m65-6-3 3 3 3"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  )
}

function App() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="카페 에투알 홈">
          <span className="brand-mark" aria-hidden="true">
            É
          </span>
          <span className="brand-copy">
            <span className="brand-name">CAFÉ ÉTOILE</span>
            <span className="brand-caption">MAISON DE CAFÉ · SEOUL</span>
          </span>
        </a>
        <nav className="main-nav" aria-label="주요 메뉴">
          {navigation.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="header-cta" href="#visit">
          방문 예약 <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> A LITTLE HOUSE OF GRANDEUR <span /></p>
          <h1>
            오래 머물고 싶은
            <br />
            <em>찬란한 순간</em>
          </h1>
          <p className="hero-description">
            가장 우아한 취향이 머무는 곳,
            <br />
            당신의 하루에 작은 궁전을 선물합니다.
          </p>
          <a className="gold-button" href="#menu">
            우리의 메뉴 만나기 <span aria-hidden="true">→</span>
          </a>
          <div className="hero-note">
            <Flourish />
            <span>EST. 2024 · SEONGSU-DONG</span>
          </div>
        </div>
        <div className="hero-photo-wrap">
          <div className="hero-photo" role="img" aria-label="햇살이 스며드는 클래식한 카페 내부" />
          <div className="photo-caption">
            <span>01 — 04</span>
            <span>THE ART OF SLOW LIVING</span>
          </div>
          <span className="hero-vertical">A MOMENT TO CALL YOURS</span>
        </div>
        <div className="hero-corner corner-top" aria-hidden="true">✦</div>
        <div className="hero-corner corner-bottom" aria-hidden="true">✦</div>
      </section>

      <section className="intro-section" id="about">
        <div className="section-kicker"><span>OUR PHILOSOPHY</span><Flourish /></div>
        <p className="intro-title">
          서두르지 않아도 괜찮은 시간.
          <br />
          <span>한 잔의 커피가 공간의 온도가 되는 곳.</span>
        </p>
        <p className="intro-description">
          에투알은 오래된 유럽의 살롱에서 영감을 얻은 카페입니다.
          정성스레 고른 원두와 매일 구워내는 디저트, 그리고 따뜻한 환대로
          당신의 평범한 하루를 조금 더 특별하게 채웁니다.
        </p>
      </section>

      <section className="menu-section" id="menu">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span /> FROM OUR SALON <span /></p>
            <h2>에투알의 <em>시그니처</em></h2>
          </div>
          <p className="section-aside">좋은 재료와 느긋한 마음으로<br />매일 정성껏 준비합니다.</p>
        </div>
        <div className="menu-grid">
          {menuItems.map((item) => (
            <article className="menu-card" key={item.number}>
              <div className="menu-image-wrap">
                <img src={item.image} alt={item.alt} loading="lazy" />
                <span className="menu-number">{item.number}</span>
              </div>
              <div className="menu-card-copy">
                <div className="menu-title-row">
                  <div>
                    <h3>{item.name}</h3>
                    <p className="menu-english">{item.english}</p>
                  </div>
                  <span className="menu-price">{item.price}<small>원</small></span>
                </div>
                <p className="menu-description">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
        <StockQuotes />
        <p className="menu-footnote">* 모든 음료는 디카페인 원두로 변경 가능합니다.</p>
      </section>

      <section className="space-section" id="space">
        <div className="space-image" role="img" aria-label="앤티크 가구와 장식으로 꾸민 카페 공간" />
        <div className="space-copy">
          <p className="eyebrow"><span /> A PLACE TO PAUSE <span /></p>
          <h2>시간마저<br /><em>천천히 흐르는 곳</em></h2>
          <p>
            벨벳의 깊은 색감, 반짝이는 황동의 빛,
            오래된 오브제에 깃든 이야기가 당신을 기다립니다.
            창가의 햇살 아래 가장 좋아하는 자리를 찾아보세요.
          </p>
          <a className="text-link" href="#visit">공간 둘러보기 <span aria-hidden="true">→</span></a>
          <span className="space-ornament" aria-hidden="true">❧</span>
        </div>
      </section>

      <section className="visit-section" id="visit">
        <Flourish />
        <p className="eyebrow">YOUR TABLE IS WAITING</p>
        <h2>오늘, 에투알에서 만나요</h2>
        <p>서울 성동구 서울숲길 24 · 매일 11:00 – 21:00</p>
        <a className="gold-button" href="https://map.naver.com/" target="_blank" rel="noreferrer">
          오시는 길 <span aria-hidden="true">↗</span>
        </a>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#top" aria-label="카페 에투알 홈">
          <span className="brand-mark" aria-hidden="true">É</span>
          <span className="brand-copy">
            <span className="brand-name">CAFÉ ÉTOILE</span>
            <span className="brand-caption">MAISON DE CAFÉ · SEOUL</span>
          </span>
        </a>
        <p>서울 성동구 서울숲길 24, 1층 · 02-468-2024</p>
        <div className="footer-bottom">
          <span>© 2024 CAFÉ ÉTOILE. ALL RIGHTS RESERVED.</span>
          <span>MADE WITH CARE, SERVED WITH LOVE.</span>
        </div>
      </footer>
    </main>
  )
}

export default App
