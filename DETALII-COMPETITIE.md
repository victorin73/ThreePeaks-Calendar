# 3PEAKS · Detalii competitie

Selecteaza titlul unei competitii existente. Pagina foloseste acelasi ID si aceleasi raspunsuri ca lista. Citirea paginii nu modifica datele. In grupul familiei, administratorul pastreaza controlul asupra tuturor raspunsurilor, iar un membru isi editeaza numai participarea proprie. Controalele interfetei nu inlocuiesc politicile Supabase.

## Program, traseu, rezultate

Descrierea obisnuita ramane vizibila. In formularul existent, administratorul poate adauga cate o linie de mai jos pentru fiecare informatie confirmata. Foloseste linkuri reale, publice si aprobate. Nu pune date private in descriere. Exemplele sunt fictive.

    Start U17: 10:00 | Poarta A
    Start U19: 11:30 | Poarta B
    Program: https://example.org/program
    Inscrieri: https://example.org/inscrieri
    Regulament: https://example.org/regulament
    GPX: https://example.org/circuit.gpx
    Live: https://example.org/timpi
    Rezultate: https://example.org/rezultate
    Clasament: https://example.org/clasament

Pe Android, foloseste campul de navigatie deja existent. O cursa FRC ramane editabila din ADMIN web. Pentru un weekend cu mai multe zile, precizeaza ziua in dreptul punctului de start sau in programul complet. Google Calendar propune intregul interval al evenimentului. Nu presupune ora sau durata categoriei. GPX si cronometrarea se deschid la furnizor. Fara date inventate, track-uri generate sau clasamente simulate.

## Verificare inainte de integrare

1. Testeaza o competitie din lista, inclusiv una fara program, o competitie pe doua zile si una anulata.
2. Verifica in staging cu un cont admin, un membru si un vizitator. Incearca o schimbare proprie, reincarca si compara raspunsul cu cel din lista. Nu folosi conturi de productie in testele automate.
3. Verifica reprogramarea FRC, campul de inscriere, filtrele, intoarcerea din detalii si schimbarea contului. Pe web verifica linkul cu categoria selectata si pe telefon la 360 px. Nu distribui calendarul familiei ca platforma publica.
4. Pentru revenire foloseste build-ul anterior compatibil sau artefactul web anterior. Nu sterge conturi, selectii sau competitii.

Compatibilitatea dintre ramurile web si Android se bazeaza pe acelasi adaptor mobile/competitionInfo.js. Verifica egalitatea celor doua copii inainte de integrarea ramurilor. Niciun script SQL nou.
