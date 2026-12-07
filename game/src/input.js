// Starward Survey — keyboard and mouse, gathered in one place.
// The game reads a plain state object each frame; listeners only record.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.scanHeld = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());

    const toGame = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height,
      };
    };
    canvas.addEventListener('mousemove', (event) => {
      const p = toGame(event);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', (event) => {
      const p = toGame(event);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  /** Steering for the ship: turn -1..1, thrust on/off. */
  steering() {
    let turn = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn += 1;
    const thrust = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    return { turn, thrust };
  }

  /** Scanning is held: E, Space, or the mouse button held down. */
  scanActive() {
    return this.keys.has('KeyE') || this.keys.has('Space') || this.mouse.down;
  }

  pressed(code) {
    return this.keys.has(code);
  }

  /** Consume the one-frame click flag. */
  takeClick() {
    const was = this.mouse.clicked;
    this.mouse.clicked = false;
    return was;
  }
}
