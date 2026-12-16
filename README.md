# Kicklet Auto Giveaway (GitHub Actions)

Externí scheduler pro automatické giveawaye na Kickletu.

## Nastavení

1. Vytvoř nový GitHub repository a nahraj do něj tyto soubory.
2. V Kickletu si vytvoř API token (Profile / Settings → API tokens) s oprávněním `giveaway.update`.
3. Zjisti svoje Kicklet `userId` přes:
   `GET https://kicklet.app/api/user/by-kick-username/TVOJE_KICK_JMENO`
4. V GitHub repository jdi do **Settings → Secrets and variables → Actions** a přidej:
   - `KICKLET_TOKEN` = tvůj API token
   - `USER_ID` = tvoje Kicklet userId

## Spuštění

- Automaticky každých 15 minut (cron v workflow).
- Nebo ručně přes záložku Actions → Auto Giveaway → Run workflow.

## Poznámky

- Endpointy pro giveaway jsou podle zprávy od Kicklet podpory. Pokud API vrátí chybu, bude potřeba doladit přesné cesty / body podle aktuální dokumentace.
- Přidávání bodů je momentálně jen logované – pro plnou funkčnost potřebuješ ještě `kickId` a použít stats endpoint.
- Script čeká 60 sekund mezi vytvořením a ukončením giveawaye.
