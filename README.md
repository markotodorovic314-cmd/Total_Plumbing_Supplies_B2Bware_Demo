# Total Plumbing Supplies · B2Bware demo

Ovaj paket je samostalan demo samo za **Total Plumbing Supplies**. Početna stranica odmah otvara ovu firmu. Nema birača firmi niti podešavanja parametara u adresi.

## GitHub Pages

1. Raspakuj ovaj ZIP.
2. U zaseban GitHub repozitorijum ubaci njegov sadržaj: `index.html`, `app.js`, `data.js`, `styles.css`, `.nojekyll` i folder `assets`. `index.html` treba da bude u korenu repozitorijuma.
3. U **Settings → Pages** izaberi **Deploy from a branch**, granu `main` i folder `/(root)`, pa **Save**.
4. Otvori objavljeni link. Odmah se prikazuje **Total Plumbing Supplies**.

U repozitorijum ide sadržaj raspakovanog ZIP-a, ne sam ZIP. Nema build koraka, API ključa niti posebnog servera za objavljeni sajt.

## Predlog kratkog prikaza

1. **Product catalogue** — ogledni asortiman, cene, jedinice pakovanja, raspoložive količine i favoriti. Klik na proizvod otvara specifikaciju i količinske cene.
2. **Basket** — dodaj proizvode, proveri količine, upiši PO referencu, izaberi isporuku/preuzimanje i kreiraj oglednu porudžbinu.
3. **My orders** — otvori porudžbinu ili ponovi prethodnu preko **Repeat order**.
4. **Email & PDF orders** — klikni **Prepare order lines**, odaberi proizvod za spornu stavku, potvrdi pregled i klikni **Approve & prepare ERP order**.
5. **Order desk** — klikni **Simulate ERP handover** da prikažeš naredni korak odobrene porudžbine.

Za firmu koja već ima online prodavnicu ili portal počni od **Email & PDF orders** i razgovora o porudžbinama koje stižu izvan tog kanala. Ovaj prototip nije tvrdnja da firma nema postojeći portal.

## PDF i CSV primeri

U **Email & PDF orders** preuzmi **Sample purchase order PDF**, zatim ga izaberi preko **Open a local document** i klikni **Prepare order lines**. Isti primer se nalazi u `assets/docs/total-order.pdf`.

PDF tekst se zaista čita u pregledaču. Podržan je tekstualni PDF, kao i jednostavan CSV/TXT/EML. Skenirani PDF zahteva OCR i nije podržan. **Quick order** ima primer CSV-a i uvoz šifri sa količinama.

## Lokalno pokretanje

Za PDF funkciju koristi GitHub Pages ili lokalni HTTP server. Dvoklik na HTML može biti dovoljan za pregled portala, ali pregledač može blokirati PDF modul na `file://` adresi.

```bash
python3 -m http.server 8000
```

Zatim otvori `http://localhost:8000`.

## Opseg

Katalog, korpa, favoriti, nalog, istorija, ponovljene porudžbine, ogledne fakture, CSV unos i pregled izdvojenih stavki rade lokalno. Ispravke prepoznavanja šifri pamte se u ovom pregledaču. Ne koristi se AI servis, pa nema potrošnje AI tokena.

ERP predaja i kreditno odobravanje su simulacije. Nema stvarnog ERP priključka, slanja porudžbina ili mejlova, naplate, rezervisanja stvarnog lagera ili korisničke autentikacije. Proizvodi, cene, uslovi, porezi, dostupnost i podaci kupca su ogledni. Ne unositi stvarne ili osetljive podatke. **Reset this demo** vraća početne podatke ove firme.

Izmene se rade u `data.js`, `app.js` i `styles.css`. Brend materijali i njihovi izvori navedeni su u `ASSET_SOURCES.md`. Prava na njih ostaju njihovim vlasnicima. PDF.js licenca je u `assets/vendor/PDFJS-LICENSE.txt`.
