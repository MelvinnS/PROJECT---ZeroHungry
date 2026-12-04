import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeAdminNext } from "@/lib/auth-client";
import { isAdminSubdomainHost } from "@/lib/admin/host-routing";

function isAdminPublicAuthRoute(pathname: string): boolean {
  return (
    pathname === "/admin/masuk" ||
    pathname.startsWith("/admin/masuk/") ||
    pathname === "/admin/daftar" ||
    pathname.startsWith("/admin/daftar/")
  );
}

function isProtectedAdminRoute(pathname: string): boolean {
  if (isAdminPublicAuthRoute(pathname)) return false;
  return (
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

function buildUnauthenticatedRedirect(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  if (isProtectedAdminRoute(pathname)) {
    url.pathname = "/admin/masuk";
    const safeAdminNext = sanitizeAdminNext(
      pathname.startsWith("/dashboard/admin") ? pathname : "/dashboard/admin"
    );
    url.searchParams.set("next", safeAdminNext);
    return NextResponse.redirect(url);
  }
  url.pathname = "/masuk";
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Sanitasi ketat header internal: hapus klaim dari klien dan timpa pathname aktual
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-sirkula-demo-admin");
  requestHeaders.set("x-sirkula-pathname", pathname);

  // Routing berbasis host: kunjungan "/" pada admin.<domain> diarahkan ke /admin/masuk
  // di origin yang sama. Guard sesi + role server tetap berlaku penuh di semua host.
  const rawHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;

  if (
    pathname === "/" &&
    isAdminSubdomainHost(rawHost, process.env.NEXT_PUBLIC_ADMIN_DOMAIN)
  ) {
    const adminLoginUrl = request.nextUrl.clone();
    adminLoginUrl.pathname = "/admin/masuk";
    adminLoginUrl.search = "";
    return NextResponse.redirect(adminLoginUrl);
  }

  // /admin/masuk dan /admin/daftar tidak boleh terkena guard tamu agar bebas redirect loop
  if (isAdminPublicAuthRoute(pathname)) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const isAdminPath = isProtectedAdminRoute(pathname);
  const isUserDashboardPath = pathname.startsWith("/dashboard") && !isAdminPath;
  const isProtectedPath = isAdminPath || isUserDashboardPath;

  // Jika Supabase belum dikonfigurasi:
  // - Di non-production, izinkan bypass Mode Demo khusus rute admin
  // - Di production, TOLAK semua akses rute terproteksi (arahkan admin ke /admin/masuk, user ke /masuk)
  if (!isSupabaseConfigured()) {
    const isDemoAllowed = process.env.NODE_ENV !== "production";

    if (isDemoAllowed && isAdminPath) {
      requestHeaders.set("x-sirkula-demo-admin", "1");
      return NextResponse.next({
        request: { headers: requestHeaders },
      });
    }

    if (isProtectedPath) {
      return buildUnauthenticatedRedirect(request, pathname);
    }

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({
              request: { headers: requestHeaders },
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    // Refresh sesi auth menggunakan getUser() sesuai anjuran resmi Supabase
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Proteksi rute: tamu pada rute admin -> /admin/masuk, tamu pada rute user -> /masuk
    if (!user && isProtectedPath) {
      return buildUnauthenticatedRedirect(request, pathname);
    }
  } catch {
    if (isProtectedPath) {
      return buildUnauthenticatedRedirect(request, pathname);
    }
  }

  return supabaseResponse;
}

export default proxy;
export { proxy as middleware };

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images/ (public images)
     * - file ekstensi statis (.svg, .png, .jpg, .jpeg, .gif, .webp)
     */
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
