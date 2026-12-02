# 02 – MEB TYMM MÜFREDAT KAPSAMA MATRİSİ VE UYUM DENETİMİ

**Denetim Tarihi:** 02.12.2026 (2026–2027 Eğitim-Öğretim Yılı)  
**Resmî Kaynaklar (Erişim ve Doğrulama: 02.12.2026):**
1. **MEB Talim ve Terbiye Kurulu Başkanlığı (TTKB) 23.05.2024 tarihli ve 20 sayılı Kararı:** *Ortaöğretim Fizik Dersi Öğretim Programı (Hazırlık, 9, 10, 11 ve 12. Sınıflar) – Türkiye Yüzyılı Maarif Modeli (TYMM)* (`https://tymm.meb.gov.tr`, `https://ttkb.meb.gov.tr`). Resmî 104 sayfalık PDF metni indirilerek (`08_DOGRULAMA_KAYITLARI/resmi_tymm_fizik_programi.pdf`) **106 öğrenme çıktısının tamamı** satır satır doğrulanmıştır.
2. **MEB TTKB 2018 Ortaöğretim Fizik Dersi Öğretim Programı (12. Sınıf):** Kademeli geçiş takvimi gereği **2026–2027 yılında 12. sınıflar hâlâ 2018 programına tabidir**; TYMM 12. sınıf programı **2027–2028** eğitim-öğretim yılında yürürlüğe girecektir.

---

## 1. YÜRÜRLÜK DURUMU VE GENEL KAPSAMA ÖZETİ

| Sınıf | 2026–2027 Yürürlükteki Resmî Program | Resmî TYMM Çıktı Sayısı | Havuzdaki Simülasyon Sayısı | Birebir Kod+İçerik Uyumu | Kod/Sınıf Kayması | Kapsam Dışı / Fazla Simülasyon | 2018 Programı Boşlukları (2026–27) |
|---|---|---|---|---|---|---|---|
| **9. Sınıf** | **TYMM (Aktif, 3. Yıl)** | 24 (`FİZ.9.1.1`–`9.4.6`) | 24 (`SIM_001`–`SIM_024`) | **24 / 24 (%100)** | 0 | 0 (ancak 3 simülasyonda düzey aşımı var) | Geçerli değil (TYMM'de) |
| **10. Sınıf** | **TYMM (Aktif, 2. Yıl)** | 22 (`FİZ.10.1.1`–`10.4.7`) | 30 (`SIM_025`–`SIM_054`) | **22 / 22 (%100)** | **6 simülasyon** (`10.1.4..10.1.6-eğik` aslında 11. sınıf!) | **1** (`FİZ.10.3-joule` resmi kod değil) | Geçerli değil (TYMM'de) |
| **11. Sınıf** | **TYMM (Bu Yıl Aktif, 1. Yıl)** | 33 (`FİZ.11.1.1`–`11.3.10`) | 32 (`SIM_055`–`SIM_086`) | **23 / 33** (`11.2.*` ve `11.3.*` tam) | **7 simülasyon** (`11.1.1`–`11.1.7` tamamen yanlış kodlu; resmi `11.1.4`–`11.1.10`!) | 0 (ancak tireli alt kodlar var) | Geçerli değil (TYMM'de) |
| **12. Sınıf (TYMM)** | TYMM Onaylı *(2027–28'de Aktif)* | 27 (`FİZ.12.1.1`–`12.4.8`) | 28 (`SIM_087`–`SIM_114`) | **27 / 27 (%100)** | 0 | **1** (`FİZ.12.4.9` resmi TYMM PDF'inde YOK!) | — |
| **12. Sınıf (2018)** | **2018 Programı (2026–27 Aktif!)** | 6 Ünite (`12.1`–`12.6`) | 2018'e özel ek modül yok | Kısmi | — | — | **7 ana konu eksik** (Kepler, BHH 12, Doppler, Radyoaktivite, Özel Görelilik, Compton/de Broglie, Lazer/Nano) |
| **TOPLAM** | — | **106 Resmî TYMM** | **114 (+2 Özel = 116)** | **96 / 106 Tam** | **13 Simülasyon Kaymalı** | **2 Resmî Olmayan Kod** | **7 Kritik 2018 Boşluğu** |

Ayrıntılı satır bazlı eşleme tablosu **[02_MUFREDAT_KAPSAMA_MATRISI.csv](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/02_MUFREDAT_KAPSAMA_MATRISI.csv)** dosyasındadır (123 satır: 106 resmî TYMM çıktısı + 2 havuz içi türetilmiş kod + 15 adet 2018 12. sınıf alt konu satırı).

---

## 2. KRİTİK 10.1 / 11.1 KOD VE SINIF KAYMASI HARİTASI

Resmî MEB TYMM 2024 PDF'inde (`resmi_tymm_fizik_programi.txt`) **10. Sınıf 1. Ünite (`FİZ.10.1`) yalnızca 3 çıktıdan oluşmaktadır** (`FİZ.10.1.1`, `10.1.2`, `10.1.3`). Serbest düşme ve iki boyutta sabit ivmeli hareket **11. Sınıf 1. Ünite'nin ilk 3 çıktısıdır** (`FİZ.11.1.1`, `11.1.2`, `11.1.3`). Havuzdaki kayma şöyledir:

| Havuzdaki Kod & Başlık | Havuzdaki Sınıf | Gerçek Resmî MEB TYMM Kodu | Resmî TYMM Sınıfı & Öğrenme Çıktısı |
|---|---|---|---|
| `FİZ.10.1.4` Serbest Düşme & `10.1.4-vakum` | 10. Sınıf | **`FİZ.11.1.1`** | **11. Sınıf:** Serbest düşme hareketi yapan cisimlerin ivmesine yönelik tümevarımsal akıl yürütebilme |
| `FİZ.10.1.5` g Ölçümü & `10.1.5-düşey` | 10. Sınıf | **`FİZ.11.1.2`** | **11. Sınıf:** Serbest düşme hareketi ile ilgili kanıt kullanabilme |
| `FİZ.10.1.6` Yatay Atış & `10.1.6-eğik` | 10. Sınıf | **`FİZ.11.1.3`** | **11. Sınıf:** İki boyutta sabit ivmeli hareket *(Resmî not: "Yatay atış" ve "eğik atış" tanımından kaçınılır)* |
| `FİZ.11.1.1` Değiştirilmiş Atwood | 11. Sınıf | **`FİZ.11.1.4`** | **11. Sınıf:** Newton'ın Hareket Yasaları ile ilgili tümevarımsal akıl yürütebilme |
| `FİZ.11.1.2` Eğik Düzlem ve Kuvvet Şeması | 11. Sınıf | **`FİZ.11.1.5`** | **11. Sınıf:** Newton'ın Hareket Yasalarını serbest cisim diyagramını kullanarak yorumlayabilme |
| `FİZ.11.1.3` Statik ve Kinetik Sürtünme | 11. Sınıf | **`FİZ.11.1.6`** | **11. Sınıf:** Statik ve kinetik sürtünme kuvvetlerini karşılaştırabilme |
| `FİZ.11.1.4` Sürtünme ve Temas Alanı | 11. Sınıf | **`FİZ.11.1.7`** | **11. Sınıf:** Sürtünme kuvvetinin matematiksel modeline ilişkin tümevarımsal akıl yürütebilme |
| `FİZ.11.1.5` Düşey Rüzgar Tüneli ve Limit Hız | 11. Sınıf | **`FİZ.11.1.8`** | **11. Sınıf:** Limit hızı etkileyen değişkenler ile ilgili bilimsel çıkarım yapabilme |
| `FİZ.11.1.6` Çembersel Hareket ve İp Kopması | 11. Sınıf | **`FİZ.11.1.9`** | **11. Sınıf:** Düzgün çembersel hareket yapan cisimlerin yörüngeleri ve hız vektörleri hakkında analojik akıl yürütebilme |
| `FİZ.11.1.7` Eğimli Viraj ve Merkezcil Kuvvet | 11. Sınıf | **`FİZ.11.1.10`** | **11. Sınıf:** Düzgün çembersel hareketin değişkenleri arasındaki ilişkilerin matematiksel olarak modellenmesi |

---

## 3. TESPİT EDİLEN MÜFREDAT BULGULARI (`MUF`)

### Bulgu 1
- **ID:** `POOL-MUF-001`
- **Başlık:** 10. ve 11. Sınıf Kuvvet ve Hareket ünitesinde 13 simülasyonun sınıfı ve resmî TYMM kod numaraları sistematik olarak yanlış/kaymış durumda.
- **Simülasyon / Dosya / Satır:** `SIM_028`–`SIM_033` ([src/sims/grade10/kinematics.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade10/kinematics.js#L468), [src/sims/grade10/projectiles.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade10/projectiles.js#L283), [src/sims/grade10/extra_tymm.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade10/extra_tymm.js#L626)), `SIM_055`–`SIM_061` ([src/sims/grade11/dynamics.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade11/dynamics.js), [src/sims/grade11/extra_tymm_a.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade11/extra_tymm_a.js), [src/sims/grade10/projectiles.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade10/projectiles.js#L1142)), [src/sims/index.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/index.js#L13-L29)
- **Kategori:** MUF
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Resmî MEB TYMM 2024 programında 10. sınıf 1. ünite yalnızca 3 çıktıdan (`FİZ.10.1.1–10.1.3`) oluşurken, Serbest Düşme (`FİZ.11.1.1–11.1.2`) ve İki Boyutta Sabit İvmeli Hareket (`FİZ.11.1.3`) 11. sınıftadır. Havuz, serbest düşme ve atışları 10. sınıfa koyup resmî programda var olmayan `FİZ.10.1.4`, `10.1.5`, `10.1.6` kodlarını üretmiş, bunun sonucunda 11. sınıf 1. ünitedeki tüm simülasyon kodlarını 3 numara kaydırarak (`11.1.1`..`11.1.7` yerine gerçek `11.1.4`..`11.1.10`) yanlış etiketlemiştir. Ayrıca `10.1.6` ve `10.1.6-eğik` simülasyonları resmî programdaki `"Yatay atış ve eğik atış şeklinde hareket türü tanımından kaçınılır"` uyarısına aykırı adlandırılmıştır.
- **Kanıt:** `resmi_tymm_fizik_programi.pdf` (Karar 20, 23.05.2024): `FİZ.10.1.4/5/6` için 0 eşleşme; `FİZ.11.1.1` = *"Serbest düşme hareketi yapan cisimlerin ivmesine yönelik..."*, `FİZ.11.1.3` = *"İki boyutta sabit ivmeli hareket..."*, `FİZ.11.1.4` = *"Newton'ın Hareket Yasaları..."*, `FİZ.11.1.10` = *"Düzgün çembersel hareket..."*. Ayrıca `src/sims/grade10/projectiles.js:1142`'de tanımlı `FİZ.11.1.5` (Limit Hız) hâlâ `grade10/` klasörü altında barındırılmaktadır.
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB Ortaöğretim Fizik Dersi Öğretim Programı (TYMM, 2024/20), `FİZ.10.1.1–10.1.3` ve `FİZ.11.1.1–11.1.10`.
- **Öğrenciye etkisi:** Öğretmen ve öğrenciler 2026–2027'de TYMM'ye göre 10. ve 11. sınıf deneylerini ararken yanlış sınıf ve yanlış çıktı koduyla karşılaşır; 10. sınıf öğrencisine henüz işlemediği 11. sınıf serbest düşme/atış konuları açılır.
- **Önerilen düzeltme:** `FİZ.10.1.4..10.1.6-eğik` simülasyonlarını 11. sınıfa (`grade11`) taşıyıp resmi `FİZ.11.1.1`..`11.1.3` kodlarıyla eşleyin (adları "İki Boyutta Sabit İvmeli Hareket (Yatay/Eğik Fırlatma)" olarak yumuşatın); mevcut `FİZ.11.1.1`..`11.1.7` kodlarını resmi `FİZ.11.1.4`..`11.1.10` olarak düzeltin ve eski linklerin bozulmaması için `LEGACY_SIM_CODES` haritasına yönlendirme ekleyin.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A7 (TYMM Müfredat Uzmanı) / A14

### Bulgu 2
- **ID:** `POOL-MUF-002`
- **Başlık:** 2026–2027 yılında hâlâ 2018 programına tabi olan 12. sınıf öğrencileri için 7 temel konu grubunda hiç simülasyon bulunmuyor.
- **Simülasyon / Dosya / Satır:** `grade12` havuzu ([src/sims/grade12/index.js](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade12/index.js))
- **Kategori:** MUF
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** MEB TTKB kademeli geçiş takvimi gereği 12. sınıflar 2027–2028'e kadar **2018 Ortaöğretim Fizik Programı** ile eğitim görmektedir. Ancak havuzun 12. sınıf bölümü yalnızca 2027–2028'de başlayacak olan TYMM 12. sınıf çıktılarına göre kurgulanmıştır; 2018 programındaki **Kütle Çekim & Kepler Kanunları, 12. Sınıf Basit Harmonik Hareket (x/v/a/kuvvet denklemleri), Doppler Olayı, Radyoaktivite (bozunum/yarı ömür), Özel Görelilik (Michelson-Morley, zaman genişlemesi, uzunluk büzülmesi), Compton Saçılması & de Broglie Dalga Boyu, Lazer & Nanoteknoloji** konularının hiçbiri havuzda yoktur.
- **Kanıt:** `01_ENVANTER.csv` (`SIM_087`–`SIM_114`) ve `02_MUFREDAT_KAPSAMA_MATRISI.csv` 2018 12. Sınıf satırları. Ayrıca `index.html:196`'da *"12. sınıf ek deneyleri"* ibaresi ve `school_lab_scene.js`'deki 12. sınıf tabelasında *"Çembersel, Dalga ve Modern Fizik"* yazması da çelişki yaratmaktadır (çünkü çembersel hareket 11. sınıfa konmuştur).
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB 23.05.2024/20 kademeli geçiş takvimi ve 2018 Ortaöğretim Fizik Dersi Öğretim Programı (`12.1`–`12.6`).
- **Öğrenciye etkisi:** 2026–2027 öğretim yılındaki mevcut 12. sınıf öğrencileri ve AYT'ye hazırlananlar ders müfredatlarının neredeyse yarısı için simülasyon bulamaz.
- **Önerilen düzeltme:** 2018 12. sınıf programı için eksik konulara yönelik "2018 Müfredatı / AYT Ek Modülleri" bölümü eklenmesi (en azından Kepler/Kütle Çekimi, BHH 12, Doppler, Radyoaktivite ve Compton/de Broglie simülasyonları) ve 3B laboratuvar tabelalarındaki konu özetlerinin aktif sekmelerle uyumlu hale getirilmesi.
- **Tahmini efor:** L
- **Bulan ajan / Doğrulayan ajan:** A7 (TYMM Müfredat Uzmanı) / A14

### Bulgu 3
- **ID:** `POOL-MUF-003`
- **Başlık:** Resmî MEB TYMM programında bulunmayan `FİZ.12.4.9` ve `FİZ.10.3-joule` kodları resmî çıktı kodu rozetiyle sunuluyor ve "Zenginleştirme" olarak işaretlenmemiş.
- **Simülasyon / Dosya / Satır:** `SIM_047` ([src/sims/grade10/electricity.js:1240](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade10/electricity.js#L1240)), `SIM_114` ([src/sims/grade12/extra_tymm.js:4614](file:///Users/hasanbozkurt/Desktop/sim/src/sims/grade12/extra_tymm.js#L4614))
- **Kategori:** MUF
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Resmî TYMM PDF'inde 12. sınıf 4. ünite `FİZ.12.4.8` ile sona ermektedir; `FİZ.12.4.9` diye bir çıktı kodu yoktur (Büyük Patlama, `FİZ.12.4.6` altında nitel olarak geçer; Hubble yasası ise 2018 programında yer alır). Benzer biçimde `FİZ.10.3-joule` kodu da resmî TYMM 10.3 çıktıları arasında yoktur. Buna rağmen `app.js:2472` (`dom.activeCodePill`) bunları resmi kod rozetleriyle aynı görünümde sergilemektedir.
- **Kanıt:** `resmi_tymm_fizik_programi.txt` araması (`FİZ.12.4.9`: 0 eşleşme, `Hubble`: 0 eşleşme, `FİZ.10.3-joule`: 0 eşleşme).
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB TYMM Fizik Öğretim Programı (2024/20).
- **Öğrenciye etkisi:** Öğrenciler ve öğretmenler türetilmiş/ek içerik kodlarını resmî MEB öğrenme çıktısı sanabilir.
- **Önerilen düzeltme:** Müfredat dışı veya tamamlayıcı simülasyonlara veri modelinde `enrichment: true` / `legacy2018: true` bayrağı ekleyip arayüzde `"Zenginleştirme"` veya `"2018 Ek"` rozetiyle açıkça ayırmak; `FİZ.12.4.9` kodunu `EK.12.HUBBLE` veya `FİZ.12.4.6-ek` biçiminde işaretlemek.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A7 (TYMM Müfredat Uzmanı) / A14

### Bulgu 4
- **ID:** `POOL-MUF-004`
- **Başlık:** 10 simülasyonda resmî TYMM programının açıkça "kaçınılır / girilmez" dediği ileri matematiksel modeller "Zenginleştirme" uyarısı olmadan doğrudan işleniyor.
- **Simülasyon / Dosya / Satır:** `SIM_008` (`FİZ.9.2.4`), `SIM_010` (`FİZ.9.2.6`), `SIM_011` (`FİZ.9.2.7`), `SIM_018` (`FİZ.9.3.7`), `SIM_048` (`FİZ.10.4.1`), `SIM_052` (`FİZ.10.4.5`), `SIM_075` (`FİZ.11.2.13`), `SIM_081` (`FİZ.11.3.6`), `SIM_092` (`FİZ.12.1.6`), `SIM_112` (`FİZ.12.4.7`)
- **Kategori:** MUF
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Resmî MEB TYMM metni şu konularda matematiksel model/hesaplamadan kaçınılmasını açıkça hükme bağlar: `FİZ.9.2.4` (trigonometrik hesaplamalar), `FİZ.9.2.7` (hareket türlerinde matematiksel modeller), `FİZ.9.3.7` (Bernoulli matematiksel modeli), `FİZ.10.4.1` (basit sarkaç periyodu formülü/işlemleri), `FİZ.11.2.13` (transformatör matematiksel işlemleri), `FİZ.11.3.6` (görünür derinlik matematiksel modeli), `FİZ.12.1.6` (açısal momentum matematiksel modeli) ve `FİZ.12.4.7` (atomun kuantum mekaniksel özellikleri, orbital/kuantum sayıları ve matematiksel modeller). Bu simülasyonlar ise ilgili formülleri veya ileri düzey kavramları (ör. 10. sınıf su dalgalarında tam dispersiyon $\omega^2 = gk\tanh(kh)$, 12. sınıfta Schrödinger $| \psi |^2$ ve $(n,l,m)$ kuantum sayıları) "Zenginleştirme / İleri Düzey" etiketi koymadan temel içerik gibi sunmaktadır.
- **Kanıt:** `resmi_tymm_fizik_programi.txt` içinde ilgili kodların Öğrenme-Öğretme Uygulamaları sınırlandırma cümleleri (`kaçınılır`, `girilmez`) ve `sim_signatures.json` metrik çıktıları.
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB TYMM Fizik Öğretim Programı sınırlandırma hükümleri.
- **Öğrenciye etkisi:** Bilişsel düzeyin üzerindeki matematiksel ayrıntı (özellikle 9. sınıfta sikloid/Bernoulli ve 12. sınıfta Schrödinger orbitalleri), temel kavramsal çıkarımı gölgeleyebilir.
- **Önerilen düzeltme:** İleri matematiksel veya kavramsal uzantı içeren simülasyonlara "İleri Düzey / Zenginleştirme" rozeti ve isteğe bağlı "Sayısal Modeli Göster/Gizle" anahtarı eklenmesi.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A7 (TYMM Müfredat Uzmanı) / A14

### Bulgu 5
- **ID:** `POOL-MUF-005`
- **Başlık:** 12. sınıf simülasyonlarının `skill` alanı resmi TYMM FBAB (Fizik Bilimi Alan Becerileri) kodları yerine tutarsız serbest etiketler kullanıyor; ayrıca arayüzde `skillBadge` yanlışlıkla ünite adını basıyor.
- **Simülasyon / Dosya / Satır:** `src/sims/grade12/*.js`, [src/core/app.js:2475](file:///Users/hasanbozkurt/Desktop/sim/src/core/app.js#L2475), [src/sims/index.js:59](file:///Users/hasanbozkurt/Desktop/sim/src/sims/index.js#L59)
- **Kategori:** MUF
- **Önem:** Düşük
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** 9. sınıf simülasyonlarında `FBAB2`, `FBAB9`, `FBAB10`, `FBAB12` gibi resmi TYMM kodları kullanılırken, 12. sınıfta yalnızca `'Modelleme'`, `'Bilimsel Çıkarım'`, `'Veri Analizi'` gibi kodsuz etiketler yer almaktadır. Üstelik `app.js:2475`'te `dom.skillBadge.textContent = sim.theme || ''` yazıldığı için kontrol paneli rozetinde simülasyonun `skill` alanı değil `theme` (ünite adı) görünmekte; `index.js:59` ise `FBAB • ` önekini bilerek kesip atmaktadır.
- **Kanıt:** `01_ENVANTER.csv` `Alan_Becerisi_FBAB` sütunu ve `src/core/app.js:2475`.
- **Doğru bilimsel/müfredat dayanağı:** MEB TYMM Fizik Bilimi Alan Becerileri (`FBAB1`–`FBAB13`).
- **Öğrenciye etkisi:** Öğretmenler hangi simülasyonun hangi FBAB veya Kavramsal Beceri (`KB`) hedefine hizmet ettiğini arayüzden doğrudan izleyemiyor.
- **Önerilen düzeltme:** Tüm simülasyonlarda standart `FBAB<no> • <Beceri Adı>` formatı kullanılması ve kontrol panelinde ünite adıyla birlikte FBAB rozetinin de gösterilmesi.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A7 (TYMM Müfredat Uzmanı) / A14
