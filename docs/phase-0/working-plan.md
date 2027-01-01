# 3PEAKS · Working Plan

2 ianuarie 2027 · [Product Definition](product-definition.md) · [Audit si dovezi](technical-audit.md)

**Status scurt** — Phase 0 pregatita pentru review. Fara lansare sau migrare. Urmatorul livrabil este o pagina demonstrativa de editie, pe date sintetice, cu program filtrabil si o reprogramare. Conturile publice sunt blocate de A01–A03. Play este blocat de A04. Cele doua blocaje nu impiedica prototipul web.

## Phase 0

| ID | Livrabil | Stare | Dovada |
|---|---|---|---|
| 0.1 | Product Definition v1.0 propusa | Pregatit | Scop, public, experimente, politici de produs si monetizare |
| 0.2 | Audit tehnic | Pregatit, limitat la cod si teste izolate | A01–A10, matrice acces, 3/3 teste FRC, probe SQL |
| 0.3 | Working Plan | Pregatit | Secventa de livrare si conditii de trecere de mai jos |
| 0.4 | Acceptare directie | In review | Product Owner valideaza sau ajusteaza prioritatea web, bugetul de timp si pilotul |

## Reguli de lucru

- Vic este Product Owner. Responsabilitatile de inginerie si editorial raman roluri, fara angajamente asumate in numele altor persoane.
- Folosim repo-ul ThreePeaks-Calendar si documentatia versionata aici. SportsCalendar-Connectors ramane read-only in aceasta faza. Fara lucru necesar in AthleteOS, fara baze de date, CI sau autentificare comune.
- Propunere de capacitate suplimentara, maximum 3 ore de review si testare pe saptamana, un singur task activ. Daca nu exista timp suplimentar, amanam checkpoint-ul 3PEAKS. Nu mutam un milestone AthleteOS.
- PR mic pe branch dedicat. Fiecare PR noteaza criteriul de acceptare, testele, impactul asupra familiei si revenirea. Fara publicare dintr-un branch de test. Verificam intai sursa GitHub Pages.
- Estimarile sunt ordine de marime in ore de inginerie, distincte de timpul Product Owner. Reestimam dupa primele doua livrabile. Nu exista data de lansare asumata.

## Primul lot, in ordine

| ID | Scop si dependente | Estimare | Definitia de gata |
|---|---|---:|---|
| TP-01 | Pagina editiei intr-un preview izolat, fara Supabase | 6–10 h | Link direct, sursa si ora verificarii, filtre U17/U19, locatie start, GPX, link rezultate si anunt de reprogramare. Verificat la 360 px si desktop, tastatura si link distribuit. Fara date personale. |
| TP-02 | Contract catalog si exemple de import dupa TP-01 | 4–8 h | Identificatori stabili, probe, starturi, campuri neconfirmate si versiuni. Test date locale si cursa pe doua zile. Aceleasi exemple pe web si Android. |
| TP-03 | Stabilizare familie si audit de configuratie, A05–A09 | 6–12 h | Inventar de PR-uri, migrari, politici si deploy. Reproducere build 9, test S25 si web cu roluri separate. Cele trei curse neclarificate au o decizie documentata sau raman explicit in asteptare. |
| TP-04 | Proiectie publica si workflow editorial, dupa TP-02/03 | 10–18 h | Catalog separat de familie, sursa si istoric pe camp, corectii revizuite, linkuri stabile, feed incomplet respins. Test anonim A02 inclusiv HTML si cache. |
| TP-05 | Pilot web fara cont, dupa TP-04 | 4–8 h + doua weekenduri | Zece pagini aprobate editorial, cinci testeri adulti si raport pe criteriile din Product Definition. Link public numai dupa acceptarea publicarii. |

### TP-01 · brief gata pentru implementare

Pornire dintr-un branch nou, fara a schimba index.html al familiei. Date locale fictive pentru o editie XCO, doua starturi cu ore diferite si un traseu versionat. Header cu nume, data actuala si actiunea „Vezi startul meu”. Card prioritar cu data veche, data noua si sursa. Apoi filtrul de categorie, programul, navigatia si cronometrarea. Accesibil direct in browser, fara login, analytics sau dependenta de API.

| Test | Rezultat asteptat |
|---|---|
| Schimb U17 in U19 | Ora si locatia corecte se schimba impreuna. Linkul partajat pastreaza categoria. |
| Se modifica data | URL-ul editiei ramane acelasi. Valoarea veche este vizibila ca istoric. |
| Nu exista GPX sau cronometrare | Eticheta explicita. Niciun buton mort sau indicator LIVE fals. |
| Datele nu mai sunt actuale | Apare ultima verificare si accesul la sursa. |
| Verific reteaua si continutul paginii | Fara cereri catre proiectul familiei sau AthleteOS si fara numele membrilor. |

### TP-03 · ordinea de integrare a prototipului

1. Confirma SHA-urile, sursa Pages, artefactul #5 si versiunea instalata. Inventariaza schema si grants fara export de date personale. Salveaza starea repo-ului si valideaza restaurarea separata a bazei inainte de orice migrare. Git nu contine datele Supabase.
2. Compara #2 → #3 → #5 cu android-mvp pe o ramura temporara. Compara separat #4 cu main. Nu aplica migrarea RSVP de doua ori. Rezolva diferentele din index.html inainte de a decide baza comuna.
3. Valideaza pe staging cu date sintetice adaugarea manuala, filtrarea, raspunsurile, inscrierea, numele, reprogramarile si revenirea la versiunea precedenta. Nu sterge datele de pe telefon.
4. Pentru ID-urile FRC 25390, 25489 si 25533, compara inregistrarile si legaturile cu snapshot-ul complet. Pentru 25379 verifica data 24 aprilie 2027 si posibila suprapunere cu Marvin. Nu deduce lipsa unei curse dintr-un UPDATE cu zero randuri.
5. Opreste integrarea la discrepante de ID, pierderi de raspunsuri sau acces neautorizat. Revino la artefactul anterior compatibil si pastreaza logul de diagnostic fara date personale.

## Etapele urmatoare

| Faza | Obiectiv | Conditie de iesire |
|---|---|---|
| 1A | Calendar public si Race Hub minimal | TP-01–05, A02 rezolvat pentru traseul public. Pilotul poate folosi un catalog editorial izolat chiar daca accesul privat ramane inchis. |
| 1B | Cont individual, calendar privat web si Android | A01–03 inchise, matrice de acces trecuta, logout si stergere validate, acorduri si audienta evaluate. Test migrari si rollback. |
| 2 | Race Hub complet si administrare editoriala | Editor limitat la aria lui, surse verificate, program pe categorii, GPX, alerte fara duplicate si istoric corectii. |
| 3 | Familie, grupuri si RSVP partajat | Invitatii revocabile, doua grupuri izolate, reprezentant verificat, vizibilitate explicita, retragere imediata. |
| 4 | Live si favoriti | Un furnizor accepta pilotul, test pentru intarziere, indisponibilitate si corectii. Raman disponibile linkurile directe. |
| 5 | Clasamente si ligi | O serie reconciliata cu documentul oficial, departajari si recalcul dupa rectificare. |
| 6 | Organizatori si Q&A | Organizator verificat, moderare, raportare, anunturi si timp de raspuns masurat. |
| 7 | Monetizare | Un pilot comercial etichetat, cost per editie si raport agregat. Accesul de baza ramane gratuit. |
| 8 | Live Tracking propriu | Decizie separata dupa testarea acoperirii, autonomiei, operarii si confidentialitatii. |
| 9 | Conectare optionala AthleteOS | Contract versionat, opt-in, revocare si test de functionare independenta. Nicio dependenta pentru lansarea 3PEAKS. |

## Distributie si control

- Web intai. Preview privat → pilot aprobat → pagina publica. Revenire la ultima publicare verificata. Daca sursa e indisponibila, afiseaza ultima informatie confirmata cu data si avertizare.
- Android dupa 1B si validarea utilitatii pe telefon. Inchide A04, verifica identificatorul, semnarea, nivelul API cerut la publicare, declaratiile Data safety, audienta, politica de confidentialitate si stergerea contului din aplicatie si prin ruta web. Verifica tipul de cont Play. Pentru conturile personale create dupa 13 noiembrie 2023, planifica minimum 12 testeri inscrisi continuu 14 zile in closed testing inainte de cererea de acces production. Pilotul cu cinci adulti este separat. Sursele sunt in audit.
- iOS este optional. Dupa pilot verificam cererea, resursele de suport, deep links, autentificarea, distributia TestFlight si politica App Store curenta.
- Pentru fiecare checkpoint actualizam aici starea, SHA-ul, dovezile si urmatorul pas. Criteriul de progres este testul de acceptanta trecut.
