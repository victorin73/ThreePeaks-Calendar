# Calendar public si familie privata

Web si Android folosesc calendar_family_members numai dupa identificarea profilului propriu. ID-ul stabil ramane cheia selectiei, inclusiv la nume afisate identice. La deconectare sau cand autorizarea nu poate fi confirmata, datele familiei dispar din interfata. Android revalideaza la revenirea in aplicatie sau la refresh. Web revalideaza la focus si periodic.

| Cont | Calendar | Selectii | Administrare |
|---|---|---|---|
| Vizitator | Curse deja publice | Fara acces | Fara acces |
| Cont extern | Curse deja publice | Fara acces | Propuneri web doar pentru curse atribuite |
| Membru | Calendar si familie | Citeste familia, modifica propriul profil si propriile selectii | Fara administrare de curse |
| Admin | Calendar si familie | Modifica selectiile tuturor | Gestioneaza competitiile si echipa editoriala |

Aceasta etapa pastreaza o singura familie. Nu adauga automat conturi Google in familie. Tabelul competitions ramane sursa catalogului existent. Nu pune nume, intentii, telefon privat sau informatii familiale in descrierile curselor. Exportul personal ICS continua sa includa participantii selectati. Distribuie linkul cursei pentru acces public.

## Ordinea de validare pe staging

1. Foloseste o copie izolata cu date sintetice. Configureaza URL, cheie si callback de staging in ambele aplicatii. Salveaza politicile, privilegiile si functiile actuale pentru rollback. Verifica fiecare profil si rol, inclusiv eventualele ID-uri fara cont asociat. Selectiile istorice raman in baza, dar numai profilurile autorizate apar in interfata.
2. Aplica migrarea editoriala din PR #12 si apoi 20270102020000_family_privacy.sql din branch-ul Web, o singura data pentru ambele aplicatii. Verifica functia calendar_family_members daca exista deja. Se pastreaza ordinea configurata. Confirma ca returneaza zero randuri pentru un utilizator extern.
3. Verifica accesul direct REST, Realtime, views si RPC-uri vechi cu anon, cont extern, editor, membru si admin. Migrarea nu schimba regulile SELECT pentru competitions si nu inventariaza alte tabele, views, Storage sau functii SECURITY DEFINER existente. Verifica toate coloanele publice ale competitiilor. Opreste lansarea daca apar date private sau daca un cont isi poate acorda roluri.
4. Testeaza Web si Android cu acelasi membru, selectii si redenumire, export privat, refresh FRC si aprobare editoriala. Schimba contul in timpul unui refresh. Dupa logout verifica filtre, detalii, dashboard, istoric de navigare si acces prin link direct. Verifica si revocarea accesului din backend.
5. Nu publica branch-urile de dezvoltare ca site complet. Serveste doar resursele necesare aplicatiei. Istoricul Git, build-urile vechi si cache-urile pot contine nume vechi. Verifica separat accesul la ele. La rollback pastreaza restrictiile de acces, retrage clientii noi si testeaza din nou inainte de orice relaxare RLS.

## Teste SQL izolate

Doar pe o instanta PostgreSQL goala si temporara, cu plpgsql.check_asserts activ, conexiune normala si oprire la prima eroare. Nu rula fixture-urile pe Supabase. Ruleaza in ordine tests/team-fixture.sql, tests/privacy-fixture.sql, cele doua migrari mentionate, tests/team-check.sql si tests/privacy-check.sql. Se simuleaza si politici permisive anterioare. Repeta intr-o instanta noua cu migrarea veche de display names dupa fixture-uri. Ruleaza testele web cu `node --test tests/*.cjs` si testele mobile conform workflow-ului Android.
