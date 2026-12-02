# AŞAMA 4 – KARŞIT DENETÇİ (RED TEAM / BAĞIMSIZ DOĞRULAMA) KAYDI

**Denetçi Rolü:** A14 (Karşıt Denetçi)  
**Tarih:** 02.12.2026  
**Doğrulama Betikleri:** [10_red_team_verify.mjs](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/08_DOGRULAMA_KAYITLARI/10_red_team_verify.mjs), [08_all_116_deep_audit.mjs](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/08_DOGRULAMA_KAYITLARI/08_all_116_deep_audit.mjs), [09_cdp_telemetry.mjs](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/08_DOGRULAMA_KAYITLARI/09_cdp_telemetry.mjs)  
**Kayıt JSON:** [red_team_verified.json](file:///Users/hasanbozkurt/Desktop/sim/denetim_raporu/08_DOGRULAMA_KAYITLARI/red_team_verified.json)

## 1. Elenen Yanlış Alarmlar (False Positives)

| İlk Şüphe | A14 Yeniden Test Yöntemi | Sonuç | Karar |
|---|---|---|---|
| **`midnight` temasının 7 öğede düşük kontrast verdiği (`wcag_a11y_audit.json`)** | Tema değiştikten sonra `150 ms` değil `800 ms` CSS transition tamamlanması beklenerek `RT11` çalıştırıldı | `okul-lab: 0`, `midnight: 0` düşük kontrast öğesi | **ELENDİ (Yanlış Alarm — CSS geçiş zamanlaması hatası)** |
| **`FİZ.12.4.7` `2s` orbitalinde `%80,9` yarıçap hatası (`ref_physics_verify_results.json`)** | `modern.js:66-71` ve kullanıcı arayüzü seçenekleri incelendi (`RT06`) | Simülasyonda `2s` seçeneği YOK (`["1s","2pz","3dz2","3dxy"]`); `2s` geçilince `1s` fallback’e düşmüş. Tüm mevcut $l=n-1$ orbitallerde $r_{\max}=n^2 a_0$ tam doğru | **ELENDİ (Yanlış Alarm — Geçersiz test girdisi)** |
| **`FİZ.10.4.1` Basit sarkaçta `%6,7` büyük açı periyot hatası** | Gerçek UI slider aralığı `[3°, 15°]` AGM formülü ile test edildi (`RT04`) | Maksimum slider açısı `15°` iken hata yalnızca `%0,43` (`< %1` eşiği). `%6,7` yalnızca URL/kod ile `60°` zorlanırsa oluşuyor | **ELENDİ (Normal UI aralığında < %1)** |
| **5 kontrolün "ölü kontrol" olduğu (`node_deep_audit.json`)** | Tüm modül içi yardımcı fonksiyonlar ve `math.js` `grep` + runtime ile kontrol edildi (`RT10`) | `beamTeV/radarKm/shieldCm` (`extra_tymm.js:48`), `ground` (`extra_tymm.js:30`), `muS` (`math.js:221`) aktif kullanılıyor; havuzda **0 ölü kontrol** | **ELENDİ (Yanlış Alarm)** |
| **`Newton`, `Pascal`, `.sb-sec-title`, `Kelvin` Türkçe birim uyarıları (`static_and_lang_audit.json`)** | Bağlam metni incelendi | Bilim insanı özel adları (`Newton`, `Pascal`) ve CSS sınıf adı (`.sb-sec-title`) regex tarafından yakalanmış | **ELENDİ (Regex Yanlış Alarmı)** |

## 2. Bağımsız Yeniden Üretimle Doğrulanan Kritik/Yüksek/Orta Bulgular

- **`BUL-001` (`RT09`):** `socratic_missions.js:281-340` içinde `sim.init` / `sim.update` çağrılmadığı doğrulandı; `t=0` anında ölçülen **11 dinamik YKS sorusu** `t=1 s` gerçek fiziksel değerleriyle çelişiyor.
- **`BUL-002` (`RT08`):** `sandbox_lab.js:2375` `b.matKey !== 'ice'` filtresi `40 °C` su + `-5 °C` buz senaryosunda yeniden üretildi; 2 s sonunda buz `-5,0 °C` kaldı.
- **`BUL-003` & `BUL-004` (`MUF`):** MEB TTKB resmi 2024/20 PDF (`resmi_tymm_fizik_programi.pdf`, 106 çıktı) ile satır satır eşleştirilerek `10.1/11.1` 13 simülasyon kayması ve 2018 12. sınıf 7 konu boşluğu doğrulandı.
- **`BUL-005` (`RT03`):** `math.js:379` `Math.min(1800, ...)` ve `qKJ` max=1800 sınırında `1,0 kg` su `T = 100 °C`, `fSteam = 0,445` değerinde takılı kaldı (kaynama için `3054,4 kJ` gerekiyor).
- **`BUL-006` (`RT05`):** `FİZ.11.2.9` `30 FPS -> 1,562 N·m`, `144 FPS -> 1,625 N·m` (`%3,877` sapma) bağımsız Node koşusuyla doğrulandı (diğer 113 simülasyonda 30 vs 144 FPS sapması `< %1`).
- **`BUL-007` (`RT11`):** `projector` teması `800 ms` CSS geçişi tamamlandıktan sonra bile **15 öğede `2,57:1` kontrast** (`rgb(161,161,166)` / `#ffffff`) verdi.
- **`BUL-010` (`RT07`):** `FİZ.12.4.9` slider maksimumunda (`400 Mpc`, `H₀=75`) `v=0,1001c` için klasik `z=0,1001` vs göreli `z=0,1056` (`%5,25` fark).
- **`BUL-011` (`RT02`):** `fluids.js:740-745` ölü `suspendMode` kontrolü ve `75,9 cm` barometre okuması doğrulandı.
- **`BUL-012` (`RT01`):** `app.js:2475` `dom.skillBadge.textContent = sim.theme || ''` satırı doğrulandı.
- **`2B Tuval Etiket Taşması (09_cdp_telemetry.mjs)`:** 114 simülasyonun tamamı 960×600 tuvalde çizildi; **0 simülasyonda** ekran dışına taşan `queueLabel` tespit edildi. Ancak `drawAnalogGauge` (`canvas2d.js:2113`) ibre-başlık çakışması görsel incelemede doğrulandı (`BUL-015`).
- **`3B Sağ-El Kuralı (Manuel Matematiksel Doğrulama)`:** `FİZ.11.2.5` (`electromagnetism.js:1081-1088`), `FİZ.11.2.8` (`extra_tymm_a.js`) ve `FİZ.12.1.6` (`mechanics.js:1261-1269`) Three.js Y-yukarı sağ-el koordinat dönüşümleri tam doğrulandı (`tx = -sin(θ)·dir, tz = -cos(θ)·dir`).
- **`3B Bellek Sızıntısı (`headless_browser_audit.json` + `engine3d.js:1270-1308`):** 114 simülasyon geçişi boyunca JS Heap `20,85–31,20 MB` bandında kararlı kaldı (`engine3d.clear()` `simRoot.traverse` ile tüm geometri/materyali temizliyor).
