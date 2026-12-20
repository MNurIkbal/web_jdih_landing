import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  
  if (process.env.NODE_ENV !== 'production') {
    return NextResponse.next()
  }

  const expectedToken = (process.env.WEBSITE_ACCESS_TOKEN || 'k9XmQ2vLksdkhsdu3').trim()
  const queryToken = request.nextUrl.searchParams.get('access_token')?.trim()
  const cookieToken = request.cookies.get('jdih_access')?.value

  if (
    request.nextUrl.pathname.startsWith('/_next') ||
    request.nextUrl.pathname.startsWith('/api') ||
    request.nextUrl.pathname.match(/\.(png|jpg|jpeg|webp|svg|ico|css|js|woff2?)$/i)
  ) {
    return NextResponse.next()
  }

  if (expectedToken && queryToken && queryToken === expectedToken) {
    const url = new URL(request.url)
    url.searchParams.delete('access_token')

    const response = NextResponse.redirect(url)
    const isHttps =
      request.nextUrl.protocol === 'https:' ||
      request.headers.get('x-forwarded-proto') === 'https'

    response.cookies.set('jdih_access', 'granted', {
      path: '/',
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 1, // 1 hari
    })

    return response
  }

  const hasValidCookie = cookieToken === 'granted'

  if (!hasValidCookie) {
    return new NextResponse(
      `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Akses Ditolak - JDIH Badan Intelijen Negara</title>
  <meta name="robots" content="noindex, nofollow">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 1.5rem;
      background: radial-gradient(circle at top right, #133b7a 0%, #071936 55%, #040d1f 100%);
      color: #0f172a;
      position: relative;
      overflow: hidden;
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      background-size: 40px 40px;
      pointer-events: none;
    }
    .card {
      position: relative;
      z-index: 1;
      background: rgba(255, 255, 255, 0.98);
      border-radius: 1.5rem;
      max-width: 460px;
      width: 100%;
      padding: 2.5rem 2.25rem 2rem;
      text-align: center;
      box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.55);
      border: 1px solid rgba(255, 255, 255, 0.25);
      overflow: hidden;
    }
    .card::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, #1d4ed8 0%, #f59e0b 50%, #1d4ed8 100%);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-bottom: 1.5rem;
    }
    .badge-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #ef4444;
    }
    .icon-wrap {
      width: 76px;
      height: 76px;
      margin: 0 auto 1.35rem;
      border-radius: 1.25rem;
      background: linear-gradient(135deg, #0b2452 0%, #1e40af 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 12px 24px -8px rgba(30, 64, 175, 0.45);
    }
    .icon-wrap svg {
      width: 36px;
      height: 36px;
      color: #fbbf24;
    }
    h1 {
      font-size: 1.5rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
      margin-bottom: 0.65rem;
    }
    p {
      font-size: 0.92rem;
      line-height: 1.65;
      color: #475569;
      margin-bottom: 1.75rem;
    }
    .info-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 0.875rem;
      padding: 0.85rem 1rem;
      font-size: 0.8rem;
      color: #64748b;
      margin-bottom: 1.75rem;
    }
    .footer {
      border-top: 1px solid #f1f5f9;
      padding-top: 1.25rem;
      font-size: 0.75rem;
      color: #94a3b8;
    }
    .brand {
      display: block;
      margin-top: 0.25rem;
      font-weight: 800;
      color: #1e3a8a;
      letter-spacing: 0.04em;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">
      <span class="badge-dot"></span>
      <span>HTTP 403 &bull; Akses Ditolak</span>
    </div>
    <div class="icon-wrap">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
      </svg>
    </div>
    <h1>Area Akses Terbatas</h1>
    <p>
      Anda mencoba mengakses portal internal JDIH. Halaman ini dilindungi dan hanya dapat dibuka menggunakan tautan resmi atau token akses yang valid.
    </p>
    <div class="info-box">
      Silakan hubungi administrator JDIH BIN apabila Anda memerlukan akses ke sistem ini.
    </div>
    <div class="footer">
      Sistem Terpadu Informasi Hukum
      <span class="brand">JDIH BADAN INTELIJEN NEGARA</span>
    </div>
  </div>
</body>
</html>`,
      {
        status: 403,
        headers: {
          'Content-Type': 'text/html',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      }
    )
  }

  const response = NextResponse.next()

  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')

  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
