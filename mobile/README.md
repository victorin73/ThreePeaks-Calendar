# 3PEAKS Calendar pentru Android

MVP Expo cu lista de competitii, cautare si selectii sincronizate cu aplicatia web. Conturile si permisiunile din Supabase se reutilizeaza. Importul FRC se administreaza din aplicatia web.

## Dezvoltare

Cu Node.js si Android SDK configurate, conecteaza telefonul prin USB cu USB debugging activ sau porneste un emulator.

```sh
npm ci
npm run android
```

Pentru autentificarea Google, adauga exact `threepeakscalendar://auth/callback` in Supabase Dashboard → Authentication → URL Configuration → Redirect URLs. Ruleaza o compilare Android ca schema aplicatiei sa fie inregistrata pe dispozitiv. Verifica apoi cu un membru si un admin ca selectiile apar si pe web.

```sh
npm run check
```
