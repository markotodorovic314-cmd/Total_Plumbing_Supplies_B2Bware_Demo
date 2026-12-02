# Total Plumbing Supplies — B2Bware demo

Ovo je NOVA verzija u istom ABM šablonu kao prethodna grupa (Glaces Alba / Missault).

## Kako da postaviš na GitHub

1. Raspakuj ovaj ZIP na svom računaru.
2. Otvori GitHub repozitorijum za **Total Plumbing Supplies**.
3. Klikni **Add file → Upload files** i ubaci sve fajlove iz raspakovanog foldera, tako da `index.html` bude u korenu repozitorijuma.
4. Klikni **Commit changes**.
5. U **Settings → Pages** izaberi svoju glavnu granu i **/(root)**, pa **Save**.
6. Otvori Pages link koji GitHub prikaže. Posle izmene uradi hard refresh (Ctrl+Shift+R / Cmd+Shift+R).

Ako već imaš stari demo u tom repozitorijumu: zameni fajlove iz ovog ZIP-a. Glavni portal više ne koristi stari app.js, data.js, styles.css ili assets folder.

**Najvažnije:** dizajn, katalog, logotip, fotografije, portal i administracija ugrađeni su u `index.html`. Portal će prikazati sve proizvode i slike i ako prvo uploaduješ samo taj fajl. Za učitavanje PDF-a dodaj i `pdf.mjs` i `pdf.worker.mjs` pored njega.

## Prijava

- Username: **demo**
- Password: **B2Bware2026**
- Oba polja su već popunjena.
- Administracija: meni korisnika → **Explore admin view**, ili otvori `index.html?view=admin`.

## Šta možeš da pokažeš

- 13 proizvoda sa pravim fotografijama iz javnih kataloga / asortimana.
- Pretraga, kategorije, cene, pakovanja i dodavanje u korpu.
- Promena količina, demo poručivanje, pregled i ponavljanje porudžbina.
- Brzo poručivanje preko šifre i CSV fajla.
- Email & PDF: primer mejla, učitavanje PDF/TXT/CSV/EML, prepoznavanje poznatih šifara, ručno rešavanje nepoznate stavke i obavezna potvrda.
- `sample-order.pdf` namerno ima jednu nepoznatu stavku da pokažeš korak provere.
- Admin: narudžbine, katalog sa slikama, kupac, fakture, promena statusa i simulacija ERP prenosa.

## Napomene za demonstraciju

Sve narudžbine, cene, stanja, kupac i ERP reference su primeri, sačuvani samo u tom pregledaču. Nema pravog ERP-a, plaćanja, AI servisa ili slanja mejlova. PDF mora da sadrži tekst (skenirani PDF zahteva OCR). PDF obrada radi preko GitHub Pages / lokalnog web servera; glavni portal možeš otvoriti i direktno dvoklikom na index.html.

Za novu demonstraciju u čistom stanju koristi privatni prozor pregledača. Za izvore fotografija i proizvoda pogledaj SOURCES.md. Independent B2Bware concept. Public range photographs show product-family examples; exact models and specifications need confirmation. Prices, pack formats, stock, buyer and orders are illustrative.
