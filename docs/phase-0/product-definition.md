# 3PEAKS Calendar · Product Definition v1.0

Propunere de produs · 2 ianuarie 2027 · [Plan si status](working-plan.md) · [Audit](technical-audit.md)

**Decizia propusa** este sa lansam intai un calendar gratuit pentru ciclism in Romania, utilizabil din browser fara cont. Android adauga planificare personala si alerte. Prima dovada de valoare este ca o familie afla la timp ca s-a mutat o cursa si poate decide unde merge, fara sa caute prin postari, PDF-uri si grupuri de chat.

## Cine il foloseste si cum verificam valoarea

| Utilizator | Problema concreta | Test de acceptanta |
|---|---|---|
| Parinte | Starturi si locatii diferite intr-un weekend | Gaseste ora categoriei si punctul de start, apoi trimite un link ce se deschide fara cont |
| Sportiv | Inscrierea si intentia de participare sunt diferite | Marcheaza Particip, vede cursele fara inscriere si primeste o alerta daca se modifica data |
| Suporter | Nu stie cine cronometreaza | Ajunge de pe pagina cursei la sursa live corecta, inclusiv in browser |
| Editor | O schimbare vine din doua surse | Vede sursa, diferentele si ultima verificare, decide o singura data si poate reveni |
| Organizator | Raspunde repetat aceleiasi intrebari | Propune o corectie documentata. Dupa verificare, raspunsul apare la eveniment |
| Administrator de grup | Vrea sa coordoneze deplasarea | Invita prin link si vede numai raspunsurile partajate explicit cu grupul |

## Ce lansam

**Prima versiune web publica.** Cautare dupa data, disciplina, categorie si localitate. Pagina stabila pentru fiecare editie, inclusiv dupa reprogramare. Program pe probe si categorii, ora locala, harta startului, link inscriere, regulament, GPX autorizat, sursa live si rezultate. Pentru fiecare camp lipsa afisam „Neconfirmat” sau „Inca nepublicat”. Nu deducem eligibilitatea din titlu. Permitem copierea linkului si semnalarea unei erori. Nu expunem conturi, participari sau operatiuni administrative.

**Pilot personal Android + web.** Login optional, calendar privat, filtre care se inchid dupa aplicare, favorite, suprapuneri, export calendar si alerte pentru schimbari confirmate. Un raspuns pentru fiecare sportiv si proba, indiferent de numarul grupurilor. Intentia poate fi fara selectie, interesat, particip sau nu particip. Inscrierea este independenta si declarata de utilizator. O schimbare pastreaza ambele valori, marcheaza necesitatea reconfirmarii si recalculeaza suprapunerile. Numai „Particip” intra in conflicte ferme. Pentru probe fara ore afisam „posibila suprapunere”. Inscrierea declarata nu garanteaza acceptarea pe lista de start.

**Pilot social privat.** Grupul este pentru coordonare, liga este un clasament optional al unui grup. Un membru poate apartine mai multor grupuri. Codul si linkul de invitatie expira si pot fi revocate. Pentru grupuri mari afisam totaluri permise si detalii la cerere. Rolul de administrator de grup nu acorda drepturi de parinte sau editor global. Participarile sunt private implicit. Un minor nu apare implicit in cautari, clasamente de grup sau liste publice de intentii. Validam separat autorizarea reprezentantului, retragerea accesului si protectia minorilor inaintea pilotului social.

**Ulterior.** iOS dupa validarea Android si web. Extindere spre triatlon, duatlon si alergare cand exista acoperire editoriala. Live integrat, clasamente FRC, ligi, portal organizatori si Q&A moderat dupa validarea accesului la date. Amanam chatul liber, tracking GPS propriu si platile pana la validarea moderarii, costurilor si cererii.

## Cum arata o zi de concurs

1. **Inainte** — scurtatura „Ce s-a schimbat”, orarul pentru categoria aleasa, check-in, parcare, start si ultima versiune a traseului. GPX-ul are data, autor si versiune. Daca se schimba, afisam explicit ca fisierul anterior este depasit.
2. **In cursa** — acces imediat la cronometrarea organizatorului. Pentru feed-uri autorizate afisam pozitia, turul, diferenta si momentul ultimei actualizari. La intrerupere oprim alertele de pozitie si oferim sursa originala. Timpul de la punctul de control nu reprezinta pozitia GPS.
3. **Dupa** — rezultate provizorii, apoi oficiale, cu versiune si corectii. Punctajul FRC, simularile si clasamentele private au etichete distincte. O liga poate numara cele mai bune N rezultate, cu reguli de departajare vizibile inainte de start. Nu comparam timpi bruti de pe trasee diferite.

## Operatiuni editoriale

| Informatia | Sursa prioritara propusa | Cand sursele difera |
|---|---|---|
| Data si statut oficial | FRC pentru calendarul federatiei, organizator pentru comunicarea operationala | Pastram ambele anunturi, marcam discrepanta si cerem decizie editoriala |
| Start, orar, regulament, GPX | Organizator verificat | Pastram versiunea publicata, evidentiem alerta pana la confirmare |
| Ture si timpi live | Cronometror desemnat | Afisam ultima actualizare si linkul sursa |
| Rezultat si puncte | Documentul oficial al emitentului competent | Pastram revizia si recalculam derivatele, fara a rescrie istoricul |

Editorul de serviciu verifica sursele zilnic in saptamana cursei si la 48 h si 24 h inainte de start. Propunem un pilot cu Andreea, un organizator si un interlocutor FRC, fara a presupune acordul lor. Cerem un canal de corectii, un responsabil de rezerva si drepturile de publicare. Pentru Cronometrak, Linia de Sosire si RaceHun incepem cu linkuri confirmate. Inaintea integrarii cerem exemplu de feed, licenta, frecventa, limite, ID-uri stabile si procedura de rectificare.

## Primul experiment si criterii de continuare

Tinte de pilot propuse, fara valori masurate inca. Selectam zece editii, inclusiv o reprogramare, o cursa cu mai multe categorii si una pe doua zile. Invitam cinci adulti din cel putin doua familii pentru doua weekenduri.

- Cel putin 4 din 5 gasesc data, startul si sursa in 60 secunde fara indrumare. Pentru date lipsa trebuie sa identifice corect ca sunt neconfirmate.
- 10 din 10 pagini au sursa si data verificarii. Cel putin 8 au program si start confirmate la T-24 h. Urmarim minutele de lucru editorial per editie.
- Cel putin 3 din 5 revin in al doilea weekend. Masuram prin interviu de pilot sau statistici agregate, fara profilare publica.
- Orice expunere intre conturi, pierdere de RSVP sau alerta falsa repetata opreste extinderea pilotului. Corectam cauza si repetam testul.

## Model economic si relatia cu AthleteOS

Calendarul, programul, rezultatele de baza si planificarea raman gratuite. Testam intai o sponsorizare marcata clar pe o serie de curse si un raport de vizibilitate agregat. Apoi evaluam pagina premium si serviciile de competitie. Plata nu modifica ordinea clasamentelor, eligibilitatea sau corectiile. Urmarim costul pe editie, incluzand ore editoriale, trafic, storage si taxe de feed, inainte de oferta comerciala.

3PEAKS trebuie sa functioneze complet fara AthleteOS. Pastram ID-uri stabile si provenienta pentru evenimente, probe, trasee si rezultate. O invitatie optionala „Pregateste cursa in AthleteOS” poate transmite ID-ul public al probei. Asocierea contului si importul datelor personale cer o alegere explicita, cu previzualizare si revocare. Nu asociem sportivi dupa nume si nu transferam implicit liste de membri, rezultate personale sau contacte catre parteneri.
