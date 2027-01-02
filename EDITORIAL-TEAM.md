# Echipa editoriala · Web

Extensie pentru editorul din #10. Un colaborator se conecteaza prima data cu Google pe web. Administratorul deschide Echipa editoriala, alege cursa, introduce emailul confirmat si apasa Atribuie competitia. Nu se trimite email. Alocarea este legata de ID-ul contului. Se repeta pentru fiecare cursa.

Colaboratorul redeschide Echipa editoriala, alege Propune modificari, verifica previzualizarea si trimite. Exista o singura propunere activa per alocare. Administratorul redeschide panoul, compara descrierile integrale, verifica sursele si linkurile, apoi aproba sau respinge. Daca intervalul sau continutul s-a schimbat, respinge si cere o noua versiune. Retragerea accesului sterge propunerea in asteptare. Publicarea modifica exclusiv descrierea. Nu exista istoric, notificari sau recuperare automata dupa publicare.

## Validare inainte de activare

1. Foloseste un proiect Supabase de staging cu schema calendarului. Verifica auth.users, family_users, competitions si politicile existente. Un utilizator extern autentificat trebuie sa poata citi competitiile, fara acces la selectii, lista familiei, atribuirea de roluri sau scriere directa in competitions. Verifica inclusiv apelurile REST directe si functiile existente. Nu activa pentru colaboratori daca aceste controale lipsesc. Numele statice existente in sursa web trebuie eliminate inainte de lansarea publica.
2. Aplica doar supabase/migrations/20270102010000_editorial_team.sql pe staging. Tabela noua este inchisa clientilor. Functia verifica rolul server-side. Nu acorda editorilor rol in family_users. Verifica si conturile deja existente in ambele sisteme inainte de schimbarea unui rol.
3. Configureaza copia web cu URL, cheie publica si callback OAuth de staging in index.html. Nu folosi configuratia de productie pentru probe. Testeaza cu administrator, membru, editor si cont nealocat. Verifica refuzul autoaprobarii, schimbarea datei din Android, revocarea cu formular deschis si pastrarea selectiilor pe ambele platforme.
4. Pentru dezactivare rapida revoca EXECUTE de la authenticated pe public.editorial_team(text,text,text,uuid,uuid,jsonb,text) si revino la versiunea web precedenta. Continutul deja publicat ramane. Pastreaza datele pentru review.

## Teste locale

Ruleaza `node --test tests/*.cjs`. Pentru SQL foloseste exclusiv o instanta PostgreSQL goala, izolata, de unica folosinta, cu plpgsql.check_asserts activ si oprire la prima eroare. Ruleaza in ordine tests/team-fixture.sql, migrarea, tests/team-check.sql. Fixture-ul creeaza roluri si obiecte auth simulate. Nu il rula pe Supabase. Testele nu certifica politicile instalatiei reale.
