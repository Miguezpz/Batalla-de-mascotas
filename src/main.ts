import './styles.css';
import { show } from './ui/router';
import { mountEraToggle } from './ui/toggle';
import { menuScreen, type Mode } from './ui/screens/menu';
import { startCampaign } from './modes/campaign';
import { startRandom } from './modes/random';
import { startOnline } from './modes/online';

const START: Record<Mode, (goMenu: () => void) => void> = {
  campaign: startCampaign,
  random: startRandom,
  online: startOnline,
};

function goMenu(): void {
  show(menuScreen((mode) => START[mode](goMenu)));
}

mountEraToggle(document.querySelector<HTMLElement>('#era-toggle')!);
goMenu();
