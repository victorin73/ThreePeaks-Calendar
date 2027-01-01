# Audit tehnic · 3PEAKS Calendar

2 ianuarie 2027 · [Plan de remediere](working-plan.md) · [Produs](product-definition.md)

**Verdict** — familia poate continua testarea privata. Pentru primul pilot extern recomandam o pagina de eveniment alimentata exclusiv din continut public verificat. Nu deschidem inregistrarea generala pe modelul actual. Nu exista in acest audit dovada unei expuneri reale de date intre familii.

## Ce am verificat

| Reper Git | Continut inspectat | Stare la audit |
|---|---|---|
| [main](https://github.com/victorin73/ThreePeaks-Calendar/tree/b017094f72decfd07e6db3558d5942e854048e1a) | index.html, README, scripts/frc-calendar.mjs | Calendar web de familie si raport FRC. Lipseste mobile/App.js la acest reper |
| [#2](https://github.com/victorin73/ThreePeaks-Calendar/pull/2) · 7c46f24 | Administrare manuala | Deschis spre android-mvp la 9effead |
| [#3](https://github.com/victorin73/ThreePeaks-Calendar/pull/3) · 00ba079 | RSVP si filtre | Deschis peste #2 |
| [#4](https://github.com/victorin73/ThreePeaks-Calendar/pull/4) · 957a16e | Web RSVP si SQL | Deschis spre main |
| [#5](https://github.com/victorin73/ThreePeaks-Calendar/tree/f0044d11bc6f37070c079dd9d15caaed3d3aaa64) · f0044d1 | Android 0.4.1 (9), web divergent, SQL si workflow | Deschis peste #3. Versiunea din cod nu confirma instalarea |
| [Connectors](https://github.com/victorin73/SportsCalendar-Connectors/tree/ce4b7f09a4b187d4a18de71c682874067ea4bc68) · ce4b7f0 | src/frc.mjs, README, package.json | Sursa de referinta Node, inspectie read-only |

Nu am verificat configuratia live Supabase, politica efectiva a proiectului, sursa GitHub Pages din Settings, semnatura APK instalata, Play Console, accesul la feed-uri sau un dispozitiv. Interogarea GitHub pentru workflow la f0044d1 a intors zero rulari vizibile. Acest rezultat nu confirma esecul build-ului. Datele de productie nu au fost citite sau modificate.

## Constatari prioritizate

P0 blocheaza expunerea suprafetei indicate. P1 trebuie rezolvat inainte de extinderea pilotului. P2 este pregatire pentru crestere. Referintele mobile si SQL sunt la #5, web la main daca nu este precizat altfel.

| ID si prioritate | Dovada si impact | Remediere si criteriu de inchidere |
|---|---|---|
| A01 · P0 conturi | 20261217010000_family_display_names.sql, calendar_family_members, SECURITY DEFINER. Verifica existenta apelantului in family_users, apoi returneaza intregul roster eligibil. Nicio cheie de grup. App.js 9, 192–196 adauga si nume fixe. | Inlocuieste RPC global cu profil propriu si lista limitata la grupul autorizat. Retrage vechiul acces la trecerea pe noul model. Doua familii independente nu se vad reciproc, nici dupa revocare. |
| A02 · P0 continut public | index.html contine nume fixe, ADMIN si select('*') din competitions. App.js 182 citeste toate coloanele inainte de verificarea profilului. Extinderea tabelei poate aduce campuri interne in client. | Publica o proiectie cu lista explicita de campuri si numai editii aprobate. Verifica raspunsul anonim, bundle-ul, HTML si cache-ul pentru absenta datelor de familie, notelor interne si drafturilor. |
| A03 · P0 acces privat | App.js 187–210 si 249–268 foloseste family_users, interogare generala race_selections si admin global. Filtrarea efectiva depinde de politicile serverului. Configuratia activa ramane necunoscuta. | Inventar de grants, RLS, RPC, Storage si Realtime. Teste cu clienti de staging pentru matricea de mai jos. Separare editor, administrator de grup si reprezentant. |
| A04 · P0 distributie | .github/workflows/android-apk.yml genereaza assembleRelease si incarca APK. Nu demonstreaza traseul AAB sau continuitatea cheii. package.json 0.1.0, app.json 0.4.1 (9). | Identitate Play stabila, upload key protejata, AAB semnat, versiune verificata in CI, test upgrade pe track intern. Verifica certificatul existent si plan separat pentru APK-urile incompatibile, fara dezinstalare automata. |
| A05 · P1 integrare | #3 si #4 livreaza acelasi fisier 20261222010000_calendar_rsvp.sql, verificat identic. index.html din #5 si #4 difera. Main si android-mvp evolueaza separat. | Un singur registru de migrari, verificare a schemei deja instalate, comparare explicita web si reconciliere in branch temporar. Testeaza rollback client si o singura aplicare a migrarii. |
| A06 · P1 date | mobile/frcDates.js, reviewDates si applyDates verifica ID-ul si intervalul anterior. O data editata inaintea comparatiei poate fi inlocuita cu confirmare. Lipseste istoricul valorilor FRC per camp. Cele trei implementari de import pot diverge. | Snapshot versionat si reconciliere in trei versiuni. Aceeasi suita de exemple pentru Node, web si Android. Un import repetat nu dubleaza curse sau alerte. |
| A07 · P1 integritate | App.js 90–93 permite stergerea unei curse manuale. Web verifica selectiile inainte de stergere. Efectul FK activ nu e verificat. | Arhivare pentru evenimente cu istoric. Regula tranzactionala la server, inclusiv daca apare un RSVP concurent. Test de restaurare cu acelasi ID. |
| A08 · P1 volum | App.js 182, 201 si index.html incarca colectii fara paginare explicita. FrcReview.js compara numarul exact, dar oprirea la un rezultat incomplet nu rezolva paginarea locala. | Interval de sezon, paginare determinista si incarcare la cerere. Test cu mai multe pagini decat limita configurata, fara lipsuri sau duplicate. |
| A09 · P1 mentenanta | Fluxul #5 ruleaza testele FRC pe doua ramuri numite. Nicio garantie observata pentru fiecare PR. Raportul npm vechi nu descrie sigur dependentele curente. | CI pentru pull_request, npm ci, audit lockfile cu triere runtime/dev, teste Android, web si SQL izolat. Inspectie a artefactului si a continutului logurilor. |
| A10 · P2 continut | RaceEditor stocheaza navigatia ca linie in descriere. Modelul actual nu separa toate starturile si versiunile de traseu. | Entitati Edition, Race, StartWave si RouteVersion, URL validat, coordonate si provenienta. Pastreaza linkurile vechi prin citire compatibila. |

**De pastrat.** React Native/Expo, modelul de intentie separat de inscriere, compararea dupa ID, validarea snapshot-urilor incomplete si mecanismul de confirmare. mobile/supabase.js foloseste SecureStore, PKCE si verifica ruta callback. Aceste constatari nu substituie verificarea redirect-urilor si a sesiunilor in staging.

## Dovezi din teste locale

- Node 24.24.0, fisiere copiate de pe SHA #5. Din mobile, comanda `node --test frcDates.test.mjs` a trecut 3/3 teste. Feed simulat, inclusiv date invalide, duplicate si modificare concurenta. Verificarea de sintaxa a trecut pentru App.js si FrcReview.js cu Babel, scripturile inline din main, #4, #5 cu Node VM si modulele FRC Node cu node --check. Nu este un build nativ.
- PostgreSQL 17 temporar, single-user, fara acces la retea. Tabele minimale cu date sintetice, roluri anon/authenticated si auth.uid() stub. Aplicand migrarea de nume, apelantul one cu rol member a primit doua randuri pentru doi membri one si two. Rezultat compatibil cu un singur grup. Modelul nu poate reprezenta doua familii izolate.
- Pe aceeasi instanta, dupa migrarea RSVP, un rand interesat si inscris trecut la selected=true prin scriere legacy a ramas inscris si rsvp_other a devenit NULL. Nu am reprodus schema completa sau politicile de productie.
- Reproducere sintetica reviewDates pentru ID-urile 25379, 25390, 25489, 25533. Cu patru legaturi si intervalele vechi, rezultatul a fost 4 diferente. Cu prima cursa actualizata si doar ea legata, 1 identica si 3 fara asociere. Cu toate prezente dar ultimele trei fara ID, 1 diferenta si 3 fara asociere. Aceste scenarii nu explica automat rezultatul real din decembrie. Verificarea celor trei randuri ramane deschisa.

## Contract de date propus pentru pilot

Separare logica in acelasi produs. Incepem cu o proiectie statica din date sintetice, apoi alegem publicarea server-side dupa verificarea permisiunilor. Nu este necesar un serviciu AthleteOS.

| Domeniu | Regula |
|---|---|
| Catalog | Edition are ID permanent si slug stabil. Race apartine editiei. StartWave pastreaza categoria, ora si zona orara. O mutare a datei nu schimba ID-ul. |
| Provenienta | SourceLink unic pe furnizor si ID extern, cu nivelul editie/proba explicit. SourceSnapshot pastreaza versiunea, momentul si ultimul set complet. Correction retine valoarea publicata, actorul, motivul si sursa. |
| Identitate | Contul autentificat, profilul de sportiv si rolurile sunt separate. Un copil poate avea profil administrat fara cont. GuardianGrant are scop, acceptare si revocare. |
| Participare | Cheie unica sportiv + proba. Partajare explicita prin ParticipationShare spre grupuri autorizate. Migrarea curselor vechi ambigue intra intr-o lista de revizuire, fara asociere dupa nume. |
| Rezultate | ResultRevision refera emitentul, proba si statutul. Legarea de profil e separata. Identitatea publica a sportivului nu se deduce din RSVP. |

### Matrice minima pentru staging

| Actor | Citire permisa | Scriere permisa | Proba negativa obligatorie |
|---|---|---|---|
| Vizitator | Editii publicate | Niciuna in catalog | Fara draft, roster, RSVP sau profil |
| Sportiv A | Propriu si partajat cu el | RSVP propriu | Nu citeste sau modifica B din alta familie |
| Reprezentant | Profil delegat | Doar ce permite grantul | Dupa revocare nu mai poate citi sau edita |
| Admin grup | Membri si date partajate grupului | Invitatii si administrare membri | Nu atribuie rol editorial si nu schimba RSVP pentru altul |
| Editor | Continut din aria alocata | Propunere si publicare conform rolului | Fara acces implicit la RSVP privat |
| Organizator | Editiile atribuite | Propuneri pentru editia proprie | Nu modifica o alta editie sau clasamentul oficial |

Rulam testele cu rolurile reale ale clientilor in staging, inclusiv abonamente Realtime, schimbarea contului si cache dupa logout. Nu folosim cheia privilegiata pentru a demonstra permisiunile utilizatorului.

## Reguli de reconciliere FRC

B este ultima valoare sursa acceptata ca reper, L valoarea locala si N noua valoare completa din feed. Intervalul start–final este atomic. Pastram separat ultimul snapshot vazut, astfel incat un conflict nerezolvat sa nu dispara la urmatoarea rulare.

| Situatie | Actiune |
|---|---|
| L = N | Confirma, actualizeaza reperul si inchide divergenta |
| N = B si L difera | Pastreaza modificarea locala |
| L = B si N difera | Propune actualizarea. Aprobarea pastreaza ID, raspunsuri si istoric |
| Toate diferite ori reper lipsa cu diferente | Revizuire. Pastreaza publicarea curenta si consemneaza decizia |
| Lipsa ID, disparitie, anulare, feed incomplet | Asociere explicita, verificare sau alerta dupa caz. Nicio stergere dedusa. Feed-ul incomplet nu genereaza schimbari |

## Repere externe pentru release

- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) pentru verificarea izolarii efective a datelor.
- [Android App Bundle](https://developer.android.com/guide/app-bundle) si [Play App Signing](https://developer.android.com/studio/publish/app-signing) pentru traseul de distributie.
- [Testarea conturilor personale noi](https://support.google.com/googleplay/android-developer/answer/14151465) si [stergerea contului](https://support.google.com/googleplay/android-developer/answer/13327111). Revalidam in consola la data lansarii.
