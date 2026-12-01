import { show } from '../ui/router';
import { pickPetScreen } from '../ui/screens/pickPet';
import { battleScreen } from '../ui/screens/battle';
import { getPet, PETS, type PetId } from '../data/pets';
import { cpuResolver } from './cpu';

const MESSAGE = { win: '🍕¡Ganaste!🍕', lose: 'Perdiste😪', tie: 'Empate🦧' } as const;

export function startRandom(goMenu: () => void): void {
  show(pickPetScreen({
    subtitle: 'Te enfrentarás a una mascota elegida al azar.',
    onPick: (id) => fight(id, goMenu),
    onBack: goMenu,
  }));
}

function fight(myId: PetId, goMenu: () => void): void {
  const rival = PETS[Math.floor(Math.random() * PETS.length)]!;
  show(battleScreen({
    me: { pet: getPet(myId), label: 'Tú' },
    rival: { pet: rival, label: 'CPU' },
    resolve: cpuResolver(rival),
    finish: (result) => ({
      message: MESSAGE[result.outcome],
      actions: [
        { label: 'Otro rival', primary: true, run: () => fight(myId, goMenu) },
        { label: 'Cambiar mascota', run: () => startRandom(goMenu) },
        { label: 'Menú', run: goMenu },
      ],
    }),
  }));
}
