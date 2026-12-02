# 03 – ANA HATA LİSTESİ (KONSOLİDE VE DOĞRULANMIŞ)

**Denetim Tarihi:** 02.12.2026 | **Kapsam:** 116 Simülasyon (`SIM_001`–`SIM_116`) + Ortak Çekirdek Motor + Arayüz  
**Toplam Tekil Bulgu Sayısı:** 24  
**Önem Dağılımı:** Kritik: **2** · Yüksek: **7** · Orta: **11** · Düşük: **4**  
**Kategori Dağılımı:** DİL: **2** · ERİŞ: **3** · FİZ: **4** · MUF: **5** · PED: **3** · SAY: **2** · TEK: **2** · UI: **3**

> Tam CSV tablosu: [03_ANA_HATA_LISTESI.csv](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/03_ANA_HATA_LISTESI.csv)

---

## BUL-001 — Sokratik YKS dinamik soru üreticisi sim.init()/sim.update() çağırmadan t=0 anında ölçüm yapıp 11 soruda hatalı doğru yanıt üretiyor

- **Simülasyon / Dosya / Satır:** Havuz Geneli / src/core/socratic_missions.js:281-340 (SIM_010, SIM_026, SIM_027, SIM_031, SIM_046, SIM_070, SIM_089, SIM_097)
- **Kategori:** PED
- **Önem:** Kritik
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Dinamik YKS soru üreticisi (`generateYksQuestionsForSim`), `buildSafeState` üzerinden oluşturduğu durumu `sim.init(st)` ve `sim.update(st, dt)` ile ilerletmeden doğrudan `t=0` başlangıç anında `sim.measure(st)` çağırmaktadır. Bu nedenle hareket/zaman evrimine bağlı büyüklükler (hız, alınan yol, ivmeli ortalama hız, çarpışma sonrası kinetik enerji, motor torku) değişmiyor görünmekte ve doğru cevap yanlışlıkla "Değişmez" olarak işaretlenmektedir.
- **Kanıt:** `src/core/socratic_missions.js:282-323`; `denetim_raporu/08_DOGRULAMA_KAYITLARI/socratic_yks_t0_bug_proof.json` (11 yanlış soru örn.: `FİZ.10.1.2` İvme->Ortalama Hız "Değişmez" vs t=1s gerçek 3.25->4.50 m/s; `FİZ.12.1.3` İlk Hız v₁->Kinetik Enerji "Değişmez" vs t=1s gerçek 5.1->10.6 J; `FİZ.11.2.9` tork 3.217->1.726); `red_team_verified.json` RT09.
- **Doğru bilimsel/müfredat dayanağı:** Kinematikte $\bar{v} = v_0 + \frac{1}{2}at$, dinamikte $E_k = \frac{1}{2}mv^2$ ve elektromanyetizmada $\tau(\theta) = NIAB\sin\theta(t)$ zamana bağlıdır.
- **Öğrenciye etkisi:** Öğrenci doğru fiziksel ilişkiyi ("artar/değişir") seçtiğinde sistem yanlış geri bildirimle cezalandırır ve doğrudan kavram yanılgısı öğretir.
- **Önerilen düzeltme:** Soru üretiminde her aday parametre değeri için izole state kopyası üzerinde `sim.init(st)` çağırıp en az `t=1.0 s` (`60` adım `update`) ilerlettikten sonra `sim.measure(st)` değerlendirin; zamana göre salınan niceliklerde tepe/ortalama değer kıyaslayın.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A8, A12 / A14

## BUL-002 — Serbest Deney Laboratuvarı Sıvılar+Isıl modda buz blokları ısı alışverişinden tamamen dışlanıyor (T=-5 °C sabit kalıyor)

- **Simülasyon / Dosya / Satır:** SIM_115 (SANDBOX-LAB) / src/core/sandbox_lab.js:2375
- **Kategori:** FİZ
- **Önem:** Kritik
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Serbest deney sıvılar modülünde ısı alışverişi döngüsü `if (fl.thermal && b.fSub > 0.05 && b.matKey !== 'ice')` koşuluyla buz bloklarını açıkça atlamaktadır. Bu nedenle 40 °C sıcaklıktaki suya atılan -5 °C buz bloğu hiç ısınmamakta ve erimemektedir.
- **Kanıt:** `src/core/sandbox_lab.js:2375`; `04_ref_physics_verify.py` ve `red_team_verified.json` RT08 (`fluidTemp = 40 °C`, `t = 2.0 s` sonunda `b.tempC = -5.0 °C`, %100 hata).
- **Doğru bilimsel/müfredat dayanağı:** Termodinamiğin Sıfırıncı/Birinci Yasası ve hâl değişimi ($Q = m c_{\text{buz}}\Delta T + m L_e$).
- **Öğrenciye etkisi:** Öğrenci 40 °C sıcak suyun içine buz koyduğunda buzun hiç ısınmadığını ve erimediğini görerek gerçek hayata taban tabana zıt bir gözlem yapar.
- **Önerilen düzeltme:** `b.matKey === 'ice'` durumu için özel dal ekleyip `T < 0` iken $c_{\text{buz}}$, `T = 0` iken gizli erime ısısı $L_e = 334\,\text{kJ/kg}$ ile `melted` oranını ve kütle azalmasını güncelleyin.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A2 / A14

## BUL-003 — 10. ve 11. Sınıf Kuvvet ve Hareket ünitesinde 13 simülasyonun sınıfı ve resmî TYMM kodları sistematik olarak kaydırılmış

- **Simülasyon / Dosya / Satır:** SIM_028..SIM_033, SIM_055..SIM_061 / src/sims/grade10/{kinematics,projectiles,extra_tymm}.js, src/sims/grade11/{dynamics,extra_tymm_a}.js, src/sims/index.js:13-29
- **Kategori:** MUF
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Resmî MEB TYMM 2024 PDF programında 10. Sınıf 1. Ünite yalnızca 3 çıktıdan (`FİZ.10.1.1–10.1.3`) oluşur; Serbest Düşme (`FİZ.11.1.1–11.1.2`) ve İki Boyutta Sabit İvmeli Hareket (`FİZ.11.1.3`) 11. sınıftadır. Havuz, bunları 10. sınıfa koyup resmî olmayan `10.1.4–10.1.6` kodları üretmiş, 11. sınıf 1. ünite kodlarını da 3 numara kaydırmıştır (`11.1.1..11.1.7` yerine gerçek `11.1.4..11.1.10`). Ayrıca `FİZ.10.1.6` ve `10.1.6-eğik` adları resmî `"Yatay atış ve eğik atış şeklinde hareket türü tanımından kaçınılır"` sınırına aykırıdır.
- **Kanıt:** `denetim_raporu/08_DOGRULAMA_KAYITLARI/resmi_tymm_fizik_programi.pdf` (Karar 20, 23.05.2024); `02_MUFREDAT_KAPSAMA_MATRISI.md` POOL-MUF-001; `src/sims/grade10/projectiles.js:1142` (`FİZ.11.1.5` hâlâ `grade10/` klasöründe).
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB Ortaöğretim Fizik Dersi Öğretim Programı (TYMM, 2024/20) `FİZ.10.1.1–10.1.3` ve `FİZ.11.1.1–11.1.10`.
- **Öğrenciye etkisi:** 2026–2027’de 10. sınıf öğrencilerine işlemedikleri 11. sınıf konuları açılır; 11. sınıf öğretmenleri resmi kodla eşleme yapamaz.
- **Önerilen düzeltme:** `10.1.4..10.1.6-eğik` simülasyonlarını 11. sınıfa (`11.1.1–11.1.3`) taşıyıp adını "İki Boyutta Sabit İvmeli Hareket" yapın; `11.1.1..11.1.7` kodlarını resmi `11.1.4..11.1.10` olarak düzeltin ve eski URL’ler için `LEGACY_SIM_CODES` yönlendirmesi ekleyin.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A7 / A14

## BUL-004 — 2026–2027 yılında hâlâ 2018 programına tabi olan 12. sınıf öğrencileri için 7 temel konuda hiç simülasyon bulunmuyor

- **Simülasyon / Dosya / Satır:** grade12 Havuzu / src/sims/grade12/index.js, index.html:196, src/core/school_lab_scene.js
- **Kategori:** MUF
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** MEB TTKB kademeli geçiş takvimine göre 2026–2027 yılında 12. sınıflar hâlâ 2018 Fizik Programını okutmaktadır (TYMM 12. sınıf 2027–28’de başlayacak). Ancak havuzun 12. sınıfı yalnızca TYMM 12 çıktılarını kapsamakta; 2018 programındaki Kütle Çekimi & Kepler, 12. Sınıf BHH, Doppler Olayı, Radyoaktivite, Özel Görelilik, Compton/de Broglie ve Lazer/Nanoteknoloji konularının hiçbiri havuzda yer almamaktadır.
- **Kanıt:** `02_MUFREDAT_KAPSAMA_MATRISI.csv` 2018 12. Sınıf satırları; `index.html:196` ("12. sınıf ek deneyleri" yazısı).
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB 23.05.2024/20 kademeli geçiş takvimi ve 2018 Ortaöğretim Fizik Öğretim Programı (`12.1`–`12.6`).
- **Öğrenciye etkisi:** 2026–2027 öğretim yılındaki 12. sınıf öğrencileri ve AYT adayları müfredatlarının yarısı için simülasyon bulamaz.
- **Önerilen düzeltme:** 2018 12. sınıf programı için "2018 Müfredatı / AYT Ek Modülleri" sekmesi açarak eksik konular için en az 5–7 simülasyon ekleyin ve 3B laboratuvar tabelasını güncel sekmelerle uyumlu hale getirin.
- **Tahmini efor:** L
- **Bulan ajan / Doğrulayan ajan:** A7 / A14

## BUL-005 — Hâl Değişimi ve Isınma Eğrisi simülasyonunda 1800 kJ sert üst sınırı 0,55 kg üzerindeki kütlelerin kaynama/buhar fazına ulaşmasını engelliyor

- **Simülasyon / Dosya / Satır:** SIM_021 (FİZ.9.4.3) / src/core/math.js:379, src/sims/grade9/extra_tymm.js:3087-3088
- **Kategori:** FİZ
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** `solveWaterPhase` içindeki `Math.min(1800, ...)` sınırı ve arayüzdeki `qKJ` sürgüsünün `max: 1800` olması nedeniyle `mass = 1.0 kg` (ve `max: 1.5 kg`) seçildiğinde buzun eriyip kaynamayı tamamlaması için gereken `3054.4 kJ` enerjiye asla ulaşılamamaktadır.
- **Kanıt:** `src/core/math.js:379`; `src/sims/grade9/extra_tymm.js:3087-3088`; `red_team_verified.json` RT03 (`1.0 kg` ve `1800 kJ` maksimum ısıda `T = 100 °C`, `fSteam = 0.445`, buhar faza geçemiyor; `04_ref_physics_verify.py` 3500 kJ testinde `%68.91` sapma).
- **Doğru bilimsel/müfredat dayanağı:** -20 °C’den 100 °C buharlaşma sonuna kadar gereken ısı $Q = m(c_{\text{buz}}\cdot 20 + L_e + c_{\text{su}}\cdot 100 + L_b) \approx 3054.4\,\text{kJ/kg}$.
- **Öğrenciye etkisi:** Öğrenci 1 kg veya 1.5 kg su seçip tüm ısıyı verse bile suyun tamamen buharlaştığını ve gaz fazında sıcaklığın yeniden yükseldiğini gözlemleyemez.
- **Önerilen düzeltme:** `qKJ` üst sınırını kütleye orantılı dinamik hale getirin (veya sabit `5000 kJ` yapıp `Math.min(1800, ...)` sınırlamasını kaldırın).
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A2 / A14

## BUL-006 — Manyetik Alanda Motor Torku simülasyonunda Euler integrasyonu 30 FPS ile 144/240 FPS arasında %3,88–%4,29 tork sapması üretiyor

- **Simülasyon / Dosya / Satır:** SIM_070 (FİZ.11.2.9) / src/sims/grade11/electromagnetism.js:1183-1192
- **Kategori:** SAY
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Motor torku ve açısal hız integrasyonu 4 alt adımlı ileri Euler (`st.omega += alpha * h; st.theta += st.omega * h`) kullandığından kare hızı (`dt`) değiştikçe faz kayması birikmekte ve aynı `t = 1.5 s` anında farklı monitör/cihaz yenileme hızlarında farklı açı ve tork değerleri üretmektedir.
- **Kanıt:** `src/sims/grade11/electromagnetism.js:1183-1192`; `node_deep_audit.json` & `red_team_verified.json` RT05 (`30 FPS -> 1.562 N·m` vs `144 FPS -> 1.625 N·m`, bağıl fark `%3.877`; `240 FPS` ile `%4.29`).
- **Doğru bilimsel/müfredat dayanağı:** Simülasyon motorunda adım büyüklüğünden bağımsız sabit fizik adımı (fixed timestep) veya RK4 integrasyonu kullanılmalıdır (kabul eşiği `< %1`).
- **Öğrenciye etkisi:** 60 Hz okul bilgisayarı ile 120/144 Hz tablet/telefon aynı `t` süresinde farklı anlık tork okur; öğrenci ölçümleri cihazdan cihaza tutarsızlaşır.
- **Önerilen düzeltme:** Güncellemeyi sabit küçük zaman adımlı (`fixedDt = 1/240 s`) akümülatör veya `rk4Step` (mevcut `src/core/math.js` yardımcısı) ile çalıştırın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A6, A3 / A14

## BUL-007 — Projektör (Projector) yüksek kontrast temasında 15 ikincil araç/çekmece metni WCAG 2.1 AA sınırının altında kalıyor (2,57:1)

- **Simülasyon / Dosya / Satır:** Tüm Havuz / css/studio.css:167-187 ve araç çubuğu ikincil metinleri
- **Kategori:** ERİŞ
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Sınıf projeksiyonu için tasarlanan `projector` temasının açık beyaz (`#ffffff`) yüzeyi üzerinde 15 ikincil buton/çekmece öğesi (`Ders planına ekle / çıkar`, `Karekod ve bağlantı`, `Akıllı tahta`, `Çizim kalemi`, `Deney yönergesi`, `Serbest deney`, `Görevler ve testler` vb.) açık gri (`rgb(161, 161, 166)`) renkte kalarak yalnızca `2,57:1` kontrast üretmektedir.
- **Kanıt:** `red_team_verified.json` RT11 (`800 ms` CSS geçişi bekledikten sonra tekrar test edildiğinde `okul-lab: 0`, `midnight: 0`, `projector: 15` düşük kontrast; `fg=rgb(161,161,166)`, `bg=[255,255,255]`, `contrast=2.57 < 4.5`). *(Not: İlk `03_wcag_a11y_audit.mjs` çalıştırmasında `midnight` teması `150 ms` geçiş sırasında yakalandığı için yanlış alarm üretmişti; Red Team ile elendi.)*
- **Doğru bilimsel/müfredat dayanağı:** WCAG 2.1 AA normal metin (`< 18 px` / kalın `< 14 px`) için minimum `4,5:1` kontrast gerektirir.
- **Öğrenciye etkisi:** Aydınlık sınıfta projektör perdesinde "Yüksek Kontrast" teması açıldığında araç çekmecesindeki yazılar silikleşip okunmaz hale gelir.
- **Önerilen düzeltme:** `[data-theme="projector"]` altındaki çekmece ve ikincil buton metin renklerinin tümünü `--text-secondary: #1e293b` veya `#334155` (`> 8:1` kontrast) tokenına bağlayın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A11 / A14

## BUL-008 — Küçük dokunmatik hedefler (< 44×44 px): 58 etkileşimli düğme/kontrol tablet ve akıllı tahta standardını sağlamıyor

- **Simülasyon / Dosya / Satır:** Tüm Havuz / css/studio.css:866-935, 2030-2040 ve index.html üst bar / sol araç rayı
- **Kategori:** ERİŞ
- **Önem:** Yüksek
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Üst araç çubuğundaki ikon düğmeleri (`btnGoHome`, `btnReopenControls` `30×30 px`), görünüm modu düğmeleri (`2B` `33×24 px`, `2B+3B` `53×24 px`, `3B` `33×24 px`), yakınlaştırma düğmeleri (`32×32 px`, `32×26 px`) ve çekmece satırları (`36 px` yükseklik) dâhil 58 etkileşimli kontrol `44×44 px` altındadır.
- **Kanıt:** `wcag_a11y_audit.json` (`smallTouchCount: 58` tüm temalarda; örnek: `view-mode-btn` `33×24`, `btnGoHome` `30×30`, `btnZoomIn` `32×32`, `rail-btn` `h=36`).
- **Doğru bilimsel/müfredat dayanağı:** WCAG 2.2 SC 2.5.8 (Minimum Hedef Boyutu) ve mobil/akıllı tahta dokunma ergonomisi (`>= 44×44 CSS px`).
- **Öğrenciye etkisi:** Öğrenci telefonlarında ve sınıfta kalem/parmakla akıllı tahta kullanımında `2B / 2B+3B / 3B` geçişleri ve zoom düğmelerinde sık yanlış dokunma yaşanır.
- **Önerilen düzeltme:** Özellikle dokunmatik cihazlarda ve `@media (pointer: coarse)` / akıllı tahta modunda min-width/min-height `44×44 px` (en azından `40×40 px` + `::after` genişletilmiş hit alanı) uygulayın.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A11, A9 / A14

## BUL-009 — Dikey telefon (390×844) ve yatay telefon (844×390) görünümlerinde arayüz panelleri sahneyi aşırı kapatıyor veya ekran dışına taşıyor

- **Simülasyon / Dosya / Satır:** Tüm Havuz / css/studio.css responsive kuralları
- **Kategori:** UI
- **Önem:** Yüksek
- **Güven:** Doğrulandı (ekran görüntüsü + DOM ölçümü)
- **Açıklama:** `390×844` dikey telefon görünümünde üst HUD ve alt çubuk simülasyon alanının `%52,3`’ünü (`uiOcclusionRatio = 0.523`) örtmekte ve kontrol paneli `y = 874 px` konumunda ekranın altında kalmaktadır. `844×390` yatay telefon görünümünde ise kontrol paneli sağda `x = 850` ile görünüm alanı dışına taşmakta ve alt parametre çipleri kesilmektedir.
- **Kanıt:** `headless_browser_audit.json` `responsiveResults` (`phone_portrait_390x844`: `uiOcclusionRatio=0.523, ctrlRect.y=874`), `RESP_phone_portrait_390x844.png`, `RESP_phone_landscape_844x390.png`.
- **Doğru bilimsel/müfredat dayanağı:** Hedef cihaz listesi (`öğrenci telefonu, tablet`) üzerinde deney alanının en az `%65–70` oranında engelsiz görünür olması gerekir.
- **Öğrenciye etkisi:** Öğrenciler telefonlarında deneyi izlerken kontrolleri bulmak için aşağı kaydırmak zorunda kalır, yatay modda ise parametrelere hiç erişemez.
- **Önerilen düzeltme:** `<= 640 px` dikey ve `max-height: 460 px` yatay mobil görünümlerde kontrol panelini açılır/kapanır alt/yan çekmeceye (collapsed by default) taşıyın ve HUD’u tek satır kompakt şeride indirin.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A9, A12 / A14

## BUL-010 — Büyük Patlama ve Hubble Yasası simülasyonunda klasik Doppler z=v/c formülü sürgü üst sınırında %5,25 hata üretiyor

- **Simülasyon / Dosya / Satır:** SIM_114 (FİZ.12.4.9) / src/sims/grade12/extra_tymm.js:4656-4660
- **Kategori:** FİZ
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Simülasyon kozmolojik/göreli hızlarda klasik Doppler yaklaşımını (`z = v / c`) kullanmaktadır. Sürgülerin maksimum ayarlarında (`d = 400 Mpc`, `H₀ = 75 km/s/Mpc`) durgunlaşma hızı `v = 30.000 km/s ≈ 0,10 c` olmakta; klasik formül `z = 0,1001` verirken özel göreli Doppler formülü $\sqrt{(1+\beta)/(1-\beta)}-1 = 0,1056$ değerini üretmektedir (`%5,25` bağıl fark, kabul eşiği `%1` üstünde). Yüksek mesafelere (`d = 3500 Mpc`) çıkıldığında hata `%62`’ye ulaşır.
- **Kanıt:** `src/sims/grade12/extra_tymm.js:4656-4660`; `red_team_verified.json` RT07 (`relErrAtSliderMaxPct: 5.25%`); `ref_physics_verify_results.json`.
- **Doğru bilimsel/müfredat dayanağı:** Işık hızının önemli kesirlerinde ($v \ge 0,03c$) göreli Doppler formülü $1 + z = \sqrt{(1+\beta)/(1-\beta)}$ geçerlidir; düşük hızlı doğrusal Hubble yaklaşımı ($z \approx H_0 d / c$) sınır koşulu olarak belirtilmelidir.
- **Öğrenciye etkisi:** Öğrenci `v = 0,10 c` gibi yüksek bir hızda dahi klasik formülün her mesafede tam geçerli olduğunu zannedebilir.
- **Önerilen düzeltme:** Ya $1+z = \sqrt{(1+\beta)/(1-\beta)}$ kullanın ya da `boundary` metninde "Yalnızca düşük hız yaklaşımı ($v \ll c$, $z \approx v/c$) kullanılmıştır" notunu açıkça vurgulayın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A5 / A14

## BUL-011 — Açık Hava Basıncı ve Barometre (FİZ.9.3.4) simülasyonunda kopyala-yapıştır kaynaklı ölü update() metodu ve 75,9 cm cıva yuvarlama/yoğunluk farkı

- **Simülasyon / Dosya / Satır:** SIM_015 (FİZ.9.3.4) / src/sims/grade9/fluids.js:740-745 ve src/core/math.js:267
- **Kategori:** FİZ
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** 1) `FİZ.9.3.4` içindeki `update(state, dt)` fonksiyonu `FİZ.9.3.5` Arşimet simülasyonundan kopyalanmış var olmayan `state.suspendMode === 'free'` kontrolünü içermekte ve hiçbir iş yapmamaktadır. 2) Deniz seviyesinde (`0 m`) Torricelli cıva yüksekliği `rho_hg = 13600 kg/m³` ve `g = 9.81 m/s²` sebebiyle `75,9 cm` çıkmaktadır; standart MEB ders kitabı `76 cm` değeriyle `0,1 cm` fark oluşmakta ve nedeni açıklanmamaktadır.
- **Kanıt:** `src/sims/grade9/fluids.js:740-745`; `src/core/math.js:267`; `red_team_verified.json` RT02; `ref_physics_verify_results.json` (`observed: 75.9 cm`).
- **Doğru bilimsel/müfredat dayanağı:** $1\,\text{atm} = 101\,325\,\text{Pa}$, gerçek cıva yoğunluğu `13 595,1 kg/m³` ($0\,^\circ\text{C}$) ve $g = 9,80665\,\text{m/s}^2$ ile `76,00 cm` olur.
- **Öğrenciye etkisi:** Ölü `update()` kodu bakım karmaşası yaratır; `75,9 cm` çıktısı ise ders kitabından "76 cm" bekleyen 9. sınıf öğrencisinde kafa karışıklığına yol açabilir.
- **Önerilen düzeltme:** `FİZ.9.3.4` ölü `update()` bloğunu kaldırın (veya cıva sütununda yumuşak yerleşme animasyonu ekleyin) ve `0 °C` cıva yoğunluğu `13 595 kg/m³` / standart yerçekimi açıklamasını `boundary` içine yazın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A1, A6 / A14

## BUL-012 — Arayüz kontrol başlığındaki skillBadge yanlışlıkla sim.skill yerine sim.theme (ünite adını) yazdırıyor

- **Simülasyon / Dosya / Satır:** Tüm Havuz / src/core/app.js:2475 ve src/sims/index.js:59
- **Kategori:** MUF
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** `src/core/app.js:2475` satırında `dom.skillBadge.textContent = sim.theme || '';` ataması yapılmıştır. Ayrıca `src/sims/index.js:59` `FBAB • ` önekini bilerek kesmektedir. Sonuç olarak arayüzdeki beceri rozetinde TYMM alan becerisi (`FBAB`) yerine ünite adı görüntülenmektedir.
- **Kanıt:** `src/core/app.js:2475`; `src/sims/index.js:59`; `red_team_verified.json` RT01; `UI_guide_modal_sample.png`.
- **Doğru bilimsel/müfredat dayanağı:** MEB TYMM Fizik Alan Becerileri (`FBAB1–FBAB13`) şeffaf biçimde etiketlenmelidir.
- **Öğrenciye etkisi:** Öğretmen ve öğrenciler deneyin hedeflediği TYMM bilimsel süreç becerisini arayüzden izleyemez.
- **Önerilen düzeltme:** Kontrol paneli rozetinde hem ünite adını hem de `sim.skill` alanını (FBAB koduyla birlikte) ayrı iki rozet olarak gösterin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A7, A9 / A14

## BUL-013 — Resmî TYMM programında yer almayan FİZ.12.4.9 ve FİZ.10.3-joule kodları "Zenginleştirme" rozeti olmadan resmî kod gibi sunuluyor

- **Simülasyon / Dosya / Satır:** SIM_047 (FİZ.10.3-joule) ve SIM_114 (FİZ.12.4.9) / src/sims/grade10/electricity.js:1240, src/sims/grade12/extra_tymm.js:4614
- **Kategori:** MUF
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Resmî MEB TYMM 2024 PDF’inde `FİZ.12.4.9` ve `FİZ.10.3-joule` öğrenme çıktıları yer almamaktadır. Ancak arayüzde diğer resmî kodlarla aynı kod rozeti altında sunulmaktadırlar.
- **Kanıt:** `02_MUFREDAT_KAPSAMA_MATRISI.md` POOL-MUF-003; `resmi_tymm_fizik_programi.txt` araması (`0` eşleşme).
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB TYMM Fizik Öğretim Programı (2024/20).
- **Öğrenciye etkisi:** Öğretmenler müfredat dışı/tamamlayıcı deneyleri resmî zorunlu kazanım sanabilir.
- **Önerilen düzeltme:** `enrichment: true` bayrağı ekleyerek arayüz rozetinde `"Zenginleştirme / Ek"` etiketi gösterin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A7 / A14

## BUL-014 — 10 simülasyonda TYMM programının "kaçınılır / girilmez" dediği ileri matematiksel modeller "Zenginleştirme" uyarısı olmadan gösteriliyor

- **Simülasyon / Dosya / Satır:** SIM_008, SIM_010, SIM_011, SIM_018, SIM_048, SIM_052, SIM_075, SIM_081, SIM_092, SIM_112
- **Kategori:** MUF
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** TYMM sınırlandırma hükümleri 9. sınıfta trigonometri ve Bernoulli formülünü, 10. sınıfta basit sarkaç periyodu formülünü ve dispersiyonu, 11. sınıfta transformatör işlemlerini ve görünür derinlik formülünü, 12. sınıfta açısal momentum matematiği ile Schrödinger orbitallerini kapsam dışı tutar; buna karşın bu 10 simülasyon formül/sayısal model sunarken düzey uyarısı vermemektedir.
- **Kanıt:** `02_MUFREDAT_KAPSAMA_MATRISI.md` POOL-MUF-004; `resmi_tymm_fizik_programi.txt` ilgili sınırlandırma hükümleri.
- **Doğru bilimsel/müfredat dayanağı:** MEB TTKB TYMM Fizik Öğretim Programı Öğrenme-Öğretme Uygulamaları sınırlandırma maddeleri.
- **Öğrenciye etkisi:** Sınıf düzeyi üstü matematiksel ayrıntı, hedeflenen kavramsal keşfin önüne geçebilir.
- **Önerilen düzeltme:** Bu simülasyonlara `"Zenginleştirme / İleri Model"` etiketi ve isteğe bağlı "Formül / Sayısal Değerleri Gizle" kavramsal mod anahtarı ekleyin.
- **Tahmini efor:** M
- **Bulan ajan / Doğrulayan ajan:** A7, A8 / A14

## BUL-015 — Ortak 2B analog gösterge (drawAnalogGauge) başlık metni ibre yolunun tam ortasında çizildiği için 25 simülasyonda görsel çakışma oluşuyor

- **Simülasyon / Dosya / Satır:** src/core/canvas2d.js:2113 (SIM_001, SIM_015, SIM_018, SIM_069, SIM_092 vb. 25 simülasyon)
- **Kategori:** UI
- **Önem:** Orta
- **Güven:** Doğrulandı (ekran görüntüsü + kod)
- **Açıklama:** `LabCanvas2D.drawAnalogGauge` içindeki başlık `drawRichText(ctx, label, p.x, p.y - r * 0.16, ...)` koordinatında çizilmektedir; ibre de `p.y + r * 0.18` noktasından `p.y + sin(nAng) * r * 0.76` ucuna uzandığı için ibre tam metnin üzerinden geçmektedir.
- **Kanıt:** `src/core/canvas2d.js:2094-2113`; `SIM_001_2d.png` ("Güç" yazısı ibre ve çizgilerle çakışıyor), `SIM_069_2d.png` ("Akım", "Kuvvet" yazıları ibreyle çakışıyor).
- **Doğru bilimsel/müfredat dayanağı:** Bilimsel gösterge tasarımlarında etiket, ibre süpürme alanının altında veya kadran çerçevesinin üst/altında çakışmasız konumlandırılır.
- **Öğrenciye etkisi:** Özellikle küçük kadranlı simülasyonlarda ("Güç", "Akım", "P_sıvı") başlık okunurluğu düşer.
- **Önerilen düzeltme:** `drawAnalogGauge` içinde başlığı ibre pivotunun hemen üstü yerine alt değer satırının altına (`p.y + r * 0.78`) veya kadran dışındaki rozet kutusuna taşıyın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A9 / A14

## BUL-016 — 5 simülasyonun "Önce Tahmin Et" (probe) sorusu g = 10 m/s² varsayarken simülasyon g = 9,81 m/s² ile çalışıyor ve kullanıcıya g seçimi sunulmuyor

- **Simülasyon / Dosya / Satır:** SIM_035 (FİZ.10.2.2), SIM_037 (FİZ.10.2.4), SIM_057 (FİZ.11.1.3), SIM_088 (FİZ.12.1.2), SIM_096 (FİZ.12.2.4)
- **Kategori:** PED
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** Bu 5 simülasyonda yerçekimi ivmesi kontrolü yoktur ve arkadaki fizik motoru `CONST.g = 9.81 m/s²` kullanmaktadır (`SIM_035_2d.png`’de 500 kg yük 4,91 kN ve 98,1 kJ ölçülüyor). Buna rağmen `probe` sorusu öğrenciden `g = 10 m/s²` ile hesap yapmasını istemektedir (`5,0 kN`, `100 kJ`).
- **Kanıt:** `deep_sim_probe_audit.json` `gConstantMismatch`; `SIM_035_2d.png` (`98.1 kJ`, `9.81 s` vs probe `10 s`).
- **Doğru bilimsel/müfredat dayanağı:** Simülasyon ile ölçme-değerlendirme sorusundaki fiziksel sabitler tutarlı olmalı veya `g` parametresi seçilebilir olmalıdır.
- **Öğrenciye etkisi:** Öğrenci tahmin sorusunda `10 s` bulup simülasyonu açtığında `9,81 s` görerek çelişki yaşar.
- **Önerilen düzeltme:** Bu 5 simülasyona `g` kontrolü (`9,81` / `10,0`) ekleyin veya `probe` açıklamasında neden ~%2 fark oluştuğunu ("soru kolaylığı için g≈10, laboratuvarda g=9,81 kullanılmıştır") açıkça belirtin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A8, A1 / A14

## BUL-017 — Çevrimdışı PWA vaadine rağmen index.html dış Google Fonts CDN bağlantıları barındırıyor

- **Simülasyon / Dosya / Satır:** Tüm Havuz / index.html:10-12
- **Kategori:** TEK
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** `index.html` 10–12. satırlarda `https://fonts.googleapis.com` ve `https://fonts.gstatic.com` bağlantıları bulunmaktadır. İnterneti olmayan veya MEB Fatih ağı filtreli okul bilgisayarlarında/akıllı tahtalarda ilk açılışta tarayıcı ağ beklemesi ve font düşüşü oluşabilir.
- **Kanıt:** `index.html:10-12`; `static_and_lang_audit.json` `external_urls` (ek olarak `grade11/extra_tymm_a.js:185-186` referans URL’leri yalnızca yorum/kaynak metni içinde yer almaktadır).
- **Doğru bilimsel/müfredat dayanağı:** Çevrimdışı PWA (`sw.js`) ve okul içi yerel paket tüm çalışma zamanı varlıklarını yerelde barındırmalıdır.
- **Öğrenciye etkisi:** İnternetsiz ortamda fontlar sistem varsayılanına düşer ve ölçüm metin genişlikleri değişebilir.
- **Önerilen düzeltme:** `JetBrains Mono` ve `Outfit` `.woff2` dosyalarını `vendor/fonts/` içine yerelleştirip `sw.js` önbellek listesine ekleyin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A12 / A14

## BUL-018 — 2B ve 3B tuval/WebGL animasyonlarında prefers-reduced-motion JavaScript düzeyinde dikkate alınmıyor

- **Simülasyon / Dosya / Satır:** Tüm Havuz / src/core/engine3d.js, src/core/canvas2d.js, src/core/app.js
- **Kategori:** ERİŞ
- **Önem:** Orta
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** `css/studio.css` içinde 2 adet `@media (prefers-reduced-motion: reduce)` kuralı bulunmasına karşın JS/Canvas/3B katmanında hiç (`0`) kontrol yoktur. Hareket hassasiyeti olan kullanıcı için otomatik dönen 3B sahne, akım parçacıkları ve giriş animasyonları sürmektedir.
- **Kanıt:** `wcag_a11y_audit.json` `reducedMotionCheck: { cssOccurrences: 2, jsOccurrences: 0 }`.
- **Doğru bilimsel/müfredat dayanağı:** WCAG 2.1 SC 2.2.2 (Pause, Stop, Hide) ve SC 2.3.3 (Animation from Interactions).
- **Öğrenciye etkisi:** Vestibüler/hareket hassasiyeti olan kullanıcılar sürekli dönen kamera ve parçacıklardan rahatsız olabilir.
- **Önerilen düzeltme:** `window.matchMedia('(prefers-reduced-motion: reduce)')` okunarak 3B otomatik kamera döndürmeyi, dekoratif parçacık akışını ve 3B giriş geçişini varsayılan olarak duraklatın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A11 / A14

## BUL-019 — Serbest Deney Mekanik modülünde 2. sıra/RK4 yerine ileri Euler integrasyonu kullanılıyor ve Isı modülünde su öz ısısı 4186 vs 4184 J/(kg·K) farklı

- **Simülasyon / Dosya / Satır:** SIM_115 (SANDBOX-LAB) / src/core/sandbox_lab.js (stepMechanics) ve src/core/sandbox_heat.js (WATER_C = 4186 vs math.js CONST.c_water = 4184)
- **Kategori:** SAY
- **Önem:** Orta
- **Güven:** Doğrulandı (kaynak kod)
- **Açıklama:** Müfredat simülasyonları `rk4Step` ve `CONST.c_water = 4184` kullanırken, Serbest Deney Laboratuvarı mekanik çözücüsü basit ileri Euler (`vx += ax*dt; x += vx*dt`) ve `sandbox_heat.js` `WATER_C = 4186 J/(kg·K)` kullanmaktadır. Yaylı/yörüngeli çoklu cisim senaryolarında Euler uzun sürede enerji sürüklenmesi üretir; iki modül arasındaki öz ısı farkı da `%0,048` küçük tutarsızlık doğurur.
- **Kanıt:** `src/core/sandbox_lab.js` (`stepMechanics`), `src/core/sandbox_heat.js` (`WATER_C = 4186`), `src/core/math.js` (`CONST.c_water = 4184`).
- **Doğru bilimsel/müfredat dayanağı:** Korunumlu sistemlerde semplektik Euler / Velocity Verlet veya RK4 enerji korur; sabitler tek bir `CONST` kaynağından gelmelidir.
- **Öğrenciye etkisi:** Serbest mekanikte uzun süreli salınımlarda genlik yavaşça artabilir/kayabilir.
- **Önerilen düzeltme:** `sandbox_heat.js` içinde `CONST.c_water` içe aktarın ve `stepMechanics` kuvvet güncellemesini Velocity Verlet / semplektik Euler’e geçirin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A6, A2 / A14

## BUL-020 — FİZ.11.2.8 (Akım Geçen Tele Manyetik Kuvvet) simülasyonunda ölçüm kartı +2,40 N gösterirken canlı grafik eğrisi -2,40 N negatif tarafta çiziliyor

- **Simülasyon / Dosya / Satır:** SIM_069 (FİZ.11.2.8) / src/sims/grade11/extra_tymm_a.js:1809-1833
- **Kategori:** PED
- **Önem:** Orta
- **Güven:** Doğrulandı (ekran görüntüsü + kod)
- **Açıklama:** Üst ölçüm kartı ve 3B pano kuvvet büyüklüğünü `+2,40 N` ve yönü ayrı metinle ("Sayfadan İçe ⊗") gösterirken, sağdaki canlı grafik ve veri tablosu `signedForce = -B*I*L*sin(θ)` işaretiyle `-2,40 N` çizmektedir; eksen adında negatif işaretin sayfa içi yönü temsil ettiğine dair açıklama yoktur.
- **Kanıt:** `src/sims/grade11/extra_tymm_a.js:1809-1833`; `SIM_069_3d.png` ve `SIM_069_2d.png`.
- **Doğru bilimsel/müfredat dayanağı:** Grafik ekseni ve ölçüm göstergesi işaret/büyüklük konvansiyonu bakımından tutarlı ve açık etiketli olmalıdır.
- **Öğrenciye etkisi:** Öğrenci üstte `2,40 N` okuyup grafikte `-2,4` gördüğünde kuvvetin yönünü mü yoksa büyüklüğünü mü okuduğunu karıştırabilir.
- **Önerilen düzeltme:** Grafik eksen başlığını `İşaretli Kuvvet F_z (N) [+Dışa / −İçe]` olarak güncelleyin veya grafikte de büyüklüğü (`|F|`) çizip yön bilgisini açıklama etiketinde verin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A3, A8 / A14

## BUL-021 — Kuantum Elektron Bulutu 3B sahnesinde cam readout metni sağ çerçeveye taşıyor ve seçim kutusunda "2p_z" ham alt çizgiyle görünüyor

- **Simülasyon / Dosya / Satır:** SIM_112 (FİZ.12.4.7) / src/sims/grade12/modern.js:1447-1465, 1678, 1697
- **Kategori:** UI
- **Önem:** Düşük
- **Güven:** Doğrulandı (ekran görüntüsü)
- **Açıklama:** 3B sahnedeki `addInstrumentDisplay(..., 2.08, 0.55)` içinde `"Elektron olasılık yoğunluğu"` (`40 px`) yazısı sağ kenar çerçevesine değip taşmaktadır. Ayrıca sağ paneldeki `<select>` seçeneklerinde `2p_z`, `3d_z²`, `3d_xy` ham alt çizgi ile görünmektedir.
- **Kanıt:** `SIM_112_3d.png` ekran görüntüsü ve `src/sims/grade12/modern.js:1678, 1696-1697`.
- **Doğru bilimsel/müfredat dayanağı:** HTML `<select>` öğelerinde alt simge doğrudan Unicode karakter (`₂`) veya düz metin (`2pz`, `3dz²`) ile temiz yazılmalıdır.
- **Öğrenciye etkisi:** Görsel cila kusuru oluşturur.
- **Önerilen düzeltme:** 3B pano genişliğini `2.08`’den `2.35`’e çıkarın (veya fontu `34 px` yapın) ve seçim kutusunda alt çizgileri temizleyin (`2pz`, `3dz²`, `3dxy`).
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A9, A13 / A14

## BUL-022 — 29 kaynak dosya 1.000 satırın üzerinde monolitik yapıda (en büyüğü lab3d_home.js: 5.632 satır) ve FİZ.11.1.5 dosyası grade10 klasöründe

- **Simülasyon / Dosya / Satır:** Mimari Geneli / src/core/lab3d_home.js (5632), school_lab_scene.js (5117), sandbox_lab.js (5103), app.js (4095), src/sims/grade10/projectiles.js:1142
- **Kategori:** TEK
- **Önem:** Düşük
- **Güven:** Doğrulandı (statik analiz)
- **Açıklama:** 29 JS dosyası 1.000 satır eşiğini aşmaktadır. Ayrıca `FİZ.11.1.5` simülasyonu fiziksel olarak `src/sims/grade10/projectiles.js` içinde tanımlanmış, 3B rig kaydı ise `rigs3d_registry.js` içinde özel istisna ile `g10`’a yönlendirilmiştir.
- **Kanıt:** `static_and_lang_audit.json` `file_sizes` (29 dosya `>1000` satır); `src/core/rigs3d_registry.js`.
- **Doğru bilimsel/müfredat dayanağı:** Modüler bakım kolaylığı için domain dosyaları ayrıştırılmalı ve sınıf modülleri kendi dizinlerinde tutulmalıdır.
- **Öğrenciye etkisi:** Çalışma zamanını bozmaz ancak yeni hata düzeltmelerini ve incelemeyi zorlaştırır.
- **Önerilen düzeltme:** Düzeltme fazında büyük monolitleri alt modüllere ayırın ve `FİZ.11.1.5`’i `grade11/` klasörüne taşıyın.
- **Tahmini efor:** L
- **Bulan ajan / Doğrulayan ajan:** A12 / A14

## BUL-023 — Proton durgun kütlesinde 3 ondalık gösterim (938,300 vs gerçek 938,272 MeV/c²) ve 2 simülasyonda ayrık sayım metriklerinde eksik/null birim

- **Simülasyon / Dosya / Satır:** SIM_111 (FİZ.12.4.6), SIM_068 (FİZ.11.2.7), SIM_083 (FİZ.11.3.8)
- **Kategori:** DİL
- **Önem:** Düşük
- **Güven:** Doğrulandı (yeniden üretildi)
- **Açıklama:** 1) `FİZ.12.4.6` Standart Model tablosunda proton kütlesi `938.300 MeV/c²` (üç ondalıklı yuvarlanmamış sıfırlarla `938.3`’ün padding’i) gösterilmekte olup gerçek CODATA 2022 değeri `938.272 MeV/c²` ile anlamlı rakam yanılsaması yaratmaktadır. 2) `FİZ.11.2.7` ve `FİZ.11.3.8` bazı metriklerde `unit` alanı `undefined/null` bırakılmıştır.
- **Kanıt:** `ref_physics_verify_results.json` (`FİZ.12.4.6`); `deep_sim_probe_audit.json` `metricUnitIssues` (`SIM_068`, `SIM_083`).
- **Doğru bilimsel/müfredat dayanağı:** Bilimsel anlamlı rakam kuralları ve tutarlı birim/adet gösterimi.
- **Öğrenciye etkisi:** Öğrenci 938,300 değerini 6 anlamlı basamaklı kesin değer sanabilir.
- **Önerilen düzeltme:** Proton kütlesini `938,27 MeV/c²` (veya `938,3 MeV/c²`) biçiminde yazın; sayım metriklerine `unit: 'adet'` veya `''` ekleyin.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A13, A5 / A14

## BUL-024 — 12.4.7 ve diğer simülasyonlarda metin içi/kontrol birimlerinde küçük Türkçe yazım & okunurluk pürüzleri (Arşimet 1600 yazısı üstünde ok çakışması)

- **Simülasyon / Dosya / Satır:** SIM_016 (FİZ.9.3.5) / src/sims/grade9/fluids.js ve grade9..12 alt yazım detayları
- **Kategori:** DİL
- **Önem:** Düşük
- **Güven:** Doğrulandı (ekran görüntüsü)
- **Açıklama:** `SIM_016_2d.png` Arşimet deneyinde batık bloğun üzerindeki `"1600"` özkütle yazısının üzerinden `G` vektör oku ve `N` etiketi geçmektedir. Ayrıca bazı simülasyonlarda `dev/dk` yerine SI uyumlu `dev/dak` veya açıklayıcı parantez tercih edilebilir.
- **Kanıt:** `SIM_016_2d.png` ekran görüntüsü; `static_and_lang_audit.json` `dev/dk` satırları.
- **Doğru bilimsel/müfredat dayanağı:** TDK/MEB gösterim standardı ve 2B sahnede metin-ok çakışmasızlığı.
- **Öğrenciye etkisi:** Küçük okunurluk kusuru oluşturur.
- **Önerilen düzeltme:** Arşimet bloğunda özkütle metnini bloğun sağ üst köşesine kaydırın (`x + w*0.28`) ve `dev/dk` için standart kısaltma birliği sağlayın.
- **Tahmini efor:** S
- **Bulan ajan / Doğrulayan ajan:** A13, A9 / A14
