# SkillDNA · Türkçe

Bir projede sürekli tekrarladığın talimatları Claude Code ve Codex için yeniden kullanılabilir birer `SKILL.md` taslağına dönüştürür. Panel İngilizce, Türkçe komutlar destekleniyor.

**Kurulumsuz dene.** [Demoyu indir](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-demo.html) ve tarayıcıda aç. “Try an instruction” düğmesine basıp “Türkçe” seç. Örnekleri değiştirebilirsin. Sayfayı yenileyince deneme verileri sıfırlanır.

## Kurulum

Node.js 20 veya üstü ve npm gerekiyor. Güvendiğin projenin kök klasöründe çalıştır.

```sh
npx --yes github:winzysss/skilldna#v0.1.0 init
```

Yalnızca Claude Code için `init claude`, yalnızca Codex için `init codex` kullan. Asistanı yeniden başlat. Codex'te `/hooks` ile yapılandırmayı inceleyip güveniyorsan onayla.

Şunu yazmayı dene.

> Bundan sonra her proje fikri önerdiğinde önce rakipleri araştır.

İnceleme panelini şu komutla başlat ve terminalin verdiği yerel adresi aç.

```sh
node .skilldna/app/bin/skilldna.mjs review
```

“Use when” alanında hangi durumda çalışacağını, “Procedure” alanında yapacağı işi düzenle. “Approve skill” ile etkinleştir. “Dismiss” taslağı reddeder. “Restore previous” önceki sürüme döner. “Retire skill” ilk sürümü devreden çıkarır. Ayrı bir talimat aynı konuyla eşleştiyse eski kuralı korumak için ikisini birleştir veya taslağı reddet.

Otomatik algılama kısa komutlarda kalıp arar. Aynı görevi üç farklı oturumda benzer yazımla tekrarlarsan taslak oluşur. Anlamı aynı olsa da farklı kelimelerle yazılmış cümleler ayrı sayılabilir. Özel bir iş akışı için `DNA: teslim raporu hazırlarken :: Tamamlanan işleri listele; Riskleri belirt; Sorumluları ekle` yaz. Karmaşık bir konuşmayı iş akışına çevirmek için Claude Code'da `/skilldna`, Codex'te `$skilldna` kullan.

**Gizlilik.** Her gönderilen metin yerel filtreden geçer. Taslak olan cümleler ve onaylanmış sürümler diskte açık metin kalır. Gizli bilgi yazma. Daha önce Git'e eklenmiş dosyalar otomatik olarak gizlenmez. Kurulumdan sonra değişiklikleri kontrol et.

**Kaldırma.** `node .skilldna/app/bin/skilldna.mjs uninstall` otomatik öğrenmeyi ve değiştirilmemiş yardımcı skill'i kaldırır. Etkin skill'ler, yerel veriler ve ignore satırları korunur. Bunları ayrıca inceleyebilirsin.

## Kod bilmeden katkı ver

Demodaki “Contribute a case” bölümüne kalıcı bir talimat, tek seferlik karşılığı ve aralarındaki farkı yaz. “Copy JSON” ile kopyala. [GitHub'da dosya aç](https://github.com/winzysss/skilldna/new/main/cases), örneğin `tr-rapor-ozeti.json` adını ver. GitHub yönlendirdiğinde kendi kopyanda değişikliği kaydet ve Pull Request aç. Test geçmiyorsa [hata örneği gönder](https://github.com/winzysss/skilldna/issues/new?template=case.yml). Gerçek sohbet veya kişisel bilgi paylaşma.
