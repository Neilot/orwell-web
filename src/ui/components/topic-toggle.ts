import type { Messages } from '../../i18n';
import { el } from '../dom';

/**
 * "Ver por tópicos": the switch at the top of the "what" tab that shows or hides the topic
 * charts, so a group that stopped using topics reads as a normal chat. Hidden when the period
 * has no topics.
 */
export class TopicToggle {
  readonly element = el('div', 'topic-switch');
  private readonly button = el('button', 'tgl');

  constructor(
    t: Messages,
    private on: boolean,
    onChange: (on: boolean) => void,
  ) {
    this.button.type = 'button';
    this.button.id = 'topicToggle';
    this.button.setAttribute('aria-pressed', String(on));
    const knob = el('i');
    knob.setAttribute('aria-hidden', 'true');
    this.button.append(knob, el('span', undefined, t.topics.toggle));
    this.button.addEventListener('click', () => {
      this.on = !this.on;
      this.button.setAttribute('aria-pressed', String(this.on));
      onChange(this.on);
    });
    this.element.hidden = true;
    this.element.append(this.button);
  }
}
