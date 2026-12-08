# Atlas

Klientë, punë, pagesa dhe oferta — aplikacion Android offline.

## Shkarko APK-në

**[⬇ atlas.apk (versioni i fundit)](https://github.com/EriksonPicaku/atlas/releases/latest/download/atlas.apk)**

Hape linkun në telefon, shkarko `atlas.apk` dhe instaloje. Versionet e reja instalohen sipër të vjetrës pa humbur të dhënat.

## Si funksionon

- Të dhënat ruhen vetëm në telefon, brenda app-it. Asnjë server, asnjë internet i nevojshëm.
- Bëj backup rregullisht nga **Cilësimet → Backup** (Drive, WhatsApp ose Email).
- Çdo ndryshim në `main` ndërton automatikisht një APK të re (GitHub Actions) dhe e publikon te **Releases**.

## Struktura

- `www/` — app-i (HTML/CSS/JS, IndexedDB, PDF me jsPDF)
- `android/` — projekti Android (Capacitor)
- `.github/workflows/build-apk.yml` — ndërtimi automatik i APK-së
