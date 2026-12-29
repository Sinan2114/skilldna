![SkillDNA](banner.png)

[English](../README.md) · **Türkçe** · [中文](ZH.md) · [Español](ES.md) · [Deutsch](DE.md) · [Français](FR.md)

# Bir kez anlat, sonraki işte de kullan

SkillDNA, Claude Code veya Codex ile konuşurken verdiğin kararları ve düzelttiğin hataları tekrar kullanılabilir bir `SKILL.md` taslağına dönüştürür. Örneğin oyunlarda Three.js kullanmasını, takip kamerasını duvar kenarlarında sınamasını isteyebilirsin. “Sadece bu sefer Canvas kullan” dediğinde kalıcı tercihin korunur.

![Bir oyun tercihine kamera kontrolü eklenmesi](workflow.gif)

## Bir kez kur, tüm projelerinde kullan

Node.js 20+ ve npm yüklüyse şu komutu bir kez çalıştır.

```sh
npx --yes github:winzysss/skilldna#v0.5.0 setup
```

Claude Code veya Codex’i yeniden başlat. Yeni bağlantıyı inceleyip güveniyorsan onayla. Codex’te `/hooks` komutunu kullanabilirsin.

“Oyunlarımda Three.js kullan” yaz. İstediğin zaman aşağıdaki komutu çalıştır. Yerel bağlantıyı aç, taslağı oku ve **Approve for all projects** seç.

```sh
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

İstersen ilk komuttaki `setup` yerine `studio` yazarak da inceleme panelini açabilirsin.

Onayladığın kurallar bu bilgisayardaki diğer projelerde de kullanılabilir. Yeni klasöre kurulum gerekmez. Asistan hangi kuralların uygun olduğuna karar verir. Projeye özel gereksinimler ve yeni isteklerin önceliklidir.

**Gizlilik.** Kullanıcı modu, yerel projelerde gönderdiğin mesajları işler. Uygun bulunan metinleri ve taslakları `~/.skilldna` altında açık metin olarak tutar. Özel bilgileri kurallardan çıkar. Projeye özel çalışma için yalnızca o projede `init --auto` kullanabilirsin.

### v0.5 ile gelenler

- **Library** bölümünde beş hazır beceri var. Birini seç, düzenle ve onayla. **Active** bölümünde 90 gündür gözden geçirilmemiş kuralları kontrol edebilirsin. Eski tercihler kendiliğinden silinmez.
- Kurulum komutunun sonunu `setup cursor` yaparsan Cursor’a yerel taslak algılama eklenir. `setup copilot` yalnızca kişisel becerileri kurar. `setup all` dört aracı da kapsar. Güncelleme, önceki araç seçimlerini korur.
- “The contact form submits twice” ve başka bir oturumda “Form iki kez gönderiliyor” aynı kontrole dönüşebilir. Bir araç tercihini değiştirdiğinde panel eski ve yeni kuralı yan yana gösterir. Çelişki uyarısı bazı araçları tanır ve hata yapabilir.

### Eski projeler

Daha önce yerel kurulum yaptığın bir projenin klasöründe aşağıdaki komutla onaylanmış kuralları ortak inceleme listesine alabilirsin. Taslaklar ve konuşma geçmişi aktarılmaz. Mevcut ortak kurallarla aynı kapsamdaki kayıtlar atlanır.

```sh
node "$HOME/.skilldna/app/bin/skilldna.mjs" import . --global
```

O projede yerel kurulum etkinse kayıtlar oraya gider. Kullanıcı moduna geçmek için proje kökünde `node .skilldna/app/bin/skilldna.mjs uninstall` çalıştır. Daha önce onaylanan yerel skill’ler korunur.

### Her seferinde hatırlatmam gerekiyor mu?

Hayır. Kullanıcı modunda veya `--auto` açıkken doğal konuşabilirsin. Örneğin “Kamera yine duvardan geçti” cümlesi, oyun taslağına köşelerde kamera testi ekler. “Daha sakin kamera hareketlerini seviyorum” dediğinde hareket tercihini de ekler. “Kamera çok sallanıyor” gibi tek bir şikâyet ise başka bir oturumda benzerini duyana kadar bekler. “Sadece bu sefer” geçici sayılır.

Temel algılayıcı beş dilde kısa kalıpları kontrol eder. Yerel benzerlik modeli Türkçe ve İngilizcede kamera çarpışması, kamera hareketi, yanıt uzunluğu, form tekrarları, mobil taşma ve kararsız testleri kapsar. Diğer konularda Claude Code veya Codex anlamca yakın düzeltmelere ortak bir etiket verebilir. İlkinde yalnızca kısa etiket ve oturum özeti tutulur. İkinci farklı oturumda taslak oluşabilir. Diğer işlerde uygun bir mesaj gönderdiğinde asistanın, doğruladığı düzeltmeyi veya belirgin bir tercihi kendiliğinden taslağa çevirmesi istenir. Asistan bunu atlayabilir. Ek bağlam ve araç kullanımı normal asistan kotanı kullanabilir.

Model yeniden eğitilmez. Kullanıcı modundaki tercihler bu bilgisayarda kalır.

`node "$HOME/.skilldna/app/bin/skilldna.mjs" uninstall` kullanıcı bağlantısını kaldırır. Verileri ve onaylanan skill’leri korur.

## Kod bilmeden katkı ver

[İki hayalî örnek gönder](https://github.com/winzysss/skilldna/issues/new?template=case.yml) veya [örnek dosyayı incele](../cases/game-scope-tr.json). Bir cümlenin neden kalıcı, diğerinin neden geçici olduğunu belirt. [Katkı rehberi](../CONTRIBUTING.md).
