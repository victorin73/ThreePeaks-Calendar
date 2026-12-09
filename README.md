# ThreePeaks-Calendar
Family multisport competition calendar

## Revizuirea calendarului FRC

Cu Node.js 22+, genereaza snapshot-ul anual din checkout-ul privat SportsCalendar-Connectors, versiunea 0.1.0, commit `ce4b7f09a4b187d4a18de71c682874067ea4bc68`. Din directorul 3PEAKS Calendar, cu cele doua repo-uri alaturate:

```powershell
node ..\SportsCalendar-Connectors\bin\frc-calendar.mjs 2027 | Set-Content -Encoding utf8 .\frc-2027.json
node .\scripts\review-frc-snapshot.mjs .\frc-2027.json .\competitions.json | Set-Content -Encoding utf8 .\frc-review.json
```

`competitions.json` trebuie sa fie un export JSON complet (array) al tabelului `competitions` din Supabase. Pastreaza fisierele de lucru local. Raportul compara datele si locatia, titlul si linkul prin ID-urile FRC existente. `MISSING` semnaleaza absenta din snapshot-ul anual si necesita verificare. Dupa verificare, poti edita competitiile existente prin formularul ADMIN. Pentru o competitie noua, in ADMIN alege fisierul `frc-review.json`, selecteaza o propunere si apasa **Verifica propunerea**. Completeaza clasificarea si salveaza. Pentru o propunere REVIEW, selecteaza explicit competitia existenta si verifica asocierea. Salvarea asocierii completeaza doar ID-ul FRC. Propunerile MISSING raman in raport. Comanda de review doar citeste cele doua fisiere locale.

Inainte de deploy, aplica migrarea din `supabase/migrations` pentru identificatorul FRC si indexul unic. Daca migrarea esueaza din cauza ID-urilor FRC duplicate, verifica inregistrarile existente inainte de a o reaplica.
