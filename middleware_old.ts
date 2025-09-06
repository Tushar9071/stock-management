import { NextRequest, NextResponse } from 'next/server'

// Define protected routes
const protectedRoutes = [
  '/dashboard',
  '/products',
  '/categories',
  '/suppliers',
  '/purchases',
  '/sales',
  '/reports',
  '/api/products',
  '/api/categories',
  '/api/suppliers',
  '/api/purchases',
  '/api/sales',
  '/api/reports',
]

import { NextRequest, NextResponse } from 'next/server'

// Define protected routes
const protectedRoutes = [
  '/dashboard',
  '/products',
  '/categories',
  '/suppliers',
  '/purchases',
  '/sales',
  '/reports',
  '/api/products',
  '/api/categories',
  '/api/suppliers',
  '/api/purchases',
  '/api/sales',
  '/api/reports',
]

// Define auth routes (redirect to dashboard if already authenticated)
const authRoutes = ['/login', '/register']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('token')?.value

  // Debug logging
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/login')) {
    console.log('Middleware debug:', {
      pathname,
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 20) + '...' : null
    })
  }

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  )

  // Check if the route is an auth route
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  )

  // If trying to access protected route without authentication
  if (isProtectedRoute && !token) {
    console.log('Redirecting to login - no token found')
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // If trying to access auth routes while authenticated
  if (isAuthRoute && token) {
    console.log('Redirecting to dashboard - token found')
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.gif$|.*\\.svg$).*)',
  ],
}
