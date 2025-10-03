Rezervační systém (Node.js + Express + SQLite)
---------------------------------------------
Jak spustit (lokálně):

1) Nainstalujte Node.js (doporučená verze 18+).
2) Otevřete terminál v adresáři projektu.
3) Spusťte:
     npm install
     npm start
4) Otevřete v prohlížeči: http://localhost:3000

Poznámky:
- API endpointy:
  GET  /api/slots?date=YYYY-MM-DD&location=Mezibori|Most&step=15
  GET  /api/bookings
  POST /api/bookings   (JSON body: date, location, start, end, name, email?, notes?)
  DELETE /api/bookings/:id

- Databáze se nachází v data/bookings.db
- Systém zajišťuje, že na každý slot (date+location+start) může být pouze jedna rezervace (unikátní index).
