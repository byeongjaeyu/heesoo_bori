import Phaser from 'phaser';
import { generateGreyboxTextures } from '../art/greyboxTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    generateGreyboxTextures(this);
    this.scene.start('ArenaScene');
  }
}
