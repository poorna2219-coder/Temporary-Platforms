/**
 * InputManager tracks keyboard state across frames with edge-triggered press detection.
 */
export class InputManager {
  constructor() {
    this.heldKeys = new Set();
    this.pressedThisFrame = new Set();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  _onKeyDown(event) {
    const code = event.code;

    // Prevent browser scrolling on gameplay navigation keys
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
      event.preventDefault();
    }

    if (!this.heldKeys.has(code)) {
      this.pressedThisFrame.add(code);
    }
    this.heldKeys.add(code);
  }

  _onKeyUp(event) {
    this.heldKeys.delete(event.code);
  }

  _onBlur() {
    this.heldKeys.clear();
    this.pressedThisFrame.clear();
  }

  isDown(code) {
    return this.heldKeys.has(code);
  }

  isAnyDown(codes) {
    return codes.some((code) => this.heldKeys.has(code));
  }

  wasPressed(code) {
    return this.pressedThisFrame.has(code);
  }

  wasAnyPressed(codes) {
    return codes.some((code) => this.pressedThisFrame.has(code));
  }

  getHorizontalAxis() {
    const left = this.isAnyDown(['KeyA', 'ArrowLeft']) ? 1 : 0;
    const right = this.isAnyDown(['KeyD', 'ArrowRight']) ? 1 : 0;
    return right - left;
  }

  isJumpPressed() {
    return this.wasAnyPressed(['KeyW', 'ArrowUp', 'Space']);
  }

  isJumpHeld() {
    return this.isAnyDown(['KeyW', 'ArrowUp', 'Space']);
  }

  isPausePressed() {
    return this.wasAnyPressed(['Escape', 'KeyP']);
  }

  isCreatePlatformPressed() {
    return this.wasPressed('KeyE');
  }

  isCyclePlatformSizePressed() {
    return this.wasPressed('KeyQ');
  }

  /**
   * Must be called at the end of each update frame to clear one-shot press events.
   */
  endFrame() {
    this.pressedThisFrame.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
