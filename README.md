# Drive Planner - landing page

Samodzielna wersja testowa. Zawiera stronę główną, cennik i dziesięć podstron funkcji. Do wyświetlenia strony nie potrzeba WordPressa, Angulara ani backendu aplikacji.

## Testowy GitHub Pages

1. Umieść zawartość projektu w katalogu głównym repozytorium. Zachowaj katalog `docs` z plikiem `index.html`, podstronami, zasobami oraz `.nojekyll`. Pomiń foldery `local` i `node_modules`.
2. W repozytorium otwórz **Settings → Pages**. W sekcji **Build and deployment** ustaw **Source → Deploy from a branch**.
3. Wybierz gałąź zawierającą projekt, np. `main`, wskaż **/docs** i kliknij **Save**.
4. Po udanym wdrożeniu otwórz adres podany w Pages. Sprawdź cennik, podstronę funkcji, powiększenie grafiki i powrót do strony głównej.

[Instrukcja GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Ścieżki są względne, więc mogą działać w podkatalogu o dowolnej nazwie. Nie ustawiaj domeny produkcyjnej dla podglądu.

**Stan testowy.** Formularze pokazują lokalne potwierdzenie i nie wysyłają danych. Wszystkie strony zawierają `noindex,nofollow`. To wskazówka dla wyszukiwarek, a adres Pages może być publiczny. Metadane canonical, Open Graph, JSON-LD i mapa witryny zachowują planowaną domenę docelową. Film, logowanie, blog, polityka prywatności i media społecznościowe prowadzą do serwisów zewnętrznych.

## Edycja i budowanie

Potrzebny jest Node.js 20.1 lub nowszy. Sprawdzone na Node.js 24.

- `src/home.html` - strona główna, wspólne menu i stopka, FAQ oraz sekcja wdrożenia.
- `src/features.json` i `src/topics.json` - grupy funkcji i podstrony.
- `src/cennik.html` - tabela stawek oraz zakres i wartość początkowa suwaka. Kalkulator czyta progi z tabeli. Przy zmianie stawki minimalnej sprawdź też pierwszy ekran i FAQ.
- `src/site.js`, `src/site.css`, `src/form.js`, `src/form.css` - interakcje i style.
- `src/assets/` - obrazy WebP używane w witrynie i podglądzie offline.
- `src/build.cjs` - generator dokumentów i metadanych.
- `docs/` - gotowe pliki dla Pages. Zmiany wprowadzaj w źródłach.

Po zmianach uruchom w katalogu głównym projektu

```sh
npm run build
```

Budowanie i test statyczny nie wymagają instalowania pakietów. Generator zapisuje także przenośny plik `local/Drive-Planner-podglad.html`. Otwórz go w przeglądarce bez serwera. Do repozytorium przekazuj zaktualizowane źródła i wygenerowany folder `docs/`. Jeśli usuniesz podstronę lub obraz, usuń z `docs/` również odpowiadający mu nieaktualny plik.

## Weryfikacja i eksport

`npm test` sprawdza gotowy katalog Pages, m.in. względne odnośniki, kotwice, obrazy, FAQ, dane strukturalne oraz cennik.

Dodatkowe testy i eksport wymagają Playwright. Na nowym komputerze zainstaluj zależności i Chromium

```sh
npm ci
npx playwright install chromium
npm run test:browser
npm run review
```

Przeglądarka pobiera odpowiedzi bezpośrednio z plików `docs/` w symulowanym podkatalogu. Skrypty nie uruchamiają serwera. Eksport zapisuje Markdown i ZIP ze zrzutami w `local/export/`. Do spakowania wykorzystuje `tar.exe` w Windows lub `bsdtar` w pozostałych systemach.

Folder `local/` jest wykluczony z repozytorium. W pierwotnej kopii projektu `local/review/` zawiera dotychczasowe materiały dla AI, `local/materials/` obrazy źródłowe, a `local/qa/` i `local/archive/` wyniki wcześniejszych testów i archiwum. Historyczne raporty i PDF nie są regenerowane przez `npm run review`.
