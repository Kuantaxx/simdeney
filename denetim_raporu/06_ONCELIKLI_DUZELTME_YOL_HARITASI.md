# 06 – ÖNCELİKLİ DÜZELTME YOL HARİTASI

**Toplam Bulgu:** 24 | **Efor Dağılımı:** `S` (Küçük <2sa): **16** · `M` (Orta 2–8sa): **6** · `L` (Büyük 1–3gün): **2**

## Aşama 1 — 1. Gün Acil Müdahaleler (Kritik & Hızlı Kazanım)
- **`BUL-001` (`M`):** `socratic_missions.js:281-340` dinamik YKS soru üreticisinde her aday test için `sim.init` + `t=1,0 s` `sim.update` çalıştırılarak 11 hatalı "Değişmez" cevabının giderilmesi.
- **`BUL-002` (`M`):** `sandbox_lab.js:2375` ısı transferi döngüsünden `b.matKey !== 'ice'` dışlamasının kaldırılıp buz ısınma/erime modelinin eklenmesi.
- **`BUL-005` (`S`):** `math.js:379` `1800 kJ` tavanının kaldırılması ve `FİZ.9.4.3` sürgü üst sınırının kütleye göre ayarlanması.
- **`BUL-006` (`S`):** `FİZ.11.2.9` motor torkuna sabit zaman adımlı (`fixedDt`) veya `rk4Step` entegrasyonunun uygulanması (`< %1` FPS bağımsızlığı).
- **`BUL-007` (`S`):** `projector` temasındaki 15 soluk butonun renk tokenının `--text-secondary` olarak düzeltilmesi.
- **`BUL-012` (`S`):** `app.js:2475` `skillBadge` atamasının `sim.skill` ile düzeltilmesi.

## Aşama 2 — 1. Hafta Müfredat, Ergonomi ve Doğruluk Paketleri
- **`BUL-003` (`M`):** 13 simülasyonun `10.1.4..11.1.7` -> `11.1.1..11.1.10` resmî TYMM kod ve sınıf düzeltmesi + `LEGACY_SIM_CODES` URL yönlendirmesi.
- **`BUL-008` & `BUL-009` (`M+M`):** `44×44 px` dokunmatik hedefler ve telefon dikey/yatay çekmece düzeni.
- **`BUL-010`, `BUL-011`, `BUL-015`, `BUL-016`, `BUL-017`, `BUL-018`, `BUL-019`, `BUL-020` (`S` ağırlıklı):** Göreli Doppler veya sınır notu, ölü barometre `update()` temizliği, `drawAnalogGauge` çakışması, `g=9.81` vs `10` probe uyumu, yerel fontlar ve `prefers-reduced-motion`.

## Aşama 3 — 1. Ay Kapsam Tamamlama ve Mimari Sürdürülebilirlik
- **`BUL-004` (`L`):** 2026–2027’de aktif olan 2018 12. Sınıf Fizik Programının 7 eksik konusu için ek deney modüllerinin üretilmesi.
- **`BUL-014` (`M`):** TYMM sınırlandırmalarını aşan 10 simülasyona `"Zenginleştirme / İleri Model"` rozeti ve kavramsal gizleme seçeneği eklenmesi.
- **`BUL-022` (`L`):** 1.000+ satırlık 29 dev dosyanın (`lab3d_home.js` 5.632 satır vb.) modüllere bölünmesi ve `FİZ.11.1.5` dosyasının `grade11/` altına taşınması.

## Kullanıcıya Sorular (Karar Bekleyen Noktalar)
1. **`BUL-004` (12. Sınıf 2018 Programı):** 2026–2027 öğretim yılında 12. sınıflar hâlâ 2018 müfredatına tabi olduğu için, eksik 7 konu (Kepler, BHH 12, Doppler, Radyoaktivite, Özel Görelilik, Compton/de Broglie, Lazer) için ayrı bir "2018 Müfredatı / AYT Ek Modülleri" sekmesi eklensin mi, yoksa havuz yalnızca 2027–2028 TYMM hedefli mi kalacak?
2. **`BUL-014` (Sınırlandırma Aşımı):** Resmî TYMM’nin "formüle girilmez" dediği 10 simülasyonda matematiksel çıktıların varsayılan olarak gizlenip `"İleri Düzey / Zenginleştirme"` anahtarıyla mı açılmasını tercih edersiniz?
3. **`BUL-016` (`g = 9,81` vs `10`):** ÖSYM/MEB soru alışkanlığı olan `g = 10 m/s²` ile laboratuvar standardı `g = 9,81 m/s²` arasında varsayılan olarak hangisi seçilsin?
