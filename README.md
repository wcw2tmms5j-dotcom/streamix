# STREAMIX — başlangıç projesi

Netflix esintili kişisel IPTV web uygulaması. M3U/M3U8 metin listesi ayrıştırma, URL/dosya içe aktarma, kanal kategorileri, arama, favoriler ve HLS oynatma içerir. Supabase ile oturum açma ve yalnızca yönetici tarafından kullanıcı oluşturma için başlangıç altyapısı sağlanır.

## Önemli durum

Bu ZIP **kaynak kod başlangıç projesidir**; henüz internette yayınlanmış bir site veya imzalanmış APK değildir. Yayına almak için kendi Cloudflare/GitHub/Supabase hesaplarında kurulum ve doğrulama adımları gerekir. Hiçbir hesap veya şifre bu projeyle otomatik oluşturulmaz.

## 1. Gerekenler

- Node.js 20+
- Ücretsiz Supabase hesabı
- Ücretsiz Cloudflare hesabı (web yayını için)
- Android APK için Android Studio + Android SDK

## 2. Supabase kurulumu

1. https://supabase.com adresinde proje oluştur.
2. SQL Editor'de `supabase/schema.sql` dosyasını çalıştır.
3. Project Settings → API bölümünden Project URL ve anon/public key'i al.
4. `.env.example` dosyasını `.env` olarak kopyala ve değerleri gir.
5. Authentication ayarlarında herkese açık sign-up özelliğini kapalı tut.
6. Supabase Dashboard → Edge Functions bölümünde `admin-create-user` fonksiyonunu deploy et. CLI kullanıyorsan:
   `supabase functions deploy admin-create-user`
7. Edge Function secrets içinde varsayılan `SUPABASE_URL`, `SUPABASE_ANON_KEY` ve `SUPABASE_SERVICE_ROLE_KEY` değerlerinin bulunduğunu doğrula. Service role key'i asla tarayıcıya veya `.env` içindeki `VITE_` değişkenlerine koyma.
8. Supabase Authentication → Users bölümünden ilk yönetici kullanıcısını elle oluştur. Sonra o kullanıcının UUID'sini alıp SQL Editor'de aşağıdaki komutu çalıştır:
   `insert into public.profiles(id, username, role) values ('KULLANICI_UUID', 'admin', 'admin');`
9. Yönetici e-posta alanına `admin@streamix.local` yazıp uygulamada kullanıcı adı olarak `admin` ile giriş yap. Parola, Supabase'de oluşturduğun paroladır.

**Güvenlik:** Yönetici parolasını güçlü ve benzersiz seç. Service role anahtarı gizlidir; paylaşma. İlk yönetici profilini sadece güvenilir proje sahibi atamalıdır.

## 3. Yerelde çalıştırma

```bash
npm install
cp .env.example .env
# .env içindeki Supabase URL ve anon key değerlerini doldur
npm run dev
```

## 4. Web yayını (Cloudflare Pages)

1. Projeyi kendi GitHub hesabına yükle.
2. Cloudflare Pages → Create a project → Connect to Git seç.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Environment variables olarak `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` ekle.
6. Deploy sonrası Cloudflare bir `*.pages.dev` adresi verir. İstenen `streamix.pages.dev` adı müsaitlik garantisi değildir.

## 5. Android APK / Android TV

```bash
npm install
npx cap add android
npm run android:sync
npm run android:open
```

Android Studio'da Build → Generate Signed Bundle / APK ile APK oluştur. Android TV için Android Studio'da TV uyumluluğu, Leanback launcher banner/icon, uzaktan kumanda odağı ve büyük ekran testleri ayrıca tamamlanmalıdır. Bu ilk sürüm Android telefon/tablet web kabuğudur; Android TV için henüz sertifikalı/mağazaya hazır paket değildir.

## M3U hakkında

- URL ile yükleme için yayın sunucusunun tarayıcıdan erişime (CORS) izin vermesi gerekir.
- HLS `.m3u8` yayınları hls.js veya yerel tarayıcı desteğiyle oynatılır.
- Bazı IPTV sağlayıcılarının özel DRM, token, kullanıcı-agent veya Xtream Codes API gereksinimleri bu başlangıç sürümünde desteklenmez.
- Yalnızca erişim ve izleme hakkına sahip olduğun yayınları kullan.

## Sınırlamalar / sonraki işler

- Bu sürümde playlist URL'si oturumlar arasında saklanmaz; veritabanı tabloları başlangıç amaçlıdır.
- Kullanıcı başına kalıcı playlist atama, profil düzenleme/silme/engelleme, parola sıfırlama ve izleme geçmişi sonraki geliştirme adımlarıdır.
- Harici M3U URL'si CORS nedeniyle yüklenmezse dosya yükleme seçeneğini kullan.
