# Hittegodscentralen – mobilapp

Bachelorprojekt, Webudvikling, Erhvervsakademi Aarhus.

Denne vejledning forklarer, hvordan appen og serveren startes, så projektet kan afprøves.

Databasen ligger i Supabase så den skal ikke installeres.

## Testbruger

email: Swixza@gmail.com
Password: Test1234

---

### Trin

1. Hent projektet og installer dependencies:

   ```bash
   git clone https://github.com/MortenKirch/hittegods-app.git
   cd hittegods-app/app
   npm install
   ```

2. Start Expo:

   ```bash
   npx expo start
   ```

3. Åbn appen:
   - **På en telefon:** Scan QR-koden i terminalen. På iPhone bruges kameraappen, på Android scanner man i Expo Go.
   - **I iOS Simulator:** Tryk `i` i terminalen.
   - **I Android Emulator:** Start emulatoren, og tryk `a` i terminalen.

Kameraet virker kun på en rigtig telefon. I en simulator kan I i stedet vælge et billede fra billedbiblioteket.

---

## Kør både server lokalt

### Krav

- Supabase' hemmelige nøgle. står her i readme med en test key

### 1. Start serveren

1. Gå til servermappen, og gem den hemmelige nøgle lokalt med .NET User Secrets. Nøglen gemmes da på jeres egen computer og ikke i projektet:
   supbases secret key ligger i rapporten på forsiden

   ```bash
   cd hittegods-app/backend/HittegodsApi
   dotnet user-secrets set "Supabase:SecretKey"
   ```

2. Start serveren:

```bash
  dotnet watch
```

Serveren bliver i terminalen. Den stoppes med `Ctrl+C`.
