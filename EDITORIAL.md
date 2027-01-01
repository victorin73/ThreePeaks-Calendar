# 3PEAKS · Administrarea continutului unei competitii

Versiunea 1, pentru administratorul calendarului existent. Se deschide din titlul unei competitii salvate, apoi **Editeaza continutul**. Este disponibila si la cursele FRC. Pentru o cursa noua foloseste intai formularul existent de adaugare.

1. Completeaza anuntul, apoi adauga cate un start pentru fiecare categorie si ora. La o competitie de mai multe zile, ziua 1 este prima zi din interval. Daca se schimba durata, verifica toate zilele si orele.
2. Completeaza doar linkuri publice verificate. GPX, cronometrare si rezultate sunt linkuri externe. Nu incarca fisiere si nu prelua timpi live in acest formular. Goleste un camp pentru a retrage linkul.
3. **Previzualizeaza** arata continutul propus fara a scrie in baza de date. **Inapoi la editare** pastreaza modificarile. Iesirea definitiva pierde schita locala.
4. **Publica in calendar** modifica doar descrierea evenimentului existent. Informatiile devin vizibile celor care pot citi cursa. Nu include nume de minori, coduri de acces, linkuri de sesiune sau informatii private. Dupa salvare, verifica detaliile pe celalalt dispozitiv, dupa refresh.

## Compatibilitate si limite

- Formatul existent de text cu linii Start, GPX, Navigatie etc. ramane lizibil de clientii anteriori. Textul liber se pastreaza, iar liniile recunoscute sunt reordonate la salvare. Nu duplica in observatii campurile dedicate. Descrierile HTML importate nu sunt convertite automat in starturi structurate.
- Un UPDATE conditionat de ID, start_date, end_date si descrierea citita initial respinge un formular invechit. Daca actualizarea esueaza, copiaza modificarile locale, reincarca si compara. La descrieri foarte lungi filtrul de concurenta poate depasi limita URL. Nu relua fara verificare si nu dezactiva protectia.
- Nu se schimba race_selections, ID-uri, provenienta sau politici. Clientii vechi pot scrie in continuare fara verificarea concurentei. Inaintea colaborarii intre organizatii, introdu versiuni server-side, istoric, granturi pe editie si aprobare editoriala cu teste RLS. Nu folosi rolul familial admin pentru colaboratori externi.
- Verificari in staging inainte de merge: utilizator anonim, membru si admin, selectie salvata anterior, cursa FRC, manuala si weekend, publicare din doua sesiuni si acces refuzat la nivel server. Compara RSVP si inscrierea inainte si dupa. Fara resetarea datelor.
