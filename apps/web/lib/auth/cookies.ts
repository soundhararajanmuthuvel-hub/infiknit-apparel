import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const ACCESS_TOKEN_COOKIE = 'infiknit_access_token';
export const REFRESH_TOKEN_COOKIE = 'infiknit_refresh_token';

// 15 minutes for access token in seconds
export const ACCESS_TOKEN_MAX_AGE = 15 * 60;
// 7 days for refresh token in seconds
export const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken?: string
): void {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: accessToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_TOKEN_MAX_AGE
  });

  if (refreshToken) {
    res.cookies.set({
      name: REFRESH_TOKEN_COOKIE,
      value: refreshToken,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_TOKEN_MAX_AGE
    });
  }
}

export function clearAuthCookies(res: NextResponse): void {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: '',
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });

  res.cookies.set({
    name: REFRESH_TOKEN_COOKIE,
    value: '',
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
}
