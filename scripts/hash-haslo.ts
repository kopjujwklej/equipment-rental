// Generuje wartość ADMIN_PASSWORD_HASH do pliku .env:
//   npm run hash-haslo -- "moje-tajne-haslo"
// Hasło podajemy tylko tutaj – do .env (i nigdzie indziej) trafia wyłącznie hash.
import { hashPassword } from "../lib/haslo";

const haslo = process.argv[2];
if (!haslo || haslo.length < 8) {
  console.error('Użycie: npm run hash-haslo -- "hasło (min. 8 znaków)"');
  process.exit(1);
}

console.log(`ADMIN_PASSWORD_HASH=${hashPassword(haslo)}`);
