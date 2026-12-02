# 00 – EKİP KURULUMU, ORTAM KEŞFİ VE DENETİM PLANI

**Denetim Tarihi:** 02.12.2026 (2026–2027 Eğitim-Öğretim Yılı Güz Dönemi)  
**Hedef Proje Klasörü:** `/Users/hasanbozkurt/Desktop/sim`  
**Rapor Çıktı Klasörü:** `/Users/hasanbozkurt/Desktop/sim/denetim_raporu/`  
**Çalışma Modu:** **SALT-OKUNUR (Read-Only)** — Kaynak kod dosyalarının hiçbirinde değişiklik yapılmaz; tüm çıktılar, ekran görüntüleri ve doğrulama betikleri yalnızca `denetim_raporu/` altına yazılır.

---

## 1. ORTAM KEŞFİ (Bizzat Denenmiş ve Doğrulanmış Yetenekler)

Aşama 0 kapsamında sistemdeki tüm araçlar, çalışma zamanları, tarayıcılar, beceriler (skills), eklentiler ve ağ erişimi komut çalıştırılarak test edilmiş ve doğrulanmıştır:

### 1.1 Proje Yapısı Ön Tespiti (Kaynak Kod Değiştirilmeden Dizin Taraması)
- **Teknoloji Yığını:** Saf ES Modülleri (`src/core/`, `src/sims/grade9..grade12/`), paketlenmiş istemci betikleri (`vendor/app-bundle.js`, `vendor/three-lab-bundle.js` – Three.js 3B motoru), matematik dizgisi için yerel `KaTeX` (`vendor/katex.min.js`, `vendor/katex.min.css`), HTML5 2B `Canvas` (`src/core/canvas2d.js`), WebGL 3B (`src/core/engine3d.js`, `src/core/rigs3d_*.js`), Servis Çalışanı / PWA (`sw.js`, `manifest.webmanifest`) ve serbest deney alanı (`sandbox_*.js`).
- **Hedef Sınıf Düzeyleri:** 9, 10, 11 ve 12. Sınıflar (`grade9`, `grade10`, `grade11`, `grade12`).
- **Dil:** Türkçe arayüz.

### 1.2 Ajan ve Alt-Ajan Yetenekleri
- **Alt-Ajan Orkestrasyonu (`define_subagent`, `invoke_subagent`, `send_message`, `manage_subagents`):** Aktif ve kullanılabilir. Özel uzman alt-ajan türleri tanımlanıp paralel olarak çalıştırılabilmektedir.
- **Hazır Alt-Ajan Türleri:**
  - `self` (tam araç yetkili paralel denetçi ajan)
  - `research` (salt-okunur kod tabanı araştırmacısı)
  - `browser` (yerleşik etkileşimli webview tarayıcı alt-ajanı)
  - `code-reviewer` (5 eksenli kod kalitesi denetçisi)
  - `security-auditor` (güvenlik denetçisi)
  - `test-engineer` (test ve doğrulama mühendisi)
  - `web-performance-auditor` (web performans ve kare hızı denetçisi)
- **Yüklü Beceriler (Skills):** `code-review-and-quality`, `frontend-ui-engineering`, `security-and-hardening`, `performance-optimization`, `debugging-and-error-recovery`, `test-driven-development` dahil 40 uzmanlık becerisi yüklüdür (`SKILL.md` yönergeleri okunmuştur).
- **MCP Sunucuları ve Eklentiler:** Yalnızca `mobbin_mobbin` tanımlıdır (bağlı hesap yoktur). `chrome-devtools` MCP sunucusu kurulu değildir.
- **Web Araması (`search_web`) ve Ağ:** Aktif; `https://tymm.meb.gov.tr` ve `https://ttkb.meb.gov.tr` adreslerine HTTP/2 `200 OK` erişimi 02.12.2026 tarihinde doğrulanmıştır.

### 1.3 Terminal, Dil Çalışma Zamanları ve Tarayıcı Doğrulaması
| Araç / Paket | Durum | Doğrulanan Yol / Sürüm | Not |
|---|---|---|---|
| İşletim Sistemi / Kabuk | **VAR** | macOS (`zsh`) | Çalışma dizini `/Users/hasanbozkurt/Desktop/sim` |
| Python 3 (Homebrew) | **VAR** | `/opt/homebrew/bin/python3.12` (`Python 3.12.16`) | Standart kütüphane (`math`, `decimal`, `fractions`, `cmath`, `statistics`, `http.server`) tam |
| Python 3 (Sistem) | **VAR** | `/usr/bin/python3` | Yedek çalışma zamanı |
| `numpy`, `scipy`, `sympy`, `pint`, `PIL` | **YOK** | `ImportError` ile doğrulandı | Yerel yüksek hassasiyetli Python 3.12 referans çözücüsü ile ikame edilecek |
| Node.js | **VAR** | `/usr/local/bin/node` (`v24.20.0`) | Yerleşik `WebSocket`, `fetch`, ES Modules aktif |
| Google Chrome (Headless + CDP) | **VAR** | `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (`Chrome/158.0.8127.89`) | `--headless=new --remote-debugging-port` ve SwiftShader WebGL ile `CDP_OK` doğrulandı |
| Safari | **VAR** | `/Applications/Safari.app/Contents/MacOS/Safari` | İkili dosya mevcut (otomasyon CDP yerine Chrome ile yapılır) |
| `playwright` / `puppeteer` CLI | **YOK** | Kurulu değil | Node v24 yerleşik `WebSocket` + doğrudan Chrome CDP betikleri ile %100 ikame edildi |
| `eslint` / `axe` / `lighthouse` CLI | **YOK** | Kurulu değil | Özel CDP erişilebilirlik/performans ve AST/desen tabanlı statik analiz betikleri yazılacak |

---

## 2. İHTİYAÇ BELİRLEME VE EKSİK YETENEKLERİN ÇÖZÜMÜ

Prompt'taki `(a) mevcut araçla eşdeğerini kur -> (b) yerel betik yaz -> (c) eksik yetenek olarak raporla` protokolü uyarınca alınan aksiyonlar:

1. **Başsız Tarayıcı Otomasyonu & Ekran Görüntüsü (`Playwright` eksikliği → Çözüm: `b` Yerel Betik + `browser` Ajanı):**
   - `denetim_raporu/08_DOGRULAMA_KAYITLARI/` altında Node.js v24 yerleşik `WebSocket` istemcisi üzerinden doğrudan **Chrome DevTools Protocol (CDP)** kullanan başsız denetim motoru yazılacaktır. Bu motor; her simülasyonu hem **2B** hem **3B** modunda ve farklı ekran boyutlarında (`1920x1080` akıllı tahta, `1024x768` tablet, `390x844` öğrenci telefonu, `1366x768` okul bilgisayarı) açar, konsol/istisna/404 hatalarını yakalar, gerçek PNG ekran görüntülerini kaydeder ve çalışma zamanı durumunu (`state`, `FPS`, bellek) ölçer.
2. **Bağımsız Referans Fizik Hesaplayıcısı (`numpy/scipy/sympy/pint` eksikliği → Çözüm: `b` Yerel Betik):**
   - Python 3.12 `math`, `decimal` (50 anlamlı basamak) ve özel 4. mertebe **Runge-Kutta (RK4, $\Delta t = 10^{-5}\text{ s}$)** / analitik kapalı-form çözücü + SI boyut/birim doğrulayıcı betikler (`08_DOGRULAMA_KAYITLARI/ref_physics_*.py`) yazılacaktır. Bağıl hata kabul eşiği **%1 (`0.01`)** olarak belirlenmiştir.
3. **Erişilebilirlik & Kontrast Tarayıcısı (`axe/Lighthouse` eksikliği → Çözüm: `b` Yerel Betik):**
   - CDP üzerinden çalışan hesaplanmış stil (`getComputedStyle`) tabanlı WCAG 2.1 AA/AAA kontrast ölçer, dokunmatik hedef boyutu ($\ge 44\times 44\text{ px}$), klavye odak/ARIA denetçisi ve CDP `Emulation.setEmulatedVisionDeficiency` (`protanopia`, `deuteranopia`, `tritanopia`) renk körlüğü doğrulayıcısı yazılacaktır.
4. **Statik Analiz (`eslint` eksikliği → Çözüm: `b` Yerel Betik):**
   - `node --check` sözdizimi doğrulaması ile birlikte tüm `.js` dosyalarında sihirli sayılar, birimsiz fiziksel sabitler, DOM/XSS riskleri (`innerHTML`), temizlenmeyen olay dinleyicileri ve Three.js GPU bellek sızıntıları (`geometry/material/texture.dispose()`) için statik analiz betiği çalıştırılacaktır.
5. **Eksik Yetenek Olarak Raporlanan Kalemler (`c`):**
   - **Fiziksel Cihaz ve Donanım GPU Testi:** Başsız Chrome'da 3B WebGL sahneleri SwiftShader (yazılım tabanlı GPU emülasyonu) üzerinde çalışmaktadır. Gerçek düşük donanımlı okul bilgisayarlarındaki entegre GPU sürücü davranışları, fiziksel akıllı tahtadaki çoklu dokunma (multi-touch pinch/rotate) gecikmeleri ve gerçek iOS Safari / Firefox WebGL gölgelendirici farkları fiziksel donanım erişimi bulunmadığından doğrudan ölçülememekte; kod incelemesi ve CDP cihaz/dokunma emülasyonu ile değerlendirilmektedir.

---

## 3. AJAN–GÖREV EŞLEMESİ (A1–A15 ZORUNLU KADRO)

Tüm uzman roller, `define_subagent` / `invoke_subagent` mimarisiyle bağımsız alt-ajanlara ve Ekip Lideri orkestrasyonuna eşlenmiştir:

| Kod | Rol | Ortam Ajan Eşlemesi | Kullanacağı Araç & Beceri | Girdi | Çıktı | Bağımlılık |
|---|---|---|---|---|---|---|
| **LİDER** | **Ekip Lideri (Baş Denetçi)** | Ana Koordinatör Ajan | Tüm araçlar, HTTP sunucu, CDP/Python orkestrasyonu | Kullanıcı promptu, ajan çıktıları | `00_EKIP_PLANI.md`, kalite kapıları kontrolü | Yok |
| **A1** | **Mekanik Fizik Uzmanı** | Özel Alt-Ajan (`a1_mechanics`) / `self` | `read_file`, Python 3.12 RK4/analitik betikleri | Envanter, Mekanik/Akışkan sim kodları (`grade9/vectors_motion`, `fluids`, `grade10/kinematics`, `projectiles`, `energy`, `grade11/dynamics`, `grade12/mechanics`, `shm`) | Mekanik simülasyon FIZ bulguları + Python kanıtları | Aşama 1 |
| **A2** | **Isı/Termodinamik ve Madde Uzmanı** | Özel Alt-Ajan (`a2_thermo`) / `self` | `read_file`, Python 3.12 termodinamik referans betiği | Envanter, Isı/Madde sim kodları (`grade9/heat_science`, `sandbox_heat`, yarı/süper iletkenlik modülleri) | Isı ve Madde FIZ bulguları + Python kanıtları | Aşama 1 |
| **A3** | **Elektrik–Manyetizma Uzmanı** | Özel Alt-Ajan (`a3_em`) / `self` | `read_file`, Python 3.12 devre/EM referans betiği | Envanter, EM sim kodları (`grade10/electricity`, `grade11/electromagnetism`, `sandbox_circuit`, `oscilloscope`) | EM FIZ bulguları + Python kanıtları | Aşama 1 |
| **A4** | **Dalgalar–Optik Uzmanı** | Özel Alt-Ajan (`a4_waves_optics`) / `self` | `read_file`, Python 3.12 dalga/Snell/mercek/kırınım betiği | Envanter, Dalga/Optik sim kodları (`grade10/waves`, `grade11/optics`, `grade12/waves_em`) | Dalga-Optik FIZ bulguları + Python kanıtları | Aşama 1 |
| **A5** | **Modern Fizik Uzmanı** | Özel Alt-Ajan (`a5_modern`) / `self` | `read_file`, Python 3.12 CODATA 2022 sabitleri & kuantum/görelilik betiği | Envanter, Modern Fizik sim kodları (`grade12/modern`, `extra_tymm` ilgili simler) | Modern Fizik FIZ bulguları + Python kanıtları | Aşama 1 |
| **A6** | **Sayısal Yöntem & Simülasyon Motoru Uzmanı** | Özel Alt-Ajan (`a6_numerical`) / `self` | `read_file`, Node/Python zaman adımı (`dt`), enerji kayması (drift) ve 30/60/144 FPS testi | `app.js`, `math.js`, `canvas2d.js`, `sandbox_lab.js`, tüm `step/update` fonksiyonları | Sayısal kararlılık, integrasyon ve FPS-bağımsızlık bulguları | Aşama 1 |
| **A7** | **TYMM Müfredat Uzmanı** | Özel Alt-Ajan (`a7_curriculum`) / `self` | `search_web`, `read_file` | Envanter, MEB TTKB TYMM (2024/20) + 2018 12. Sınıf programı | `02_MUFREDAT_KAPSAMA_MATRISI.md/.csv` + MUF bulguları | Aşama 1 |
| **A8** | **Fizik Eğitimi & Ölçme-Değerlendirme Uzmanı** | Özel Alt-Ajan (`a8_pedagogy`) / `self` | `read_file`, ekran görüntüleri, görev/Sokratik modül incelemesi | Tüm simülasyon yönergeleri, `socratic_missions.js`, `companion_ekin_fiz.js` | PED bulguları (kavram yanılgısı, T-G-A, değişken kontrolü, bilişsel yük) | Aşama 1–2 |
| **A9** | **UI/UX & Görsel Tasarım Uzmanı** | Özel Alt-Ajan (`a9_ui_ux`) / `self` | `read_file` (PNG ekran görüntüleri + CSS), `frontend-ui-engineering` becerisi | Tüm simülasyonların 2B/3B ve mobil/masaüstü ekran görüntüleri, `css/*.css` | GOR bulguları + her simülasyonun 1–5 Görsel Puan Kartı + `05_GORSEL_TASARIM_DEGERLENDIRMESI.md` | Aşama 1 + CDP Ekran Görüntüleri |
| **A10** | **3B Grafik & Performans Uzmanı** | `web-performance-auditor` / Özel Alt-Ajan (`a10_3d_perf`) | `read_file`, CDP WebGL/FPS/bellek ölçümleri, 3B ekran görüntüleri | `engine3d.js`, `rigs3d_*.js`, `lab3d_home.js`, `school_lab_scene.js`, 3B sahne görüntüleri | 3B ve PER bulguları (sağ-el kuralı, kamera, ışık, dispose, FPS) | Aşama 1 + CDP 3B Testleri |
| **A11** | **Erişilebilirlik & Kapsayıcılık Uzmanı** | Özel Alt-Ajan (`a11_a11y`) / `self` | CDP WCAG/ARIA/renk körlüğü betiği, `read_file` | `index.html`, `css/*.css`, çalışan DOM ağacı | ERS bulguları (kontrast, klavye, ARIA, 44px dokunmatik, renk körlüğü, `prefers-reduced-motion`) | Aşama 1 + CDP A11y Testi |
| **A12** | **Yazılım Kalitesi & Test Uzmanı** | `code-reviewer` + `security-auditor` / Özel Alt-Ajan (`a12_qa`) | CDP konsol/ağ/bellek/duyarlılık testi, statik analiz betiği, `code-review-and-quality` becerisi | Tüm kaynak kod, `sw.js`, `manifest.webmanifest`, `vendor/` | TEK bulguları (çökme, sızıntı, çevrimdışı PWA, XSS, girdi doğrulama) | Aşama 1 |
| **A13** | **Türkçe Dil & Terminoloji Editörü** | Özel Alt-Ajan (`a13_turkish`) / `self` | Metin/terminoloji tarama betiği, `read_file` | Tüm arayüz metinleri, açıklamalar, grafik/slider birimleri | DIL bulguları (MEB terminolojisi, TDK yazım, SI birim ve ondalık virgül tutarlılığı) | Aşama 1 |
| **A14** | **Karşıt Denetçi (Red Team / Doğrulayıcı)** | Bağımsız Özel Alt-Ajan (`a14_red_team`) | Python/Node/CDP yeniden üretim betikleri, `read_file` | A1–A13'ün ürettiği tüm Kritik ve Yüksek bulgular + kaynak kod | Doğrulama kararları (`Doğrulandı` / `Muhtemel` / `Doğrulanamadı` / İptal) + kaçırılan bulgular | Aşama 3 |
| **A15** | **Konsolidasyon Editörü** | Ekip Lideri + Özel Sentez Ajanı | Dosya yazma ve veri doğrulama betikleri | Doğrulanmış tüm bulgular ve simülasyon raporları | `simulasyonlar/<sim_id>.md`, `03`–`07` numaralı nihai raporlar | Aşama 4 |

---

## 4. DOĞRULAMA ARAÇ SETİ (`denetim_raporu/08_DOGRULAMA_KAYITLARI/`)

Salt-okunur kuralına tam uyumla tüm doğrulama betikleri ve günlükleri `denetim_raporu/08_DOGRULAMA_KAYITLARI/` altında oluşturulacaktır:
1. **`01_extract_inventory.mjs`:** Kaynak modülleri doğrudan Node.js içinde yükleyip/ayrıştırarak tüm simülasyon kimliklerini, 2B/3B rig karşılıklarını, serbest laboratuvar (Sandbox) modüllerini ve meta verilerini eksiksiz çıkarır.
2. **`02_headless_browser_audit.mjs`:** Yerel HTTP sunucusu üzerinde her simülasyonu Chrome 158 Headless CDP ile açar;
   - `Runtime.exceptionThrown`, `Console`, `Network.loadingFailed` kayıtlarını tutar,
   - Her simülasyonun **2B görünüm**, **3B görünüm** ve **farklı cihaz çözünürlükleri** için PNG ekran görüntülerini `denetim_raporu/simulasyonlar/ekran_goruntuleri/` altına alır,
   - Etkileşim (oynatma, sıfırlama, uç slider değerleri, hızlı tıklama) ve bellek/FPS ölçümlerini kaydeder.
3. **`03_wcag_a11y_audit.mjs`:** Çalışan DOM üzerinde tüm metin/buton kontrast oranlarını, klavye odaklanabilirliğini, `aria-label` kapsamını, dokunmatik hedef boyutlarını (`<44px`) ve protanopi/deuteranopi/tritanopi renk ayrımını ölçer.
4. **`04_ref_physics_verify.py`:** CODATA 2022 fiziksel sabitlerini esas alarak her simülasyonun matematiksel modelini bağımsız Python çözümleriyle (analitik + RK4 $\Delta t = 10^{-5}\text{ s}$) karşılaştırır, bağıl hatayı ($|\text{sim} - \text{ref}| / |\text{ref}|$), enerji/momentum korunum kaymasını (drift) ve FPS/`dt` bağımsızlığını hesaplar.
5. **`05_static_and_lang_audit.py`:** Kod kalitesi, Three.js kaynak temizliği (`dispose`), güvenlik, çevrimdışı bağımlılık ve Türkçe bilimsel terminoloji / SI birim / ondalık ayraç denetimini yapar.

---

## 5. MÜFREDAT KAYNAĞI VE KADEMELİ GEÇİŞ DOĞRULAMASI

### 5.1 Resmî Kaynaklar
- **Temel Program Kararı:** T.C. Millî Eğitim Bakanlığı Talim ve Terbiye Kurulu Başkanlığı (TTKB), **23.05.2024 tarihli ve 20 sayılı Kararı** – *Ortaöğretim Fizik Dersi Öğretim Programı (Hazırlık, 9, 10, 11 ve 12. Sınıflar) – Türkiye Yüzyılı Maarif Modeli (TYMM)*.
- **Önceki Program (Kademeli Geçişte 12. Sınıf İçin Yürürlükte):** MEB TTKB **2018 Ortaöğretim Fizik Dersi Öğretim Programı** (19.01.2018 / 56 sayılı karar ve 2018 güncellemeleri).
- **Resmî Kaynak URL'leri:**
  - `https://tymm.meb.gov.tr` (Türkiye Yüzyılı Maarif Modeli Öğretim Programları Portalı – HTTP 200 doğrulandı)
  - `https://ttkb.meb.gov.tr` (MEB Talim ve Terbiye Kurulu Başkanlığı – HTTP 200 doğrulandı)
  - `https://ogmmateryal.eba.gov.tr` (MEB OGM Materyal Ders Kitapları ve Etkileşimli İçerik Referansı)
- **Erişim ve Doğrulama Tarihi:** `02.12.2026`

### 5.2 Sınıf Düzeylerine Göre Yürürlük Durumu (2026–2027 Eğitim-Öğretim Yılı İtibarıyla Kanıtlı Durum)

MEB TTKB'nin kademeli uygulama takvimine göre denetim tarihi olan **Aralık 2026 (2026–2027 öğretim yılı)** itibarıyla sınıfların tabi olduğu resmî programlar şöyledir:

| Sınıf Düzeyi | TYMM'ye Geçiş Yılı | 2026–2027 Yılında Yürürlükteki Resmî Program | TYMM Ünite / Tema Yapısı (`FİZ.<Sınıf>.<Ünite>.<Çıktı>`) | Denetim Yaklaşımı |
|---|---|---|---|---|
| **9. Sınıf** | 2024–2025 | **TYMM (Aktif)** | 1. Fizik Bilimi ve Kariyer Keşfi (`FİZ.9.1`)<br>2. Kuvvet ve Hareket (`FİZ.9.2`)<br>3. Akışkanlar (`FİZ.9.3`)<br>4. Enerji (`FİZ.9.4`) | Doğrudan TYMM `FİZ.9.*` öğrenme çıktıları, süreç bileşenleri ve FBAB alan becerilerine göre denetlenir. |
| **10. Sınıf** | 2025–2026 | **TYMM (Aktif)** | 1. Kuvvet ve Hareket (`FİZ.10.1`)<br>2. Enerji (`FİZ.10.2`)<br>3. Elektrik (`FİZ.10.3`)<br>4. Dalgalar (`FİZ.10.4`) | Doğrudan TYMM `FİZ.10.*` öğrenme çıktıları ve süreç bileşenlerine göre denetlenir. *(Kritik kontrol: Serbest düşme ve 2B hareketin TYMM'de 10/11 sınırındaki yeri kod bazında doğrulanacaktır).* |
| **11. Sınıf** | **2026–2027** | **TYMM (Bu Yıl Aktif)** | 1. Kuvvet ve Hareket (`FİZ.11.1`)<br>2. Elektrik ve Manyetizma (`FİZ.11.2`)<br>3. Optik (`FİZ.11.3`) *(+ Madde ve Doğası / yarı-süper iletkenlik geçiş içerikleri)* | Doğrudan TYMM `FİZ.11.*` çıktılarına göre denetlenir. *(Optik ünitesinin 10. sınıftan 11. sınıfa taşınmış olmasına uyum kontrol edilir).* |
| **12. Sınıf** | 2027–2028 *(Gelecek Yıl)* | **2018 Programı (2026–2027'de Hâlâ Aktif)** + **TYMM 12. Sınıf (Onaylı, 2027–2028'de Aktif)** | **TYMM (`FİZ.12`):** 1. Kuvvet ve Hareket (`FİZ.12.1` Tork/Denge/Momentum/Açısal Momentum), 2. Enerji (`FİZ.12.2` Yay/Esneklik/Verim), 3. Dalgalar (`FİZ.12.3` Kırınım/Girişim/EMD), 4. Madde ve Doğası (`FİZ.12.4` Planck/Fotoelektrik/Standart Model/Nükleer)<br>**2018 Programı:** `12.1` Çembersel, `12.2` BHH, `12.3` Dalga Mekaniği, `12.4` Atom/Radyoaktivite, `12.5` Modern Fizik (Özel Görelilik/Compton/de Broglie), `12.6` Teknolojik Uygulamalar | **Çift Yönlü Denetim:** Havuz hem bu yıl 12. sınıfta okuyan öğrencilerin tabi olduğu **2018 programı** (ör. BHH, Özel Görelilik, Compton, Kepler) hem de gelecek yıl yürürlüğe girecek **TYMM `FİZ.12.*`** (ör. Tork ve İtme-Momentumun 11'den 12'ye taşınması, BHH/Özel Görelilik sadeleştirmeleri) açısından birlikte değerlendirilir. |

### 5.3 TYMM Alan Becerileri (FBAB), Kavramsal Beceriler ve Eğilimler Çerçevesi
Her simülasyonun yalnızca konu başlığına değil, TYMM Fizik Dersi Öğretim Programı'ndaki şu bileşenlere hizmet edip etmediği de denetlenecektir:
- **Fizik Bilimi Alan Becerileri (FBAB):** `FBAB1` Bilimsel Gözlem, `FBAB2` Sınıflandırma, `FBAB4` Deneysel Ölçüm/Veri Kaydetme, `FBAB7` Deney Yapma (Bağımlı/Bağımsız/Kontrol değişkenleri), `FBAB8` Bilimsel Çıkarım Yapma, `FBAB9` Bilimsel Model Oluşturma, `FBAB10` Tümevarımsal Akıl Yürütme, `FBAB11` Tümdengelimsel Akıl Yürütme, `FBAB12` Kanıt Kullanma.
- **Erdem–Değer–Eylem Çerçevesi & Eğilimler:** Merak, bilimsel şüphecilik, sabır, veri dürüstlüğü, iş birliği, güvenlik bilinci (elektrik/laboratuvar güvenliği).

---

## 6. ÇALIŞMA PLANI VE KALİTE KAPILARI

| Aşama | İçerik ve Paralel Çalışma | Çıktı Dosyaları | Kalite Kapısı (Bitiş Ölçütü) |
|---|---|---|---|
| **Aşama 0** | Ortam keşfi, araç doğrulama, TYMM kaynak doğrulama, ekip planı yazımı | `00_EKIP_PLANI.md` | Tüm araçlar denendi, eksik yetenekler ve TYMM geçiş takvimi kanıtlarıyla yazıldı. **(TAMAMLANDI)** |
| **Aşama 1** | Envanter çıkarımı (tüm 2B simülasyonlar, 3B rig'ler, Sandbox ve özel sahneler) + Başsız tarayıcıda açılabilirlik ön testi | `01_ENVANTER.csv` | Havuzdaki tek bir simülasyon bile dışarıda kalmadan kimlik, dosya, sınıf, 2B/3B durumu ve çalışma durumu CSV'ye işlendi. |
| **Aşama 2** | TYMM (9–12) ve 2018 (12. sınıf) tüm öğrenme çıktılarının çıkarılması ve envanterle eşlenmesi | `02_MUFREDAT_KAPSAMA_MATRISI.md` ve `.csv` | Tüm sınıf × ünite × öğrenme çıktısı satırları kapsama durumu (`Tam`, `Kısmi`, `Yok`, `Kapsam Dışı/Zenginleştirme`) ile eşlendi. |
| **Aşama 3** | Otomatik CDP ekran görüntüsü/telemetri + Python referans hesap + Paralel uzman alt-ajan incelemeleri (A1–A13) | `simulasyonlar/<sim_id>.md`, ekran görüntüleri, `08_DOGRULAMA_KAYITLARI/*` | **%100 kapsam:** Envanterdeki her simülasyon için hem kaynak kod, hem çalışan ekran görüntüsü, hem sayısal doğrulama incelendi ve ayrı `.md` raporu + görsel puan kartı üretildi. |
| **Aşama 4** | A14 Karşıt Denetçi (Red Team) çapraz doğrulaması | Güncellenmiş güven etiketleri + `08_DOGRULAMA_KAYITLARI/red_team_log.md` | Tüm `Kritik` ve `Yüksek` bulgular bağımsız olarak yeniden test edildi; üretilemeyenler ayıklandı. |
| **Aşama 5** | A15 Konsolidasyon, tekilleştirme ve ortak kök neden analizi | `03_ANA_HATA_LISTESI.csv/.md`, `04_ORTAK_KOK_NEDENLER.md`, `05_GORSEL_TASARIM_DEGERLENDIRMESI.md` | Tekrar eden bulgular kök neden altında birleştirildi, tüm bulgular şablona %100 uygun. |
| **Aşama 6** | Öncelikli yol haritası ve 1 sayfalık Yönetici Özeti | `06_ONCELIKLI_DUZELTME_YOL_HARITASI.md`, `07_YONETICI_OZETI.md` | İş yükü tahminleri, ilk gün/hafta/ay planı ve yönetici özeti tamamlandı; kaynak kodda sıfır değişiklik olduğu `git status` / dosya zaman damgalarıyla teyit edildi. |
