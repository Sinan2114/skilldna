![SkillDNA](banner.png)

[English](../README.md) · **Türkçe** · [中文](ZH.md) · [Español](ES.md) · [Deutsch](DE.md) · [Français](FR.md)

# Bir kez anlat, sonraki işte de kullan

SkillDNA, Claude Code veya Codex ile konuşurken verdiğin kararları ve düzelttiğin hataları tekrar kullanılabilir bir `SKILL.md` taslağına dönüştürür. Örneğin oyunlarda Three.js kullanmasını, takip kamerasını duvar kenarlarında sınamasını isteyebilirsin. “Sadece bu sefer Canvas kullan” dediğinde kalıcı tercihin korunur.

![Bir oyun tercihine kamera kontrolü eklenmesi](workflow.gif)

## En basit kurulum

Node.js ve npm yüklüyse proje klasöründe çalıştır.

```sh
npx skills add winzysss/skilldna --skill skilldna
```

Claude Code’da `/skilldna`, Codex’te `$skilldna` yaz ve şunu ekle.

> Oyundaki kamera sorununu az önce çözdük. Bir dahaki sefere tekrarlamamak için hangi kontrolü eklemeliyiz? Kuralı ve istisnasını göster.

Asistan görünür konuşmayı yorumlar. Kalıcı olması için çıkan taslağı ayrıca kurarsın. [ZIP indir](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-skill.zip).

## Sadece oyunlarda Three.js kullanmasını istiyorsan

```sh
npx skills add winzysss/skilldna --skill threejs-games -g
```

Bu ayrı oyun skill’i, seçtiğin uyumlu asistanlarda kullanıcı düzeyinde kurulur. Yeni tarayıcı oyunlarında Three.js önerir. Mevcut oyunu kendiliğinden başka motora taşımaz. Otomatik öğrenme isteğe bağlıdır.

## Otomatik taslak isteyenler için

Aynı projede ilk komutun yerine aşağıdakini kullan. Node 20+ ve npm gerekir.

```sh
npx --yes github:winzysss/skilldna#v0.2.0 init
```

Asistanı yeniden başlat, bağlantıyı incele. Codex’te `/hooks` üzerinden güveniyorsan onayla. “Bundan sonra oyunlarda Three.js kullan” yaz. Ardından `node .skilldna/app/bin/skilldna.mjs review` ile yerel paneli başlat. Taslağı düzenle ve **Approve skill** seç. Sonradan eklenen dersler de onay bekler. **Restore previous** önceki sürüme döner.

Algılayıcı beş dilde kısa kalıpları kontrol eder. Anlamı kullandığın asistan yorumlar. Model yeniden eğitilmez. Her hata otomatik fark edilmez. Kurallar proje bazındadır. Kabul edilen cümleler ve taslaklar diskte açık metin olarak saklanır. Hassas bilgileri kullanma.

`node .skilldna/app/bin/skilldna.mjs uninstall` bağlantıyı kaldırır. Verileri ve onaylanan skill’leri korur.

## Kod bilmeden katkı ver

[İki hayalî örnek gönder](https://github.com/winzysss/skilldna/issues/new?template=case.yml) veya [örnek dosyayı incele](../cases/game-scope-tr.json). Bir cümlenin neden kalıcı, diğerinin neden geçici olduğunu belirt. [Katkı rehberi](../CONTRIBUTING.md).
