# 05 – HAVUZ GENELİ GÖRSEL TASARIM VE UX DEĞERLENDİRMESİ

## 1. Genel Görsel Puan Özeti

- **116 Simülasyon Ortalama Görsel Puanı:** **3.81 / 5,00**
- **Sınıf / Tür Bazında Ortalamalar:** 10. Sınıf (Sınıf): **3.81** · 11. Sınıf (Sınıf): **3.84** · 12. Sınıf (Sınıf): **3.80** · 9. Sınıf (Sınıf): **3.77** · 9-12. Sınıf (Ortak): **3.85**
- **Öne Çıkan Güçlü Yönler:** `okul-lab` temasının temiz bilimsel paleti, `parseRichMath` alt/üst simge tipografisi, `LabCanvas2D` piksel-keskin vektör/aygıt çizimleri (`SIM_079_2d.png`, `SIM_106_2d.png`, `SIM_115_2d_sandbox_circuit.png`) ve `LAB3D-HOME` 3B okul laboratuvarı sahnesi (`SIM_116_3d_home_room.png`).

## 2. En Yüksek ve En Düşük Puanlı Örnekler

- **En Güçlü 5 Tasarım:** `SIM_079` (FİZ.11.3.4 · 4.00/5), `SIM_008` (FİZ.9.2.4 · 3.90/5), `SIM_024` (FİZ.9.4.6 · 3.90/5), `SIM_032` (FİZ.10.1.6 · 3.90/5), `SIM_033` (FİZ.10.1.6-eğik · 3.90/5)
- **Öncelikli Görsel İyileştirme Gereken 5 Örnek:** `SIM_001` (FİZ.9.1.1 · 3.70/5), `SIM_002` (FİZ.9.1.2 · 3.70/5), `SIM_003` (FİZ.9.1.3 · 3.70/5), `SIM_013` (FİZ.9.3.2 · 3.70/5), `SIM_014` (FİZ.9.3.3 · 3.70/5)

## 3. Ortak Tasarım Sistemi (Design System) İyileştirme Önerileri

1. **Kontrast ve Tema Tokenları (`BUL-007`):** `projector` temasında tüm buton ve çekmece metinlerinin `--text-secondary: #1e293b` üzerinden en az `4,5:1` kontrastı garanti etmesi.
2. **Dokunmatik ve Akıllı Tahta Ergonomisi (`BUL-008`):** `2B / 2B+3B / 3B` geçişleri, araç rayı ve üst bar ikonları için `min-width/height: 44px` veya genişletilmiş dokunma alanı.
3. **Mobil Duyarlı Yerleşim (`BUL-009`):** `<= 640px` dikey ve `max-height: 460px` yatay ekranlarda kontrol çekmecesinin varsayılan kapalı başlaması ve üst HUD’un tek satıra düşürülmesi.
4. **Paylaşılan 2B/3B Bileşen Cilası (`BUL-015`, `BUL-021`):** `drawAnalogGauge` başlığını alt çerçeveye çekmek ve 3B `addInstrumentDisplay` kutu genişliklerini metin uzunluğuna göre otomatik ölçeklemek.
5. **Tutarlı Fiziksel Renk Kodlaması:** Kuvvet (`PALETTE.red`), Hız (`PALETTE.emerald`), Manyetik Alan (`PALETTE.cyan`/`blue`), Elektrik Alan (`PALETTE.red`/`blue`) standartlaştırmasının renk körü paletinde (`protanopia` için `A` vs `R` ayrımı) daha belirgin ton farkıyla pekiştirilmesi.
