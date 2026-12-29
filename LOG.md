# LOG

Registre d'ús d'eines d'IA en la part web dels entrenaments en grup (`webapp-spotter`).

## Eines utilitzades
- **Google Gemini** (Model Gemini Helio)
- **GitHub Copilot** (autocompletat a VS Code)

## Consultes i adaptacions al codi

### 1. Formulari de creació i llista de grups (`GroupsPage.tsx`)
**Prompt:** `"formulari en react amb typescript per crear un grup amb data datetime-local opcional i un select opcional amb les meves rutines"`

S'ha fet servir com a base per a `src/pages/GroupsPage.tsx` seguint l'estil de `FriendsPage.tsx`, afegint les crides a `src/api/client.ts` i les rutes `/grupos` i `/grupos/:groupId` amb `lazy` a `src/App.tsx` i al menú de `src/components/AppLayout.tsx`. Calia ajustar l'enviament perquè no s'enviessin cadenes buides `""` al backend (que Joi rebutja amb `422`), passant `date ? new Date(date).toISOString() : undefined` i `workoutId || undefined`, i es va condicionar el desplegable de rutina a `workouts.length > 0` perquè no surti buit quan l'usuari encara no té rutines creades.

### 2. Xat i invitacions en temps real (`realtime.ts` i `GroupPage.tsx`)
**Prompt:** `"connectar socket.io-client dins un useEffect a react per rebre missatges nous del xat sense duplicar el que acabo d'enviar"`

A `src/api/realtime.ts` es van afegir `connectGroupChat` (event `group:message`) i `connectGroupInvitations` (event `group:invitation`) amb la mateixa configuració de token dinàmic que ja feia servir `connectRealtime`, tancant el socket al cleanup del `useEffect`. Com que en enviar un missatge arriba tant per la resposta del `POST` com per l'event del socket, a `src/pages/GroupPage.tsx` es filtra primer que `message.group === groupId` i es comprova `old.some((m) => m._id === message._id)` abans d'afegir-lo a l'estat.

### 3. Gràfiques del grup, detall i traduccions (`GroupPage.tsx`, `index.css`, `i18n`)
**Prompt:** `"barres horitzontals en react amb percentatge sobre el maxim per comparar volum per muscul i membre, i llista de xat amb scroll css"`

En lloc de muntar components nous, a `src/pages/GroupPage.tsx` es van reutilitzar `barPercent` (`src/pages/compareMath.ts`, que ja evita dividir per zero quan tots els volums són `0`) i les classes `.compare__*` de la pantalla de comparar amics. Sobre aquesta base es van polir tres detalls del flux real: tornar a cridar `loadStats()` dins d'`onRemove` quan el propietari expulsa un membre, demanar confirmació amb `ConfirmDialog` abans d'esborrar el grup i controlar `item.exercise` nul per si un exercici de la rutina s'ha esborrat. A `src/styles/index.css` es van afegir `.group-chat__list` i `.group-chat__field`, i totes les claus noves es van traduir a `src/i18n/es.ts`, `ca.ts` i `en.ts`.
