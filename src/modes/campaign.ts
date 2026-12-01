import { show } from '../ui/router';
import { pickPetScreen } from '../ui/screens/pickPet';
import { mapScreen } from '../ui/screens/map';
import { battleScreen } from '../ui/screens/battle';
import { getPet, PET_IDS, type PetId } from '../data/pets';
import { touches } from '../game/collision';
import { placePets } from '../game/placement';
import type { Vec } from '../game/world';
import { cpuResolver } from './cpu';

/**
 * Modo campaña, con las mismas reglas que la rama main:
 * derrota a las demás mascotas una por una; si empatas, reintentas;
 * si pierdes, vuelves al menú.
 */
export function startCampaign(goMenu: () => void): void {
  show(pickPetScreen({
    subtitle: 'Tendrás que vencer a las otras 5 mascotas del mapa.',
    onPick: (id) => play(id, goMenu),
    onBack: goMenu,
  }));
}

function play(myId: PetId, goMenu: () => void): void {
  const enemies: { pet: PetId; pos: Vec }[] = PET_IDS.filter((id) => id !== myId).map((pet) => ({ pet, pos: { x: 0, y: 0 } }));
  const player = { pet: myId, pos: { x: 0, y: 0 }, label: 'Tú' };

  const scatter = () => {
    const [mine, ...rest] = placePets(enemies.length + 1);
    player.pos = mine!;
    enemies.forEach((e, i) => (e.pos = rest[i]!));
  };

  const goMap = () => {
    scatter();
    show(mapScreen({
      heading: '¡Recorre el mapa con tu mascota!',
      hud: () => `Rivales restantes: ${enemies.length} · Toca a uno para pelear`,
      player,
      others: () => enemies,
      update: (_dt, moved) => {
        if (!moved) return;
        const hit = enemies.find((e) => touches(player.pos, e.pos));
        if (hit) fight(hit.pet);
      },
      onLeave: goMenu,
    }));
  };

  const fight = (enemyId: PetId) => {
    const rival = getPet(enemyId);
    show(battleScreen({
      me: { pet: getPet(myId), label: 'Tú' },
      rival: { pet: rival, label: 'CPU' },
      resolve: cpuResolver(rival),
      finish: (result) => {
        if (result.outcome === 'win') {
          enemies.splice(enemies.findIndex((e) => e.pet === enemyId), 1);
          if (enemies.length === 0) {
            return { message: '🟢¡Derrotaste a todas las mascotas!🟢', actions: [{ label: 'Volver al menú', primary: true, run: goMenu }] };
          }
          return { message: '🍕¡Ganaste!🍕', actions: [{ label: 'Continuar', primary: true, run: goMap }] };
        }
        if (result.outcome === 'tie') {
          return { message: 'Empate🦧', actions: [{ label: 'Reintentar', primary: true, run: () => fight(enemyId) }] };
        }
        return { message: 'Perdiste😪', actions: [{ label: 'Volver al menú', primary: true, run: goMenu }] };
      },
    }));
  };

  goMap();
}
