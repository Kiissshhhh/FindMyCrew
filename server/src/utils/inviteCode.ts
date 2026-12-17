
import { randomBytes } from 'crypto';

// Characters that are easy to distinguish when reading a code
const CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generateInviteCode = (): string => {
  const bytes = randomBytes(6);

  let code = '';

  for (let i = 0; i < 6; i++) {
    code += CHARACTERS[bytes[i] % CHARACTERS.length];
  }

  return code;
};
